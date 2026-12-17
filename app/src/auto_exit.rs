//! Lightweight Mode B auto-exit watcher: keeps MarkPlay out of RAM after a gaming session ends without
//! living in the system tray.
//!
//! Mode B rules:
//! - Only arms once ETS2 or ATS has been observed running and subsequently closes (freshly opened MarkPlay
//!   before launching a game never exits on its own).
//! - Resets the idle timer whenever any safety guard is active: game running again, map build in progress,
//!   update check/download in progress, companion window in the foreground, or first-run setup unfinished.
//! - Once idle for the configured timeout (`5` / `10` / `15` / `30` minutes), calls `app.exit(0)` so Tauri's
//!   `RunEvent::Exit` cleanly stops the host thread, WebView2 child processes, and IMAP mail watcher.

use std::sync::Arc;
use std::sync::atomic::{AtomicBool, AtomicU32, Ordering};
use std::time::{Duration, Instant};

use tauri::{AppHandle, Manager};
use westplay_host::Status;
use westplay_host::maps::MapStatus;

/// How often the watcher samples game/window/guard state (lightweight, matching `host/maps.rs`).
const POLL_EVERY: Duration = Duration::from_secs(10);

/// Live runtime signals shared between host status callbacks, the updater, and the auto-exit watcher.
#[derive(Default)]
pub struct Signals {
    game_connected: AtomicBool,
    building_map: AtomicBool,
    updating: AtomicU32,
}

impl Signals {
    /// Updates game-connection and map-building flags from the latest host status broadcast.
    pub fn observe_status(&self, status: &Status) {
        self.game_connected.store(status.game_connected, Ordering::Relaxed);
        let building = matches!(status.map, MapStatus::Building { .. })
            || status.profile_maps.iter().any(|p| matches!(p.status, MapStatus::Building { .. }));
        self.building_map.store(building, Ordering::Relaxed);
    }

    pub fn game_connected(&self) -> bool {
        self.game_connected.load(Ordering::Relaxed)
    }

    pub fn building_map(&self) -> bool {
        self.building_map.load(Ordering::Relaxed)
    }

    pub fn is_updating(&self) -> bool {
        self.updating.load(Ordering::Relaxed) > 0
    }
}

/// RAII guard marking an update check or installation in progress so auto-exit never interrupts it.
pub struct UpdateGuard(Option<Arc<Signals>>);

impl Drop for UpdateGuard {
    fn drop(&mut self) {
        if let Some(signals) = &self.0 {
            signals.updating.fetch_sub(1, Ordering::Relaxed);
        }
    }
}

/// Marks an update check or download active until the returned guard is dropped.
pub fn guard_updating(app: &AppHandle) -> UpdateGuard {
    let signals = app.try_state::<Arc<Signals>>().map(|state| Arc::clone(state.inner()));
    if let Some(signals) = &signals {
        signals.updating.fetch_add(1, Ordering::Relaxed);
    }
    UpdateGuard(signals)
}

/// Point-in-time inputs evaluated on every watcher tick.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Snapshot {
    /// Configured idle timeout in minutes (`0` = disabled).
    pub timeout_minutes: u32,
    /// Whether ETS2 or ATS is currently running (process check or live plugin heartbeat).
    pub game_running: bool,
    /// Whether any map is currently being built.
    pub building_map: bool,
    /// Whether an update check or download/install is currently active.
    pub updating: bool,
    /// Whether the companion window is currently in the foreground.
    pub window_in_front: bool,
    /// Whether first-run onboarding has been completed (`false` = still on onboarding).
    pub setup_finished: bool,
}

/// Pure Mode B idle countdown state machine.
#[derive(Default, Debug)]
pub struct AutoExitTracker {
    saw_game_running: bool,
    idle_since: Option<Instant>,
}

impl AutoExitTracker {
    /// Evaluates `state` at `now` and returns `true` when MarkPlay should cleanly exit.
    pub fn tick(&mut self, now: Instant, state: Snapshot) -> bool {
        if state.game_running {
            self.saw_game_running = true;
            self.idle_since = None;
            return false;
        }
        if state.timeout_minutes == 0 || !self.saw_game_running {
            self.idle_since = None;
            return false;
        }
        if state.building_map || state.updating || state.window_in_front || !state.setup_finished {
            self.idle_since = None;
            return false;
        }
        let start = *self.idle_since.get_or_insert(now);
        let limit = Duration::from_secs(u64::from(state.timeout_minutes) * 60);
        now.duration_since(start) >= limit
    }
}

