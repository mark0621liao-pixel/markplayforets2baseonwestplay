//! Static PE verification, signature matching, and Convoy multiplayer layout resolution.
//!
//! Used both at rest (companion/setup verifying `eurotrucks2.exe` / `amtrucks.exe` after a game patch without
//! launching the game) and in-process by the game plugin so one pattern set governs both checks.

use std::fmt;
use std::fs::File;
use std::io::Read;
use std::path::Path;

const DOS_MAGIC: u16 = 0x5A4D;
const PE_SIGNATURE: [u8; 4] = *b"PE\0\0";
const PE64_OPTIONAL_MAGIC: u16 = 0x020B;
const MAX_SECTIONS: usize = 64;
const HEADER_READ_LIMIT: usize = 16 * 1024;

/// Fingerprint identifying a specific build of a game executable (`TimeDateStamp` + `SizeOfImage`).
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
#[cfg_attr(feature = "serde", derive(serde::Serialize, serde::Deserialize))]
#[cfg_attr(feature = "serde", serde(rename_all = "camelCase"))]
pub struct PeFingerprint {
    pub time_date_stamp: u32,
    pub size_of_image: u32,
}

impl PeFingerprint {
    /// Short stable string form (`TTTTTTTT:SSSSSSSS`) used in caches and diagnostics.
    pub fn tag(self) -> String {
        format!("{:08X}:{:08X}", self.time_date_stamp, self.size_of_image)
    }
}

/// Errors returned while reading or validating a PE64 executable image.
#[derive(Clone, Debug, PartialEq, Eq)]
pub enum PeError {
    Io(String),
    InvalidHeader(&'static str),
    MissingTextSection,
}

impl fmt::Display for PeError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::Io(err) => write!(f, "I/O error: {err}"),
            Self::InvalidHeader(msg) => write!(f, "invalid PE64 header: {msg}"),
            Self::MissingTextSection => write!(f, "executable has no valid .text section"),
        }
    }
}

impl std::error::Error for PeError {}

/// Parsed `.text` section bounds plus image fingerprint from a PE64 image.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct PeLayout {
    pub fingerprint: PeFingerprint,
    pub text_rva: u32,
    pub text_virtual_size: u32,
    pub text_raw_offset: u32,
    pub text_raw_size: u32,
}

/// Outcome for one named signature rule.
#[derive(Clone, Debug, PartialEq, Eq)]
#[cfg_attr(feature = "serde", derive(serde::Serialize, serde::Deserialize))]
#[cfg_attr(feature = "serde", serde(rename_all = "camelCase"))]
pub struct RuleOutcome {
    pub name: String,
    pub matched: bool,
    pub count: usize,
}

/// Offsets decoded from the Convoy signature rules for a verified binary.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct ConvoyOffsets {
    pub manager_global_rva: u32,
    pub active_count_off: u32,
    pub players_array_off: u32,
    pub player_pos_x_off: u32,
    pub player_pos_z_off: u32,
    pub player_unit_off: u32,
}

/// Full static healthcheck result for a game executable.
#[derive(Clone, Debug, PartialEq, Eq)]
#[cfg_attr(feature = "serde", derive(serde::Serialize, serde::Deserialize))]
#[cfg_attr(feature = "serde", serde(rename_all = "camelCase"))]
pub struct HealthReport {
    pub compatible: bool,
    pub fingerprint: PeFingerprint,
    pub rules: Vec<RuleOutcome>,
    pub unmatched: Vec<String>,
    pub error: Option<String>,
}

/// Byte + mask (`0xFF` match, `0x00` wildcard) signature rule.
#[derive(Clone, Copy, Debug)]
pub struct Pattern {
    pub name: &'static str,
    pub bytes: &'static [u8],
    pub mask: &'static [u8],
}

