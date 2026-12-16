//! Typing on the player's own keyboard into the WestPlay text field selected (the bridge's
//! [`westplay_shared::TypingBlock`]).
//!
//! While the truck stands still, a field selected then takes the keyboard: every key press becomes what
//! the player's Windows keyboard layout types (Turkish Q types ı ğ ü, AltGr and accent keys work), queued for
//! the app, and the game gets none of them but the few that stay its own ([`stays_the_games`]). The keys are
//! the game's again when the field is no longer selected (submitted, a result chosen, the keyboard put away,
//! Esc) or the truck moves; after moving, only a new selection takes them again, so the throttle never types
//! a "w" at a red light ([`Gate`]).

use std::sync::Mutex;
use std::sync::atomic::{AtomicBool, AtomicU32, Ordering};
use std::time::{Duration, Instant};

use westplay_shared::{TypedKey, TypingState};
use windows::Win32::UI::Input::KeyboardAndMouse::{
    GetAsyncKeyState, GetKeyboardLayout, GetKeyboardState, ToUnicodeEx, VK_APPS, VK_BACK, VK_CONTROL, VK_ESCAPE, VK_F1,
    VK_F24, VK_LWIN, VK_MENU, VK_RETURN, VK_RWIN, VK_SNAPSHOT,
};

use crate::{bridge, keybinds, log};

/// Faster than this (continuously for [`MOVING_CONFIRM`]), the truck is moving, km/h.
const MOVING_KMH: f32 = 2.5;
/// How long speed must stay above [`MOVING_KMH`] before typing unlocks (prevents tiny brake creep or convoy
/// bumps from dumping typed text into game hotkeys).
const MOVING_CONFIRM: Duration = Duration::from_millis(350);

/// Whether the keys type into the field right now (read by the keyboard hooks, on any thread).
static TYPING: AtomicBool = AtomicBool::new(false);
/// Whether the last frame could accept a newly focused field (`screen_on && !paused && !moving`).
static LAST_CAN_TYPE: AtomicBool = AtomicBool::new(false);
/// The selection id last processed by [`update`], used to eliminate the 1-frame lag on a brand-new selection.
static LAST_SEEN_SELECTION: AtomicU32 = AtomicU32::new(0);
/// Keys pressed while typing (by sided virtual-key code): kept from the game until their release even if
/// typing ends mid-press (e.g. pressing Esc or Enter to close a search box).
static TYPING_HELD: [AtomicBool; 256] = [const { AtomicBool::new(false) }; 256];
static GATE: Mutex<Gate> = Mutex::new(Gate { seen: 0, armed: 0 });
static MOVING_SINCE: Mutex<Option<Instant>> = Mutex::new(None);

/// Whether the player's keys type into WestPlay's field (and so none reach the game but its own).
pub fn typing() -> bool {
    if TYPING.load(Ordering::Acquire) {
        return true;
    }
    if LAST_CAN_TYPE.load(Ordering::Acquire)
        && let Some(bridge) = bridge::get()
    {
        let sel = bridge.typing.selection.load(Ordering::Acquire);
        if sel != 0 && sel != LAST_SEEN_SELECTION.load(Ordering::Acquire) {
            return true;
        }
    }
    false
}

/// A keystroke message's verdict (`key` its sided virtual-key code, `down` whether it's going down): while
/// typing, any key that doesn't stay the game's is swallowed and tracked until its release so `Esc`/`Enter`
/// never leaks a release or repeat into the game right as typing ends.
pub fn take_key_message(key: u32, down: bool) -> bool {
    if stays_the_games(key) {
        return false;
    }
    let Some(ours) = TYPING_HELD.get(key as usize) else { return false };
    if !down {
        return ours.swap(false, Ordering::AcqRel) || typing();
    }
    if typing() {
        ours.store(true, Ordering::Release);
        return true;
    }
    ours.load(Ordering::Acquire)
}

/// Whether `key` (generic or sided VK) is still held from a press swallowed while typing.
pub fn held(key: u32) -> bool {
    keybinds::sides(key)
        .iter()
        .any(|side| TYPING_HELD.get(*side as usize).is_some_and(|k| k.load(Ordering::Acquire)))
}

/// Whether any key pressed while typing is still held down (used to swallow trailing `WM_CHAR` messages).
pub fn any_held() -> bool {
    TYPING_HELD.iter().any(|k| k.load(Ordering::Acquire))
}

