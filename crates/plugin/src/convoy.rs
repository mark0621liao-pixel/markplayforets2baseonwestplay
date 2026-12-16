//! ETS2 / ATS Convoy multiplayer reader (no teammate install required).
//!
//! Resolves the multiplayer manager and `mp_player_info_t` layout using the shared signature rules in
//! [`westplay_shared::convoy`]. If any rule fails to match uniquely (e.g. an unsupported game patch), or any
//! pointer/bounds sanity check fails at runtime, Convoy tracking logs the issue once and disables itself
//! cleanly for the remainder of the session so the game never crashes.

use std::collections::HashMap;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Mutex, OnceLock};
use std::time::{Duration, Instant};

use westplay_shared::convoy::{ConvoyOffsets, resolve_in_text};
use westplay_shared::{FixedStr, NEARBY_MAX, Nearby, NearbyPlayer};
use windows::Win32::System::LibraryLoader::GetModuleHandleW;
use windows::Win32::System::Memory::{
    MEM_COMMIT, MEMORY_BASIC_INFORMATION, PAGE_EXECUTE_READ, PAGE_EXECUTE_READWRITE, PAGE_EXECUTE_WRITECOPY,
    PAGE_PROTECTION_FLAGS, PAGE_READONLY, PAGE_READWRITE, PAGE_WRITECOPY, VirtualQuery,
};
use windows::core::PCWSTR;

use crate::navigation::Image;
use crate::{bridge, log};

const TICK_INTERVAL: Duration = Duration::from_millis(50);
const MAX_PLAYERS_CAP: usize = 512;
const MAX_WORLD_COORD: f64 = 500_000.0;
const MIN_USER_ADDR: usize = 0x1_0000;
const MAX_USER_ADDR: usize = 0x7FFF_FFFF_FFFF;
const MOVE_HEADING_SQ: f64 = 0.25; // (0.5 m)^2 before updating velocity heading fallback
const LOCAL_SELF_SQ: f64 = 0.09; // (0.3 m)^2 to ignore local player if listed in array
/// Reverse speed ceiling (m/s, ~30 km/h): sudden ~180° motion reversals below this speed are treated as
/// reversing so the map arrow keeps pointing toward the truck's nose instead of flipping backwards.
const REVERSE_MAX_MPS: f64 = 8.5;
/// Angular distance (in turns, 0.375 = 135°) beyond which low-speed movement is considered reversing.
const REVERSE_MIN_TURN_DIFF: f32 = 0.375;
const READABLE_PAGE_FLAGS: PAGE_PROTECTION_FLAGS = PAGE_PROTECTION_FLAGS(
    PAGE_READONLY.0
        | PAGE_READWRITE.0
        | PAGE_WRITECOPY.0
        | PAGE_EXECUTE_READ.0
        | PAGE_EXECUTE_READWRITE.0
        | PAGE_EXECUTE_WRITECOPY.0,
);

struct InitState {
    base: usize,
    offsets: Option<ConvoyOffsets>,
}

struct Runtime {
    last_tick: Instant,
    was_publishing: bool,
    disabled_runtime: bool,
    diag_logged: bool,
    empty_mgr_ticks: u32,
    publish_logged: bool,
    tracked: HashMap<usize, TrackedPeer>,
}

struct TrackedPeer {
    last_x: f64,
    last_z: f64,
    last_move: Instant,
    heading: f32,
    has_heading: bool,
}

static INIT: OnceLock<InitState> = OnceLock::new();
static RUNTIME: OnceLock<Mutex<Runtime>> = OnceLock::new();
static DISABLED_LOGGED: AtomicBool = AtomicBool::new(false);