/// Primary Convoy player iteration loop (`g_mp_manager`, active count `+0x2E8`, player array `+0x2D8`).
pub const RULE_MANAGER_LOOP: Pattern = Pattern {
    name: "convoy_manager_loop",
    bytes: &[
        0x4C, 0x8B, 0x35, 0x00, 0x00, 0x00, 0x00, // mov r14, [g_mp_manager]
        0x45, 0x33, 0xFF, // xor r15d, r15d
        0xF3, 0x0F, 0x10, 0x3D, 0x00, 0x00, 0x00, 0x00, // movss xmm7, [const]
        0x33, 0xFF, // xor edi, edi
        0x49, 0x8B, 0x86, 0xE8, 0x02, 0x00, 0x00, // mov rax, [r14 + 0x2E8]
        0x48, 0x85, 0xC0, // test rax, rax
        0x0F, 0x84, 0x00, 0x00, 0x00, 0x00, // jz ...
        0x48, 0x3B, 0xF8, // cmp rdi, rax
        0x0F, 0x83, 0x00, 0x00, 0x00, 0x00, // jae ...
        0x49, 0x8D, 0x8E, 0xD8, 0x02, 0x00, 0x00, // lea rcx, [r14 + 0x2D8]
        0x48, 0x3B, 0x79, 0x10, // cmp rdi, [rcx + 0x10]
    ],
    mask: &[
        0xFF, 0xFF, 0xFF, 0x00, 0x00, 0x00, 0x00, //
        0xFF, 0xFF, 0xFF, //
        0xFF, 0xFF, 0xFF, 0xFF, 0x00, 0x00, 0x00, 0x00, //
        0xFF, 0xFF, //
        0xFF, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF, //
        0xFF, 0xFF, 0xFF, //
        0xFF, 0xFF, 0x00, 0x00, 0x00, 0x00, //
        0xFF, 0xFF, 0xFF, //
        0xFF, 0xFF, 0x00, 0x00, 0x00, 0x00, //
        0xFF, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF, //
        0xFF, 0xFF, 0xFF, 0xFF, //
    ],
};

/// Secondary Convoy player iteration loop cross-checking `g_mp_manager` global RVA and array offsets.
pub const RULE_SECONDARY_LOOP: Pattern = Pattern {
    name: "convoy_secondary_loop",
    bytes: &[
        0x4C, 0x8B, 0x3D, 0x00, 0x00, 0x00, 0x00, // mov r15, [g_mp_manager]
        0x45, 0x33, 0xC0, // xor r8d, r8d
        0x41, 0x8B, 0xD8, // mov ebx, r8d
        0x49, 0x8B, 0x87, 0xE8, 0x02, 0x00, 0x00, // mov rax, [r15 + 0x2E8]
        0x48, 0x85, 0xC0, // test rax, rax
        0x0F, 0x84, 0x00, 0x00, 0x00, 0x00, // jz ...
        0x4C, 0x8D, 0x25, 0x00, 0x00, 0x00, 0x00, // lea r12, [const]
        0x48, 0x3B, 0xD8, // cmp rbx, rax
        0x0F, 0x83, 0x00, 0x00, 0x00, 0x00, // jae ...
        0x49, 0x8D, 0x8F, 0xD8, 0x02, 0x00, 0x00, // lea rcx, [r15 + 0x2D8]
        0x48, 0x3B, 0x59, 0x10, // cmp rbx, [rcx + 0x10]
    ],
    mask: &[
        0xFF, 0xFF, 0xFF, 0x00, 0x00, 0x00, 0x00, //
        0xFF, 0xFF, 0xFF, //
        0xFF, 0xFF, 0xFF, //
        0xFF, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF, //
        0xFF, 0xFF, 0xFF, //
        0xFF, 0xFF, 0x00, 0x00, 0x00, 0x00, //
        0xFF, 0xFF, 0xFF, 0x00, 0x00, 0x00, 0x00, //
        0xFF, 0xFF, 0xFF, //
        0xFF, 0xFF, 0x00, 0x00, 0x00, 0x00, //
        0xFF, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF, //
        0xFF, 0xFF, 0xFF, 0xFF, //
    ],
};