/// Once a frame (the truck's `speed`, m/s, and whether the game is paused): whether the keys type, from
/// the app's field selection; published for the app.
pub fn update(speed: f32, paused: bool) {
    let Some(bridge) = bridge::get() else { return };
    // Clear any key stuck in `TYPING_HELD` whose release message was missed (e.g. window lost focus).
    for (key, ours) in TYPING_HELD.iter().enumerate() {
        // SAFETY: plain key state query, no pointers.
        if ours.load(Ordering::Acquire) && unsafe { GetAsyncKeyState(key as i32) } as u16 & 0x8000 == 0 {
            ours.store(false, Ordering::Release);
        }
    }
    let block = &bridge.typing;
    let screen_on = bridge::screen_on();
    let selection = if screen_on { block.selection.load(Ordering::Acquire) } else { 0 };
    let fast_now = speed.abs() * 3.6 > MOVING_KMH;
    let moving = {
        let mut since = MOVING_SINCE.lock().unwrap_or_else(|e| e.into_inner());
        if fast_now {
            let started = *since.get_or_insert_with(Instant::now);
            started.elapsed() >= MOVING_CONFIRM
        } else {
            *since = None;
            false
        }
    };
    let state = GATE.lock().unwrap_or_else(|e| e.into_inner()).update(selection, moving);
    LAST_SEEN_SELECTION.store(selection, Ordering::Release);
    LAST_CAN_TYPE.store(screen_on && !paused && !moving, Ordering::Release);
    // Paused (a menu, the game's map): its keys are its own, without letting go of the selection.
    let typing = state == TypingState::Typing && !paused;
    if TYPING.swap(typing, Ordering::AcqRel) != typing {
        log!("typing on the keyboard {}", if typing { "on" } else { "off" });
    }
    block.state.store(state as u32, Ordering::Release);
}

/// When the keys type: from a selection made while the truck stands still, until it moves; then not until a
/// new selection (the app's number changes with each).
#[derive(Debug, PartialEq)]
struct Gate {
    /// The selection last seen, and the one typing is allowed for (0: none).
    seen: u32,
    armed: u32,
}

impl Gate {
    fn update(&mut self, selection: u32, moving: bool) -> TypingState {
        if selection == 0 {
            (self.seen, self.armed) = (0, 0);
            return TypingState::Off;
        }
        if selection != self.seen {
            self.seen = selection;
            self.armed = if moving { 0 } else { selection };
        }
        if moving {
            self.armed = 0;
        }
        if self.armed == selection { TypingState::Typing } else { TypingState::Paused }
    }
}

/// Keys that stay the game's while typing: the F-keys, Print Screen, the Windows keys and the menu key
/// (screenshots, the game's own F-key functions, switching windows).
pub fn stays_the_games(key: u32) -> bool {
    (VK_F1.0 as u32..=VK_F24.0 as u32).contains(&key)
        || [VK_SNAPSHOT, VK_LWIN, VK_RWIN, VK_APPS].iter().any(|vk| vk.0 as u32 == key)
}

/// The same keys as DirectInput names them (scan codes, extended ones with 0x80): F1-F15, Print Screen
/// (SysRq), the Windows and menu keys.
pub fn stays_the_games_scancode(scancode: u32) -> bool {
    matches!(scancode, 0x3b..=0x44 | 0x57 | 0x58 | 0x64..=0x66 | 0xb7 | 0xdb..=0xdd)
}

/// A key pressed while typing (`key`, its scan code): queued for the app as what it types.
///
/// # Safety
/// On the game's window thread (the keyboard state read is that thread's).
pub unsafe fn press(key: u32, scancode: u32) {
    // SAFETY: on the thread whose keyboard state is asked (the caller's contract).
    unsafe {
        let typed = typed(key, scancode);
        let Some(bridge) = bridge::get() else { return };
        for code in typed {
            if !bridge.typing.keys.push(code) {
                log!("typing queue full, a key dropped");
            }
        }
    }
}