fn init() -> &'static InitState {
    INIT.get_or_init(|| {
        // SAFETY: `GetModuleHandleW(null)` returns the main executable module mapped for the process lifetime.
        let base = unsafe { GetModuleHandleW(PCWSTR::null()) }.map(|h| h.0 as usize).unwrap_or(0);
        if base == 0 {
            log!("Convoy: failed to resolve main module handle; safely disabled");
            return InitState { base: 0, offsets: None };
        }
        // SAFETY: `base` is the main process PE image mapped for the lifetime of the process.
        let Some(image) = (unsafe { Image::of(base) }) else {
            log!("Convoy: PE header inspection failed; safely disabled");
            return InitState { base, offsets: None };
        };
        let (text_va, text_bytes) = image.text_slice();
        let Some(text_rva) = text_va.checked_sub(base).and_then(|v| u32::try_from(v).ok()) else {
            log!("Convoy: invalid .text RVA; safely disabled");
            return InitState { base, offsets: None };
        };
        let (rules, offsets) = resolve_in_text(text_rva, text_bytes);
        if let Some(resolved) = offsets {
            log!(
                "Convoy: signature check passed (mgr RVA {:#x}, pos +{:#x}/+{:#x})",
                resolved.manager_global_rva,
                resolved.player_pos_x_off,
                resolved.player_pos_z_off
            );
        } else {
            let bad: Vec<&str> = rules.iter().filter(|r| !r.matched).map(|r| r.name.as_str()).collect();
            log!("Convoy: signature check degraded (unmatched: {:?}); safely disabled", bad);
        }
        InitState { base, offsets }
    })
}

fn is_readable(addr: usize, len: usize) -> bool {
    if len == 0 {
        return true;
    }
    let Some(end) = addr.checked_add(len) else {
        return false;
    };
    if addr < MIN_USER_ADDR || end > MAX_USER_ADDR {
        return false;
    }
    let mut cur = addr;
    while cur < end {
        let mut mbi = MEMORY_BASIC_INFORMATION::default();
        // SAFETY: `VirtualQuery` writes to our stack-allocated `mbi` without dereferencing `cur`.
        let queried = unsafe { VirtualQuery(Some(cur as *const _), &mut mbi, size_of::<MEMORY_BASIC_INFORMATION>()) };
        if queried == 0 || mbi.State != MEM_COMMIT {
            return false;
        }
        if (mbi.Protect.0 & READABLE_PAGE_FLAGS.0) == 0 {
            return false;
        }
        let region_end = (mbi.BaseAddress as usize).saturating_add(mbi.RegionSize);
        if region_end <= cur {
            return false;
        }
        cur = region_end;
    }
    true
}

fn read_usize(addr: usize) -> Option<usize> {
    if !is_readable(addr, size_of::<usize>()) {
        return None;
    }
    // SAFETY: `is_readable` verified all virtual pages covering `addr..addr+8` are committed & readable.
    Some(unsafe { (addr as *const usize).read_unaligned() })
}

fn read_u16(addr: usize) -> Option<u16> {
    if !is_readable(addr, size_of::<u16>()) {
        return None;
    }
    // SAFETY: `is_readable` verified all virtual pages covering `addr..addr+2` are committed & readable.
    Some(unsafe { (addr as *const u16).read_unaligned() })
}

fn read_f32(addr: usize) -> Option<f32> {
    if !is_readable(addr, size_of::<f32>()) {
        return None;
    }
    // SAFETY: `is_readable` verified all virtual pages covering `addr..addr+4` are committed & readable.
    Some(unsafe { (addr as *const f32).read_unaligned() })
}

fn read_u64(addr: usize) -> Option<u64> {
    if !is_readable(addr, size_of::<u64>()) {
        return None;
    }
    // SAFETY: `is_readable` verified all virtual pages covering `addr..addr+8` are committed & readable.
    Some(unsafe { (addr as *const u64).read_unaligned() })
}

fn read_bytes(addr: usize, len: usize) -> Option<Vec<u8>> {
    if len == 0 || !is_readable(addr, len) {
        return None;
    }
    let mut out = vec![0u8; len];
    // SAFETY: `is_readable` verified all virtual pages covering `addr..addr+len` are committed & readable.
    unsafe {
        std::ptr::copy_nonoverlapping(addr as *const u8, out.as_mut_ptr(), len);
    }
    Some(out)
}