/// Reads `(x, z)` map coordinates (`+0xB0`, `+0xB4`) inside the Convoy map overlay loop.
pub const RULE_PLAYER_POS: Pattern = Pattern {
    name: "convoy_player_pos",
    bytes: &[
        0x48, 0x8B, 0x5E, 0x20, // mov rbx, [rsi + 0x20]
        0x48, 0x8B, 0x01, // mov rax, [rcx]
        0xFF, 0x50, 0x58, // call [rax + 0x58]
        0x48, 0x8B, 0x00, // mov rax, [rax]
        0x48, 0x2B, 0xC3, // sub rax, rbx
        0x48, 0x3D, 0x80, 0x96, 0x98, 0x00, // cmp rax, 10_000_000
        0x0F, 0x8D, 0x00, 0x00, 0x00, 0x00, // jge ...
        0xF3, 0x0F, 0x10, 0x9E, 0xB4, 0x00, 0x00, 0x00, // movss xmm3, [rsi + 0xB4]
        0x48, 0x8D, 0x4C, 0x24, 0x4C, // lea rcx, [rsp + 0x4C]
        0xF3, 0x0F, 0x10, 0x8E, 0xB0, 0x00, 0x00, 0x00, // movss xmm1, [rsi + 0xB0]
    ],
    mask: &[
        0xFF, 0xFF, 0xFF, 0xFF, //
        0xFF, 0xFF, 0xFF, //
        0xFF, 0xFF, 0xFF, //
        0xFF, 0xFF, 0xFF, //
        0xFF, 0xFF, 0xFF, //
        0xFF, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF, //
        0xFF, 0xFF, 0x00, 0x00, 0x00, 0x00, //
        0xFF, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF, //
        0xFF, 0xFF, 0xFF, 0xFF, 0xFF, //
        0xFF, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF, //
    ],
};

/// Validates `mp_player_info_t` unit tag check (`[player+0x08]` -> `[unit+0x48] == [player+0x10]`).
pub const RULE_PLAYER_UNIT_GUARD: Pattern = Pattern {
    name: "convoy_player_unit_guard",
    bytes: &[
        0x49, 0x8D, 0x8F, 0xD8, 0x02, 0x00, 0x00, // lea rcx, [r15 + 0x2D8]
        0x4C, 0x3B, 0x71, 0x10, // cmp r14, [rcx + 0x10]
        0x0F, 0x83, 0x00, 0x00, 0x00, 0x00, // jae ...
        0x48, 0x8B, 0x41, 0x08, // mov rax, [rcx + 0x08]
        0x4A, 0x8B, 0x1C, 0xF0, // mov rbx, [rax + r14 * 8]
        0x48, 0x85, 0xDB, // test rbx, rbx
        0x0F, 0x84, 0x00, 0x00, 0x00, 0x00, // jz ...
        0x48, 0x8B, 0x43, 0x08, // mov rax, [rbx + 0x08]
        0x48, 0x85, 0xC0, // test rax, rax
        0x74, 0x0E, // jz +0x0E
        0x0F, 0xB7, 0x40, 0x48, // movzx eax, word ptr [rax + 0x48]
        0x66, 0x39, 0x43, 0x10, // cmp [rbx + 0x10], ax
    ],
    mask: &[
        0xFF, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF, //
        0xFF, 0xFF, 0xFF, 0xFF, //
        0xFF, 0xFF, 0x00, 0x00, 0x00, 0x00, //
        0xFF, 0xFF, 0xFF, 0xFF, //
        0xFF, 0xFF, 0xFF, 0xFF, //
        0xFF, 0xFF, 0xFF, //
        0xFF, 0xFF, 0x00, 0x00, 0x00, 0x00, //
        0xFF, 0xFF, 0xFF, 0xFF, //
        0xFF, 0xFF, 0xFF, //
        0xFF, 0xFF, //
        0xFF, 0xFF, 0xFF, 0xFF, //
        0xFF, 0xFF, 0xFF, 0xFF, //
    ],
};