/// What a key press types: a key with its own meaning ([`key_meaning`]), or the characters the player's
/// keyboard layout gives (none for an accent key, whose accent waits for the next letter).
///
/// # Safety
/// As [`press`].
unsafe fn typed(key: u32, scancode: u32) -> Vec<u32> {
    // SAFETY: plain Windows calls with locals; the keyboard state is this thread's (the caller's contract).
    unsafe {
        let mut state = [0u8; 256];
        if GetKeyboardState(&mut state).is_err() {
            return Vec::new();
        }
        let down = |vk: u16| state[vk as usize] & 0x80 != 0;
        // Ctrl alone (Ctrl with Alt is AltGr, which types characters).
        let ctrl = down(VK_CONTROL.0) && !down(VK_MENU.0);
        if let Some(meaning) = key_meaning(key, ctrl) {
            return meaning.map(|key| key as u32).into_iter().collect();
        }
        let mut buffer = [0u16; 8];
        let layout = GetKeyboardLayout(0);
        let count = ToUnicodeEx(key, scancode, &state, &mut buffer, 0, Some(layout));
        if count <= 0 {
            return Vec::new();
        }
        String::from_utf16_lossy(&buffer[..count as usize]).chars().filter(|c| !c.is_control()).map(u32::from).collect()
    }
}

/// A key with a meaning of its own while typing: `Some(Some(key))`; `Some(None)` for one that types nothing
/// (other Ctrl shortcuts); `None` for one the layout turns into characters.
fn key_meaning(key: u32, ctrl: bool) -> Option<Option<TypedKey>> {
    match key {
        k if k == VK_BACK.0 as u32 => Some(Some(if ctrl { TypedKey::WordBackspace } else { TypedKey::Backspace })),
        k if k == VK_RETURN.0 as u32 => Some(Some(TypedKey::Enter)),
        k if k == VK_ESCAPE.0 as u32 => Some(Some(TypedKey::Escape)),
        k if k == u32::from(b'V') && ctrl => Some(Some(TypedKey::Paste)),
        _ if ctrl => Some(None),
        _ => None,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn types_from_a_selection_made_standing_still_until_the_truck_moves() {
        let mut gate = Gate { seen: 0, armed: 0 };
        assert_eq!(gate.update(0, false), TypingState::Off);
        // Selected while stopped: typing.
        assert_eq!(gate.update(1, false), TypingState::Typing);
        assert_eq!(gate.update(1, false), TypingState::Typing);
        // It moves: the keys are the game's, and stay so when it stops again (a red light).
        assert_eq!(gate.update(1, true), TypingState::Paused);
        assert_eq!(gate.update(1, false), TypingState::Paused);
        // Selected anew, standing still: typing again.
        assert_eq!(gate.update(2, false), TypingState::Typing);
        // Let go (submitted, Esc): off.
        assert_eq!(gate.update(0, false), TypingState::Off);
    }

    #[test]
    fn a_selection_made_while_moving_never_types() {
        let mut gate = Gate { seen: 0, armed: 0 };
        assert_eq!(gate.update(5, true), TypingState::Paused);
        assert_eq!(gate.update(5, false), TypingState::Paused);
        assert_eq!(gate.update(6, false), TypingState::Typing);
    }

    #[test]
    fn keys_with_meanings_of_their_own() {
        assert_eq!(key_meaning(VK_BACK.0 as u32, false), Some(Some(TypedKey::Backspace)));
        assert_eq!(key_meaning(VK_BACK.0 as u32, true), Some(Some(TypedKey::WordBackspace)));
        assert_eq!(key_meaning(VK_RETURN.0 as u32, false), Some(Some(TypedKey::Enter)));
        assert_eq!(key_meaning(VK_ESCAPE.0 as u32, false), Some(Some(TypedKey::Escape)));
        assert_eq!(key_meaning(u32::from(b'V'), true), Some(Some(TypedKey::Paste)));
        // A letter is the layout's; with Ctrl, nothing.
        assert_eq!(key_meaning(u32::from(b'V'), false), None);
        assert_eq!(key_meaning(u32::from(b'C'), true), Some(None));
    }

    #[test]
    fn some_keys_stay_the_games() {
        assert!(stays_the_games(VK_F1.0 as u32) && stays_the_games(VK_SNAPSHOT.0 as u32));
        assert!(!stays_the_games(u32::from(b'W')) && !stays_the_games(VK_RETURN.0 as u32));
        // F5 and the left Windows key as DirectInput names them; W (0x11) not.
        assert!(stays_the_games_scancode(0x3f) && stays_the_games_scancode(0xdb));
        assert!(!stays_the_games_scancode(0x11));
    }
}