fn read_cstr_bounded(addr: usize, max_len: usize) -> Option<String> {
    if addr < MIN_USER_ADDR || addr > MAX_USER_ADDR {
        return None;
    }
    let bytes = read_bytes(addr, max_len).or_else(|| read_bytes(addr, 16))?;
    let nul = bytes.iter().position(|&b| b == 0)?;
    if nul == 0 {
        return None;
    }
    std::str::from_utf8(&bytes[..nul]).ok().map(str::to_owned)
}

fn is_plausible_player_name(raw: &str) -> bool {
    let trimmed = raw.trim();
    if trimmed.is_empty() || trimmed.len() > 95 {
        return false;
    }
    let has_non_ascii = trimmed.chars().any(|c| !c.is_ascii());
    if !has_non_ascii && trimmed.chars().count() < 2 {
        return false;
    }
    if trimmed.chars().any(|c| c.is_control() || c == '\u{FFFD}') {
        return false;
    }
    if trimmed.contains('/') || trimmed.contains('\\') || trimmed.contains("::") {
        return false;
    }
    let lower = trimmed.to_ascii_lowercase();
    for bad in ["mp_", "scs_", "vehicle.", "chassis.", "cabin.", ".pmg", ".sii", ".dds", ".pmd", ".tobj", ".mat"] {
        if lower.contains(bad) {
            return false;
        }
    }
    trimmed.chars().any(|c| c.is_alphanumeric())
}

fn probe_struct_name(base_ptr: usize, skip_ptr: usize, tag: &str, emit_diag: bool, idx: usize) -> Option<String> {
    if base_ptr < MIN_USER_ADDR || base_ptr > MAX_USER_ADDR {
        return None;
    }
    let mut found: Option<String> = None;
    let mut logged = 0usize;
    let mut off = 0x18usize;
    while off <= 0x1B0 {
        let mut candidate: Option<String> = None;
        // 1. Check MSVC std::string layout (`+0x00`: buf/ptr, `+0x10`: size, `+0x18`: capacity).
        if let (Some(len), Some(cap)) = (read_usize(base_ptr + off + 0x10), read_usize(base_ptr + off + 0x18))
            && (2..=95).contains(&len)
            && cap >= len
            && cap <= 512
        {
            let bytes = if cap < 16 {
                read_bytes(base_ptr + off, len)
            } else {
                read_usize(base_ptr + off).and_then(|ptr| read_bytes(ptr, len))
            };
            if let Some(b) = bytes
                && let Ok(s) = std::str::from_utf8(&b)
                && is_plausible_player_name(s)
            {
                candidate = Some(s.trim().to_owned());
            }
        }
        // 2. Check `prism::string` / direct `*const c_char` pointer.
        if candidate.is_none()
            && let Some(ptr) = read_usize(base_ptr + off)
            && ptr != skip_ptr
            && ptr >= MIN_USER_ADDR
            && ptr <= MAX_USER_ADDR
            && let Some(s) = read_cstr_bounded(ptr, 96)
            && is_plausible_player_name(&s)
        {
            candidate = Some(s.trim().to_owned());
        }
        if let Some(name) = candidate {
            if emit_diag && idx < 2 && logged < 4 {
                log!("Convoy: diag slot[{idx}] {tag} name candidate +{off:#x} = {:?}", name);
                logged += 1;
            }
            if found.is_none() {
                found = Some(name);
                if !emit_diag || idx >= 2 {
                    break;
                }
            }
        }
        off += 8;
    }
    found
}

/// Safely probes `mp_player_info_t` (and its `unit_ptr` fallback) for the peer's Convoy/Steam display name.
/// Every memory access is bounded by `VirtualQuery` (`is_readable`).
fn read_peer_name(player_ptr: usize, unit_ptr: usize, emit_diag: bool, idx: usize) -> Option<String> {
    probe_struct_name(player_ptr, unit_ptr, "player", emit_diag, idx)
        .or_else(|| probe_struct_name(unit_ptr, player_ptr, "unit", emit_diag, idx))
}