/// All signature rules checked to verify Convoy memory layout compatibility.
pub const CONVOY_RULES: &[Pattern] =
    &[RULE_MANAGER_LOOP, RULE_SECONDARY_LOOP, RULE_PLAYER_POS, RULE_PLAYER_UNIT_GUARD];

fn read_u16_le(bytes: &[u8], off: usize) -> Option<u16> {
    let slice = bytes.get(off..off + 2)?;
    Some(u16::from_le_bytes([slice[0], slice[1]]))
}

fn read_u32_le(bytes: &[u8], off: usize) -> Option<u32> {
    let slice = bytes.get(off..off + 4)?;
    Some(u32::from_le_bytes([slice[0], slice[1], slice[2], slice[3]]))
}

fn read_i32_le(bytes: &[u8], off: usize) -> Option<i32> {
    let slice = bytes.get(off..off + 4)?;
    Some(i32::from_le_bytes([slice[0], slice[1], slice[2], slice[3]]))
}

/// Parses PE64 headers from an initial header slice (`bytes`) without requiring the entire file.
pub fn parse_pe_layout(bytes: &[u8]) -> Result<PeLayout, PeError> {
    if read_u16_le(bytes, 0) != Some(DOS_MAGIC) {
        return Err(PeError::InvalidHeader("missing MZ signature"));
    }
    let e_lfanew = read_u32_le(bytes, 0x3C).ok_or(PeError::InvalidHeader("missing e_lfanew"))? as usize;
    let sig = bytes.get(e_lfanew..e_lfanew + 4).ok_or(PeError::InvalidHeader("e_lfanew out of bounds"))?;
    if sig != PE_SIGNATURE {
        return Err(PeError::InvalidHeader("missing PE signature"));
    }
    let coff = e_lfanew + 4;
    let num_sections = read_u16_le(bytes, coff + 2).ok_or(PeError::InvalidHeader("missing section count"))? as usize;
    if num_sections == 0 || num_sections > MAX_SECTIONS {
        return Err(PeError::InvalidHeader("implausible section count"));
    }
    let time_date_stamp = read_u32_le(bytes, coff + 4).ok_or(PeError::InvalidHeader("missing TimeDateStamp"))?;
    let opt_size = read_u16_le(bytes, coff + 16).ok_or(PeError::InvalidHeader("missing SizeOfOptionalHeader"))? as usize;
    let opt = coff + 20;
    if opt_size < 0x40 || bytes.len() < opt + opt_size {
        return Err(PeError::InvalidHeader("truncated optional header"));
    }
    if read_u16_le(bytes, opt) != Some(PE64_OPTIONAL_MAGIC) {
        return Err(PeError::InvalidHeader("not a PE32+ (64-bit) image"));
    }
    let size_of_image = read_u32_le(bytes, opt + 56).ok_or(PeError::InvalidHeader("missing SizeOfImage"))?;
    let sections_start = opt + opt_size;
    let mut text = None;
    for i in 0..num_sections {
        let entry = sections_start + i * 40;
        let name = bytes.get(entry..entry + 8).ok_or(PeError::InvalidHeader("truncated section table"))?;
        if name.starts_with(b".text\0") || name == b".text\0\0\0" {
            let text_virtual_size = read_u32_le(bytes, entry + 8).ok_or(PeError::InvalidHeader("section vsize"))?;
            let text_rva = read_u32_le(bytes, entry + 12).ok_or(PeError::InvalidHeader("section rva"))?;
            let text_raw_size = read_u32_le(bytes, entry + 16).ok_or(PeError::InvalidHeader("section raw size"))?;
            let text_raw_offset = read_u32_le(bytes, entry + 20).ok_or(PeError::InvalidHeader("section raw ptr"))?;
            text = Some((text_rva, text_virtual_size, text_raw_offset, text_raw_size));
            break;
        }
    }
    let (text_rva, text_virtual_size, text_raw_offset, text_raw_size) = text.ok_or(PeError::MissingTextSection)?;
    Ok(PeLayout {
        fingerprint: PeFingerprint { time_date_stamp, size_of_image },
        text_rva,
        text_virtual_size,
        text_raw_offset,
        text_raw_size,
    })
}