/// Spawns the lightweight background watcher thread for Mode B auto-exit.
pub fn watch(app: &AppHandle, stop: Arc<AtomicBool>) {
    let handle = app.clone();
    let _ = std::thread::Builder::new().name("markplay-auto-exit".into()).spawn(move || {
        let mut tracker = AutoExitTracker::default();
        loop {
            std::thread::sleep(POLL_EVERY);
            if stop.load(Ordering::Relaxed) {
                return;
            }
            let timeout_minutes = handle
                .try_state::<crate::SettingsStore>()
                .map_or(0, |store| store.shared.get().auto_exit_minutes);
            let signals = handle.try_state::<Arc<Signals>>();
            let game_connected = signals.as_ref().is_some_and(|s| s.game_connected());
            let building_map = signals.as_ref().is_some_and(|s| s.building_map());
            let updating = signals.as_ref().is_some_and(|s| s.is_updating());
            // Always observe whether the game is running (even if timeout is currently 0) so Mode B stays
            // accurate if the user enables auto-exit after starting a session.
            let game_running = game_connected || westplay_setup::game::running();
            let window_in_front = handle
                .get_webview_window("main")
                .is_some_and(|w| w.hwnd().is_ok_and(|hwnd| westplay_host::in_front(hwnd.0 as isize)));
            let setup_finished =
                handle.try_state::<crate::SetupStore>().is_some_and(|store| store.is_finished());

            let snapshot = Snapshot {
                timeout_minutes,
                game_running,
                building_map,
                updating,
                window_in_front,
                setup_finished,
            };
            if tracker.tick(Instant::now(), snapshot) {
                westplay_host::log!(
                    "auto-exit: game closed and idle for {} min — exiting cleanly",
                    snapshot.timeout_minutes
                );
                handle.exit(0);
                return;
            }
        }
    });
}

#[cfg(test)]
mod tests {
    use super::*;

    fn idle(timeout_minutes: u32) -> Snapshot {
        Snapshot {
            timeout_minutes,
            game_running: false,
            building_map: false,
            updating: false,
            window_in_front: false,
            setup_finished: true,
        }
    }

    #[test]
    fn never_exits_before_a_game_has_run_and_closed() {
        let mut tracker = AutoExitTracker::default();
        let t0 = Instant::now();
        // Even after an hour idle with 5-minute timeout, Mode B never exits until a game has actually run.
        assert!(!tracker.tick(t0, idle(5)));
        assert!(!tracker.tick(t0 + Duration::from_secs(3600), idle(5)));
    }

    #[test]
    fn exits_after_configured_idle_duration_once_game_closes() {
        let mut tracker = AutoExitTracker::default();
        let t0 = Instant::now();
        // Game starts, then closes.
        assert!(!tracker.tick(t0, Snapshot { game_running: true, ..idle(5) }));
        let closed = t0 + Duration::from_secs(60);
        assert!(!tracker.tick(closed, idle(5)));
        assert!(!tracker.tick(closed + Duration::from_secs(299), idle(5)));
        assert!(tracker.tick(closed + Duration::from_secs(300), idle(5)));
    }

    #[test]
    fn safety_guards_reset_countdown_and_disabled_never_exits() {
        let mut tracker = AutoExitTracker::default();
        let t0 = Instant::now();
        assert!(!tracker.tick(t0, Snapshot { game_running: true, ..idle(10) }));

        // Each guard must reset an almost-expired countdown so a full 10-minute grace window restarts.
        let guards = [
            Snapshot { game_running: true, ..idle(10) },
            Snapshot { building_map: true, ..idle(10) },
            Snapshot { updating: true, ..idle(10) },
            Snapshot { window_in_front: true, ..idle(10) },
            Snapshot { setup_finished: false, ..idle(10) },
            idle(0),
        ];
        let mut now = t0 + Duration::from_secs(10);
        for guard in guards {
            assert!(!tracker.tick(now, idle(10)));
            now += Duration::from_secs(9 * 60);
            assert!(!tracker.tick(now, idle(10)));
            now += Duration::from_secs(10);
            assert!(!tracker.tick(now, guard));
            // After guard clears, 9m59s later must still not exit.
            now += Duration::from_secs(10);
            assert!(!tracker.tick(now, idle(10)));
            now += Duration::from_secs(9 * 60 + 59);
            assert!(!tracker.tick(now, idle(10)));
            // Clear with a brief foreground touch before the next iteration so timestamps stay monotonic.
            now += Duration::from_secs(1);
            assert!(!tracker.tick(now, Snapshot { window_in_front: true, ..idle(10) }));
            now += Duration::from_secs(10);
        }
        // Full 10 minutes completely unobstructed -> exits.
        assert!(!tracker.tick(now, idle(10)));
        assert!(!tracker.tick(now + Duration::from_secs(10 * 60 - 1), idle(10)));
        assert!(tracker.tick(now + Duration::from_secs(10 * 60), idle(10)));
    }
}