fn plausible_pos(raw_x: f32, raw_z: f32) -> Option<(f64, f64)> {
    let (px, pz) = (raw_x as f64, raw_z as f64);
    if !px.is_finite()
        || !pz.is_finite()
        || px.abs() > MAX_WORLD_COORD
        || pz.abs() > MAX_WORLD_COORD
        || (px.abs() < 1e-3 && pz.abs() < 1e-3)
    {
        return None;
    }
    Some((px, pz))
}

fn velocity_heading(dx: f64, dz: f64) -> f32 {
    let yaw = (-dx).atan2(-dz) as f32;
    (yaw / std::f32::consts::TAU).rem_euclid(1.0)
}

fn turns_apart(a: f32, b: f32) -> f32 {
    let diff = (a - b).rem_euclid(1.0);
    diff.min(1.0 - diff)
}

fn update_peer_heading(peer: &mut TrackedPeer, px: f64, pz: f64, now: Instant) {
    let dx = px - peer.last_x;
    let dz = pz - peer.last_z;
    let dist_sq = dx * dx + dz * dz;
    if dist_sq < MOVE_HEADING_SQ {
        return;
    }
    let dt = now.saturating_duration_since(peer.last_move).as_secs_f64();
    let speed_mps = if dt > 1e-3 { dist_sq.sqrt() / dt } else { f64::INFINITY };
    let move_heading = velocity_heading(dx, dz);
    peer.heading = if peer.has_heading
        && speed_mps < REVERSE_MAX_MPS
        && turns_apart(move_heading, peer.heading) >= REVERSE_MIN_TURN_DIFF
    {
        (move_heading + 0.5).rem_euclid(1.0)
    } else {
        move_heading
    };
    peer.has_heading = true;
    peer.last_x = px;
    peer.last_z = pz;
    peer.last_move = now;
}

fn clear_nearby(state: &mut Runtime) {
    if state.was_publishing {
        if let Some(b) = bridge::get() {
            b.plugin.nearby.write(&Nearby::default());
        }
        state.was_publishing = false;
        state.tracked.clear();
    }
}

fn log_degrade_once(reason: &str) {
    if !DISABLED_LOGGED.swap(true, Ordering::AcqRel) {
        log!("Convoy: runtime bounds check failed ({reason}); safely disabled for this session");
    }
}