/// Reads just the PE64 header fingerprint (`TimeDateStamp`, `SizeOfImage`) from `path` on disk.
pub fn read_pe_fingerprint(path: &Path) -> Result<PeFingerprint, PeError> {
    let mut file = File::open(path).map_err(|e| PeError::Io(e.to_string()))?;
    let mut buf = vec![0u8; HEADER_READ_LIMIT];
    let n = file.read(&mut buf).map_err(|e| PeError::Io(e.to_string()))?;
    buf.truncate(n);
    Ok(parse_pe_layout(&buf)?.fingerprint)
}

/// All starting offsets of `pattern` in `haystack`.
pub fn find_all(haystack: &[u8], pattern: &Pattern) -> Vec<usize> {
    if pattern.bytes.is_empty() || pattern.bytes.len() != pattern.mask.len() || haystack.len() < pattern.bytes.len() {
        return Vec::new();
    }
    let len = pattern.bytes.len();
    let first_fixed = pattern.mask.iter().position(|&m| m == 0xFF);
    let mut hits = Vec::new();
    let last = haystack.len() - len;
    let mut i = 0;
    while i <= last {
        if let Some(pivot) = first_fixed
            && haystack[i + pivot] != pattern.bytes[pivot]
        {
            i += 1;
            continue;
        }
        let window = &haystack[i..i + len];
        let matched = window
            .iter()
            .zip(pattern.bytes.iter().zip(pattern.mask.iter()))
            .all(|(&b, (&p, &m))| (b & m) == (p & m));
        if matched {
            hits.push(i);
        }
        i += 1;
    }
    hits
}

/// Resolves an x86_64 RIP-relative displacement inside `text` to an image RVA.
pub fn decode_rip_target_rva(
    text_rva: u32,
    text: &[u8],
    match_offset: usize,
    disp_offset: usize,
    next_insn_offset: usize,
) -> Option<u32> {
    let disp = read_i32_le(text, match_offset.checked_add(disp_offset)?)? as i64;
    let next_rva = text_rva as i64 + match_offset as i64 + next_insn_offset as i64;
    let target = next_rva + disp;
    u32::try_from(target).ok()
}

/// Evaluates all Convoy signature rules against `.text` bytes starting at `text_rva` and extracts offsets
/// only if every rule matches uniquely and both manager global loads resolve to the same RVA.
pub fn resolve_in_text(text_rva: u32, text: &[u8]) -> (Vec<RuleOutcome>, Option<ConvoyOffsets>) {
    let mut outcomes = Vec::with_capacity(CONVOY_RULES.len());
    let mut first_hits = [None; 4];

    for (idx, rule) in CONVOY_RULES.iter().enumerate() {
        let hits = find_all(text, rule);
        let count = hits.len();
        let matched = count == 1;
        if matched {
            first_hits[idx] = Some(hits[0]);
        }
        outcomes.push(RuleOutcome { name: rule.name.to_owned(), matched, count });
    }

    let [Some(m1), Some(m2), Some(m3), Some(_m4)] = first_hits else {
        return (outcomes, None);
    };

    let Some(mgr1) = decode_rip_target_rva(text_rva, text, m1, 3, 7) else {
        return (outcomes, None);
    };
    let Some(mgr2) = decode_rip_target_rva(text_rva, text, m2, 3, 7) else {
        return (outcomes, None);
    };
    if mgr1 != mgr2 {
        return (outcomes, None);
    }

    let (
        Some(active_count_off),
        Some(players_array_off),
        Some(player_pos_z_off),
        Some(player_pos_x_off),
    ) = (
        read_u32_le(text, m1 + 23),
        read_u32_le(text, m1 + 48),
        read_u32_le(text, m3 + 32),
        read_u32_le(text, m3 + 45),
    )
    else {
        return (outcomes, None);
    };

    (
        outcomes,
        Some(ConvoyOffsets {
            manager_global_rva: mgr1,
            active_count_off,
            players_array_off,
            player_pos_x_off,
            player_pos_z_off,
            player_unit_off: 0x08,
        }),
    )
}

/// Checks full PE64 executable bytes in memory and returns rule outcomes + fingerprint compatibility.
pub fn check_pe_bytes(bytes: &[u8]) -> Result<HealthReport, PeError> {
    let layout = parse_pe_layout(bytes)?;
    let start = layout.text_raw_offset as usize;
    let size = (layout.text_raw_size.min(layout.text_virtual_size)) as usize;
    let text = bytes.get(start..start.saturating_add(size)).ok_or(PeError::MissingTextSection)?;
    let (rules, offsets) = resolve_in_text(layout.text_rva, text);
    let unmatched: Vec<String> = rules.iter().filter(|r| !r.matched).map(|r| r.name.clone()).collect();
    let error = if offsets.is_none() && unmatched.is_empty() {
        Some("convoy manager global cross-check mismatch".to_owned())
    } else {
        None
    };
    Ok(HealthReport {
        compatible: offsets.is_some() && unmatched.is_empty(),
        fingerprint: layout.fingerprint,
        rules,
        unmatched,
        error,
    })
}

/// Runs [`check_pe_bytes`] against an executable file on disk without launching it.
pub fn check_pe_file(path: &Path) -> Result<HealthReport, PeError> {
    let bytes = std::fs::read(path).map_err(|e| PeError::Io(e.to_string()))?;
    check_pe_bytes(&bytes)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn synthetic_pe(stamp: u32, image_size: u32, text: &[u8]) -> Vec<u8> {
        let text_raw_off: usize = 0x200;
        let opt_size: usize = 0xF0;
        let e_lfanew: usize = 0x80;
        let mut pe = vec![0u8; text_raw_off + text.len()];
        pe[0..2].copy_from_slice(&DOS_MAGIC.to_le_bytes());
        pe[0x3C..0x40].copy_from_slice(&(e_lfanew as u32).to_le_bytes());
        pe[e_lfanew..e_lfanew + 4].copy_from_slice(&PE_SIGNATURE);
        let coff = e_lfanew + 4;
        pe[coff + 2..coff + 4].copy_from_slice(&1u16.to_le_bytes());
        pe[coff + 4..coff + 8].copy_from_slice(&stamp.to_le_bytes());
        pe[coff + 16..coff + 18].copy_from_slice(&(opt_size as u16).to_le_bytes());
        let opt = coff + 20;
        pe[opt..opt + 2].copy_from_slice(&PE64_OPTIONAL_MAGIC.to_le_bytes());
        pe[opt + 56..opt + 60].copy_from_slice(&image_size.to_le_bytes());
        let sec = opt + opt_size;
        pe[sec..sec + 8].copy_from_slice(b".text\0\0\0");
        let vsize = text.len() as u32;
        pe[sec + 8..sec + 12].copy_from_slice(&vsize.to_le_bytes());
        pe[sec + 12..sec + 16].copy_from_slice(&0x1000u32.to_le_bytes());
        pe[sec + 16..sec + 20].copy_from_slice(&vsize.to_le_bytes());
        pe[sec + 20..sec + 24].copy_from_slice(&(text_raw_off as u32).to_le_bytes());
        pe[text_raw_off..].copy_from_slice(text);
        pe
    }

    fn build_valid_text(target_global_rva: u32) -> Vec<u8> {
        let mut text = vec![0x90u8; 0x300];
        // Place RULE_MANAGER_LOOP at text + 0x20 (RVA 0x1020) -> next insn at RVA 0x1027
        let off1 = 0x20;
        text[off1..off1 + RULE_MANAGER_LOOP.bytes.len()].copy_from_slice(RULE_MANAGER_LOOP.bytes);
        let disp1 = (target_global_rva as i32) - (0x1000 + off1 as i32 + 7);
        text[off1 + 3..off1 + 7].copy_from_slice(&disp1.to_le_bytes());

        // Place RULE_SECONDARY_LOOP at text + 0x90 (RVA 0x1090) -> next insn at RVA 0x1097
        let off2 = 0x90;
        text[off2..off2 + RULE_SECONDARY_LOOP.bytes.len()].copy_from_slice(RULE_SECONDARY_LOOP.bytes);
        let disp2 = (target_global_rva as i32) - (0x1000 + off2 as i32 + 7);
        text[off2 + 3..off2 + 7].copy_from_slice(&disp2.to_le_bytes());

        // Place RULE_PLAYER_POS at text + 0x120
        let off3 = 0x120;
        text[off3..off3 + RULE_PLAYER_POS.bytes.len()].copy_from_slice(RULE_PLAYER_POS.bytes);

        // Place RULE_PLAYER_UNIT_GUARD at text + 0x1A0
        let off4 = 0x1A0;
        text[off4..off4 + RULE_PLAYER_UNIT_GUARD.bytes.len()].copy_from_slice(RULE_PLAYER_UNIT_GUARD.bytes);
        text
    }

    #[test]
    fn healthcheck_passes_and_decodes_offsets_when_all_rules_match_uniquely() {
        let target_rva = 0x0371_5040;
        let text = build_valid_text(target_rva);
        let pe = synthetic_pe(0x6AF6_FD2F, 0x039F_8000, &text);
        let report = check_pe_bytes(&pe).unwrap();
        assert!(report.compatible);
        assert!(report.unmatched.is_empty());
        assert_eq!(report.fingerprint.tag(), "6AF6FD2F:039F8000");

        let (_, offsets) = resolve_in_text(0x1000, &text);
        let offsets = offsets.expect("expected offsets");
        assert_eq!(offsets.manager_global_rva, target_rva);
        assert_eq!(offsets.active_count_off, 0x2E8);
        assert_eq!(offsets.players_array_off, 0x2D8);
        assert_eq!(offsets.player_pos_x_off, 0xB0);
        assert_eq!(offsets.player_pos_z_off, 0xB4);
        assert_eq!(offsets.player_unit_off, 0x08);
    }

    #[test]
    fn healthcheck_fails_safely_when_rule_missing_duplicate_or_disagreeing() {
        let mut text = build_valid_text(0x0371_5040);
        // Break RULE_PLAYER_POS.
        text[0x120] = 0xCC;
        let report = check_pe_bytes(&synthetic_pe(1, 2, &text)).unwrap();
        assert!(!report.compatible);
        assert_eq!(report.unmatched, vec!["convoy_player_pos"]);

        // Duplicate RULE_PLAYER_UNIT_GUARD.
        let mut dup = build_valid_text(0x0371_5040);
        dup[0x220..0x220 + RULE_PLAYER_UNIT_GUARD.bytes.len()].copy_from_slice(RULE_PLAYER_UNIT_GUARD.bytes);
        let report_dup = check_pe_bytes(&synthetic_pe(1, 2, &dup)).unwrap();
        assert!(!report_dup.compatible);
        assert_eq!(report_dup.unmatched, vec!["convoy_player_unit_guard"]);

        // Disagreement between primary and secondary manager global RVAs.
        let mut mismatch = build_valid_text(0x0371_5040);
        let alt_disp = (0x0371_9999i32) - (0x1000 + 0x90 + 7);
        mismatch[0x93..0x97].copy_from_slice(&alt_disp.to_le_bytes());
        let report_mm = check_pe_bytes(&synthetic_pe(1, 2, &mismatch)).unwrap();
        assert!(!report_mm.compatible);
        assert!(report_mm.error.is_some());
    }
}