/// Polls Convoy session peers and writes their positions to `bridge.plugin.nearby` when TruckersMP is
/// inactive. Called at the end of a telemetry frame on the game's main thread.
pub fn tick(local_x: f64, local_z: f64) {
    let init = init();
    let Some(offsets) = init.offsets else {
        return;
    };

    let rt_mutex = RUNTIME.get_or_init(|| {
        Mutex::new(Runtime {
            last_tick: Instant::now() - TICK_INTERVAL,
            was_publishing: false,
            disabled_runtime: false,
            diag_logged: false,
            empty_mgr_ticks: 0,
            publish_logged: false,
            tracked: HashMap::new(),
        })
    });
    let mut rt = rt_mutex.lock().unwrap_or_else(|e| e.into_inner());
    if rt.disabled_runtime {
        return;
    }
    if crate::truckersmp::active() {
        // TruckersMP owns `nearby` when connected; don't overwrite its entries.
        rt.was_publishing = false;
        rt.tracked.clear();
        return;
    }
    let now = Instant::now();
    if now.duration_since(rt.last_tick) < TICK_INTERVAL {
        return;
    }
    rt.last_tick = now;

    let Some(b) = bridge::get() else {
        return;
    };
    let Some(mgr) = read_usize(init.base + offsets.manager_global_rva as usize) else {
        rt.disabled_runtime = true;
        clear_nearby(&mut rt);
        log_degrade_once("manager pointer address unreadable");
        return;
    };
    if mgr == 0 {
        rt.empty_mgr_ticks = rt.empty_mgr_ticks.saturating_add(1);
        if rt.empty_mgr_ticks == 100 && !rt.diag_logged {
            log!("Convoy: diag mgr=0x0 after 5s (not in Convoy session or manager pointer empty)");
        }
        clear_nearby(&mut rt);
        return;
    }

    let Some(active_count) = read_usize(mgr + offsets.active_count_off as usize) else {
        rt.disabled_runtime = true;
        clear_nearby(&mut rt);
        log_degrade_once("active count unreadable");
        return;
    };
    if active_count == 0 {
        rt.empty_mgr_ticks = rt.empty_mgr_ticks.saturating_add(1);
        if rt.empty_mgr_ticks == 100 && !rt.diag_logged {
            log!("Convoy: diag mgr={mgr:#x} active=0 after 5s");
        }
        clear_nearby(&mut rt);
        return;
    }
    if active_count > MAX_PLAYERS_CAP {
        rt.disabled_runtime = true;
        clear_nearby(&mut rt);
        log_degrade_once("implausible active player count");
        return;
    }

    let array_base = mgr + offsets.players_array_off as usize;
    let (Some(array_data), Some(array_cap)) = (read_usize(array_base + 0x08), read_usize(array_base + 0x10)) else {
        rt.disabled_runtime = true;
        clear_nearby(&mut rt);
        log_degrade_once("player array descriptor unreadable");
        return;
    };
    if array_data == 0 || active_count > array_cap || array_cap > MAX_PLAYERS_CAP * 4 {
        rt.disabled_runtime = true;
        clear_nearby(&mut rt);
        log_degrade_once("player array bounds invalid");
        return;
    }

    let mut nearby = Nearby {
        frame: b.plugin.heartbeat.load(Ordering::Relaxed).max(1),
        server: 0,
        local: 0,
        ..Nearby::default()
    };

    let mut seen = Vec::with_capacity(active_count.min(NEARBY_MAX));
    let mut slot_label = 1usize;
    let emit_diag = !rt.diag_logged;
    if emit_diag {
        rt.diag_logged = true;
        log!(
            "Convoy: diag mgr={mgr:#x} active={active_count} cap={array_cap} data={array_data:#x} local=({local_x:.1},{local_z:.1})"
        );
    }

    for idx in 0..active_count {
        if nearby.count as usize >= NEARBY_MAX {
            break;
        }
        let Some(player_ptr) = read_usize(array_data + idx * size_of::<usize>()) else {
            continue;
        };
        if player_ptr == 0 {
            continue;
        }
        let unit_ptr = read_usize(player_ptr + offsets.player_unit_off as usize).unwrap_or(0);
        let player_tag = read_u16(player_ptr + 0x10);
        let unit_tag = if unit_ptr != 0 { read_u16(unit_ptr + 0x48) } else { None };
        let unit_valid = unit_ptr != 0 && unit_tag.is_some() && unit_tag == player_tag;

        let p_pos = read_f32(player_ptr + offsets.player_pos_x_off as usize)
            .zip(read_f32(player_ptr + offsets.player_pos_z_off as usize))
            .and_then(|(x, z)| plausible_pos(x, z));
        let u_pos = if unit_valid {
            read_f32(unit_ptr + offsets.player_pos_x_off as usize)
                .zip(read_f32(unit_ptr + offsets.player_pos_z_off as usize))
                .and_then(|(x, z)| plausible_pos(x, z))
        } else {
            None
        };

        if emit_diag && idx < 4 {
            let ts = read_u64(player_ptr + 0x20).unwrap_or(0);
            let f_a8 = read_f32(player_ptr + 0xA8);
            let f_ac = read_f32(player_ptr + 0xAC);
            let f_b8 = read_f32(player_ptr + 0xB8);
            let f_bc = read_f32(player_ptr + 0xBC);
            let f_c0 = read_f32(player_ptr + 0xC0);
            let f_c4 = read_f32(player_ptr + 0xC4);
            log!(
                "Convoy: diag slot[{idx}] ptr={player_ptr:#x} unit={unit_ptr:#x} tags=({unit_tag:?},{player_tag:?}) ts={ts} p_pos={p_pos:?} u_pos={u_pos:?} near=({f_a8:?},{f_ac:?}|b8={f_b8:?},bc={f_bc:?},c0={f_c0:?},c4={f_c4:?})"
            );
        }

        // Prefer whichever validated candidate (`player_ptr` or `unit_ptr`) yields coordinates closer to the
        // local truck (allows `unit_ptr == 0` just like the game's `jz +0x0E` guard).
        let pos = match (p_pos, u_pos) {
            (Some(p), Some(u)) => {
                let dp = (p.0 - local_x).powi(2) + (p.1 - local_z).powi(2);
                let du = (u.0 - local_x).powi(2) + (u.1 - local_z).powi(2);
                if du < dp { Some(u) } else { Some(p) }
            }
            (Some(p), None) => Some(p),
            (None, Some(u)) => Some(u),
            (None, None) => None,
        };
        let Some((px, pz)) = pos else {
            continue;
        };

        let dself_x = px - local_x;
        let dself_z = pz - local_z;
        if dself_x * dself_x + dself_z * dself_z < LOCAL_SELF_SQ {
            continue;
        }

        let peer = rt.tracked.entry(player_ptr).or_insert(TrackedPeer {
            last_x: px,
            last_z: pz,
            last_move: now,
            heading: 0.0,
            has_heading: false,
        });
        update_peer_heading(peer, px, pz, now);
        seen.push(player_ptr);

        let peer_name = read_peer_name(player_ptr, unit_ptr, emit_diag, idx)
            .unwrap_or_else(|| format!("Convoy #{slot_label}"));
        let id = ((player_ptr >> 3) & 0x7FFF_FFFF) as i32;
        nearby.players[nearby.count as usize] = NearbyPlayer {
            id: id.max(1),
            heading: peer.heading,
            x: px,
            z: pz,
            name: FixedStr::new(&peer_name),
        };
        nearby.count += 1;
        slot_label += 1;
    }

    rt.tracked.retain(|ptr, _| seen.contains(ptr));
    if nearby.count > 0 {
        if !rt.publish_logged {
            rt.publish_logged = true;
            let p0 = &nearby.players[0];
            log!("Convoy: publishing {} peer(s) (first at {:.1}, {:.1})", nearby.count, p0.x, p0.z);
        }
        b.plugin.nearby.write(&nearby);
        rt.was_publishing = true;
    } else {
        clear_nearby(&mut rt);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn convoy_peer_keeps_nose_heading_when_reversing_at_low_speed() {
        let t0 = Instant::now();
        let mut peer = TrackedPeer { last_x: 0.0, last_z: 0.0, last_move: t0, heading: 0.0, has_heading: false };
        // Drive north (-z) at 10 m/s -> heading 0.0 (north).
        update_peer_heading(&mut peer, 0.0, -10.0, t0 + Duration::from_secs(1));
        assert!(turns_apart(peer.heading, 0.0) < 1e-4, "heading={}", peer.heading);
        // Reverse south (+z) slowly at 3 m/s -> nose keeps facing north (0.0), not south (0.5).
        update_peer_heading(&mut peer, 0.0, -7.0, t0 + Duration::from_secs(2));
        assert!(turns_apart(peer.heading, 0.0) < 1e-4, "reversing flipped heading to {}", peer.heading);
        // Drive fast south (+z) at 15 m/s -> adopts south (0.5).
        update_peer_heading(&mut peer, 0.0, 8.0, t0 + Duration::from_secs(3));
        assert!(turns_apart(peer.heading, 0.5) < 1e-4, "fast south heading={}", peer.heading);
    }
}
