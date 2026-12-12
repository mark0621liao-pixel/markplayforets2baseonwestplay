//! Twitch: native CarPlay-style Twitch engine backed by an offscreen desktop WebView2 (`webview2-twitch`).
//!
//! Like YouTube (`youtube.rs`), the player never sees Twitch's webpage chrome or mobile Google Play banners:
//! `twitch.js` hides the webpage UI, isolates the live `<video>` element to fill the player rectangle placed
//! under the cabin page, routes audio through the truck's speakers (`cab_sound.js`), and queries Twitch's
//! GraphQL API for Following live channels, Top live streams, and channel search.
//!
//! Signing in uses a desktop WebView2 window (`signin::TWITCH`) on the exact same `webview2-twitch` profile,
//! so signing in from either the companion window's Accounts page or the in-cab Twitch app shares cookies.

use std::cell::RefCell;
use std::path::Path;
use std::time::{Duration, Instant};

use crate::signin::{self, Confirming, Progress, SignInWindow};
use crate::speakers::{self, Equalizer, Head, Speaker};
use crate::webview::{self, OffscreenWebView, PageSize, Stage};

/// Idle landing page with no autoplaying front-page carousel.
const IDLE_URL: &str = "https://www.twitch.tv/directory";

/// What the cabin page asks of Twitch (`twitch` in ui/src/shared/host.ts).
#[derive(Debug, PartialEq, serde::Deserialize, serde::Serialize)]
#[serde(tag = "action", rename_all = "camelCase")]
pub enum Command {
    /// Start watching a live channel by its login name (`shroud`, `faker`, ...).
    Load { channel: String },
    /// Stop watching and return the background page to idle (saves bandwidth & CPU).
    Stop,
    Play,
    Pause,
    Reload,
    Volume { percent: u8 },
    /// Quality preference (`auto`, `chunked` for Source, `720p60`, `480p30`).
    Quality { quality: String },
    /// Show the video at this rectangle of the frame (pixels), under the cabin page.
    Show { x: f32, y: f32, width: u32, height: u32 },
    /// Hide the video visual (audio continues until paused/stopped).
    Hide,
    /// Close the Twitch WebView entirely.
    Close,
    /// Fetch Following or Top Live streams (optional Twitch `Language` enum filter, e.g. `ZH`, `ALL`, `EN`, `JA`, `KO`).
    Feed {
        id: u32,
        which: Feed,
        #[serde(default, skip_serializing_if = "Option::is_none")]
        language: Option<String>,
    },
    /// Search channels/streams.
    Search { id: u32, query: String },
    /// Open Twitch's sign-in window on the desktop (or bring it forward).
    SignIn,
    /// Sign out of Twitch (clears `webview2-twitch` cookies and reloads).
    SignOut,
    /// Ensure Twitch is running so account status is reported (used by the companion's Accounts page).
    Start,
    /// Truck speaker layout for spatial audio (`cab_sound.js`).
    Speakers { speakers: Option<Vec<Speaker>> },
    /// Driver head pose (`cab_sound.js`).
    Head {
        #[serde(flatten)]
        head: Head,
    },
    /// Camera outside cab (`cab_sound.js`).
    Outside {
        on: bool,
        #[serde(default)]
        distance: f32,
    },
    /// Equalizer curve (`cab_sound.js`).
    Equalizer {
        #[serde(flatten)]
        equalizer: Equalizer,
    },
    /// Audio spectrum readout (`cab_sound.js`).
    Spectrum { on: bool },
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, serde::Deserialize, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub enum Feed {
    Following,
    Live,
}

const QUALITIES: &[&str] = &["auto", "chunked", "1080p60", "720p60", "480p30", "360p30"];
/// Official Twitch GraphQL `Language` enum values (plus `ALL` for unfiltered global streams).
const LANGUAGES: &[&str] = &[
    "ALL", "AR", "BG", "CS", "DA", "DE", "EL", "EN", "ES", "FI", "FR", "HI", "HU", "ID", "IT", "JA", "KO", "NL", "NO",
    "PL", "PT", "RO", "RU", "SK", "SV", "TH", "TL", "TR", "UK", "VI", "ZH",
];

impl Command {
    fn is_sound(&self) -> bool {
        match self {
            Command::Load { channel } => is_channel_login(channel),
            Command::Feed { language, .. } => language.as_deref().is_none_or(|l| LANGUAGES.contains(&l)),
            Command::Search { query, .. } => query.chars().count() <= 120,
            Command::Quality { quality } => QUALITIES.contains(&quality.as_str()),
            Command::Volume { percent } => *percent <= 100,
            Command::Speakers { speakers } => speakers.as_deref().is_none_or(speakers::are_sound),
            Command::Head { head } => head.is_sound(),
            Command::Outside { distance, .. } => distance.is_finite() && (0.0..10_000.0).contains(distance),
            Command::Equalizer { equalizer } => equalizer.clamped() == *equalizer,
            _ => true,
        }
    }
}

/// Playback state reported by `twitch.js`.
#[derive(Clone, Debug, PartialEq, serde::Deserialize, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct State {
    pub channel: Option<String>,
    pub playing: bool,
    pub buffering: bool,
    pub volume: f64,
    pub muted: bool,
}

/// Account sign-in state reported by `twitch.js`.
#[derive(Clone, Debug, PartialEq, serde::Deserialize, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Account {
    pub signed_in: bool,
    #[serde(default)]
    pub name: Option<String>,
    #[serde(default)]
    pub avatar: Option<String>,
}

/// One live stream or channel item returned to the cabin Twitch app.
#[derive(Clone, Debug, PartialEq, serde::Deserialize, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Stream {
    pub login: String,
    pub name: String,
    #[serde(default)]
    pub title: String,
    #[serde(default)]
    pub game: String,
    #[serde(default)]
    pub viewers: u32,
    #[serde(default)]
    pub thumbnail: Option<String>,
    #[serde(default)]
    pub avatar: Option<String>,
    #[serde(default)]
    pub live: bool,
}

/// Answer to a `Feed` or `Search` query.
#[derive(Clone, Debug, PartialEq, serde::Deserialize, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Answer {
    pub id: u32,
    #[serde(default)]
    pub streams: Vec<Stream>,
    #[serde(default, skip_serializing_if = "std::ops::Not::not")]
    pub failed: bool,
}

impl Answer {
    fn sound(mut self) -> Self {
        self.streams.retain(|s| is_channel_login(&s.login));
        self.streams.truncate(40);
        for stream in &mut self.streams {
            cut(&mut stream.name, 80);
            cut(&mut stream.title, 200);
            cut(&mut stream.game, 100);
            for img in [&mut stream.thumbnail, &mut stream.avatar] {
                if img.as_deref().is_some_and(|url| !is_twitch_image(url)) {
                    *img = None;
                }
            }
        }
        self
    }
}

/// What `twitch.rs` reports to the host loop.
#[derive(Debug, PartialEq)]
pub enum Report {
    State(State),
    Account(Account),
    SignInWindow(bool),
    Confirming(bool),
    Answer(Answer),
    Spectrum(Vec<u8>),
}

/// Queues commands before `twitch.js` posts `{"ready":true}` and replays cab audio / volume settings after navigation.
#[derive(Default)]
struct Outbox {
    ready: bool,
    pending: Vec<String>,
    volume: Option<String>,
    speakers: Option<String>,
    head: Option<String>,
    outside: Option<String>,
    equalizer: Option<String>,
    spectrum: Option<String>,
}

impl Outbox {
    fn send(&mut self, command: &Command) -> Option<String> {
        let json = serde_json::to_string(command).ok()?;
        match command {
            Command::Volume { .. } => {
                self.volume = Some(json.clone());
                return self.ready.then_some(json);
            }
            Command::Speakers { .. } => {
                self.speakers = Some(json.clone());
                return self.ready.then_some(json);
            }
            Command::Head { .. } => {
                self.head = Some(json.clone());
                return self.ready.then_some(json);
            }
            Command::Outside { .. } => {
                self.outside = Some(json.clone());
                return self.ready.then_some(json);
            }
            Command::Equalizer { .. } => {
                self.equalizer = Some(json.clone());
                return self.ready.then_some(json);
            }
            Command::Spectrum { .. } => {
                self.spectrum = Some(json.clone());
                return self.ready.then_some(json);
            }
            Command::Load { .. } | Command::Stop => {
                // Navigation resets the page until it posts `{"ready":true}` again.
                if self.ready {
                    self.ready = false;
                    return Some(json);
                }
                self.pending.retain(|m| !m.contains(r#""action":"load""#) && !m.contains(r#""action":"stop""#));
                self.pending.push(json);
                return None;
            }
            _ => {}
        }
        if self.ready {
            Some(json)
        } else {
            self.pending.push(json);
            None
        }
    }

    fn ready(&mut self) -> Vec<String> {
        self.ready = true;
        let mut out = Vec::new();
        // Head before speakers: cab_sound.js computes seat gain from head as speakers are placed.
        for remembered in [&self.volume, &self.head, &self.speakers, &self.outside, &self.equalizer, &self.spectrum] {
            if let Some(msg) = remembered {
                out.push(msg.clone());
            }
        }
        for queued in self.pending.drain(..) {
            if queued.contains(r#""action":"load""#) || queued.contains(r#""action":"stop""#) {
                self.ready = false;
            }
            out.push(queued);
        }
        out
    }
}

type Told = (Option<Option<Vec<Speaker>>>, Option<Head>, Option<(bool, f32)>, Option<Equalizer>, Option<bool>);

pub struct Twitch {
    view: OffscreenWebView,
    frame: PageSize,
    outbox: RefCell<Outbox>,
    sign_in: RefCell<Option<(SignInWindow, Instant)>>,
    confirming: Confirming,
    pending: RefCell<Vec<Report>>,
    cab: RefCell<Told>,
}

impl Twitch {
    /// Opens Twitch in a hidden desktop WebView2 on its own profile (`webview2-twitch`), under the cabin page.
    pub fn start(stage: &Stage, width: u32, height: u32, user_data: &Path) -> Result<Self, webview::Error> {
        let view = OffscreenWebView::new(stage, width, height, user_data)?;
        view.log_as("twitch")?;
        view.show(false)?;
        stage.add(&view, false)?;
        view.add_startup_script(concat!(include_str!("cab_sound.js"), "\n", include_str!("twitch.js")))?;
        view.navigate(IDLE_URL)?;
        Ok(Self {
            view,
            frame: stage.page_size(),
            outbox: RefCell::new(Outbox::default()),
            sign_in: RefCell::new(None),
            confirming: Confirming::default(),
            pending: RefCell::new(Vec::new()),
            cab: RefCell::new((None, None, None, None, None)),
        })
    }

    pub fn command(&self, command: &Command) -> windows::core::Result<()> {
        match command {
            Command::Show { x, y, width, height } => {
                let page = self.frame.get();
                let (x, y, width, height) = within(page, *x, *y, *width, *height);
                self.view.place(x, y, width, height)?;
                self.view.show(true)
            }
            Command::Hide => self.view.show(false),
            Command::Close | Command::Start => Ok(()),
            Command::Reload => {
                self.outbox.borrow_mut().ready = false;
                self.view.reload()
            }
            Command::SignIn => {
                let mut sign_in = self.sign_in.borrow_mut();
                if let Some((window, _)) = sign_in.as_ref() {
                    window.bring_forward();
                } else {
                    match SignInWindow::open(self.view.environment(), &signin::TWITCH) {
                        Ok(window) => {
                            *sign_in = Some((window, Instant::now()));
                            self.pending.borrow_mut().push(Report::SignInWindow(true));
                        }
                        Err(e) => crate::startup::mark(&format!("host: the Twitch sign-in window couldn't open: {e}")),
                    }
                }
                Ok(())
            }
            Command::SignOut => {
                self.sign_in.borrow_mut().take();
                self.view.delete_cookies()?;
                self.reload()
            }
            command if !command.is_sound() => Ok(()),
            _ => self.pass(command),
        }
    }

    pub fn cab(
        &self,
        speakers: Option<&[Speaker]>,
        head: Head,
        outside: bool,
        distance: f32,
        equalizer: Equalizer,
        spectrum: bool,
    ) -> windows::core::Result<()> {
        let mut cab = self.cab.borrow_mut();
        if cab.1 != Some(head) && head.is_sound() {
            cab.1 = Some(head);
            self.pass(&Command::Head { head })?;
        }
        if cab.0.as_ref().map(Option::as_deref) != Some(speakers) {
            let speakers = speakers.map(<[_]>::to_vec);
            cab.0 = Some(speakers.clone());
            self.pass(&Command::Speakers { speakers })?;
        }
        let camera = (outside, if outside { (distance * 4.0).round() / 4.0 } else { 0.0 });
        if cab.2 != Some(camera) {
            cab.2 = Some(camera);
            self.pass(&Command::Outside { on: camera.0, distance: camera.1 })?;
        }
        if cab.3 != Some(equalizer) {
            cab.3 = Some(equalizer);
            self.pass(&Command::Equalizer { equalizer })?;
        }
        if cab.4 != Some(spectrum) {
            cab.4 = Some(spectrum);
            self.pass(&Command::Spectrum { on: spectrum })?;
        }
        Ok(())
    }

    fn pass(&self, command: &Command) -> windows::core::Result<()> {
        match self.outbox.borrow_mut().send(command) {
            Some(message) => self.view.post_json(&message),
            None => Ok(()),
        }
    }

    pub fn reload(&self) -> windows::core::Result<()> {
        self.outbox.borrow_mut().ready = false;
        self.view.navigate(IDLE_URL)
    }

    pub fn has_sign_in_window(&self) -> bool {
        self.sign_in.borrow().is_some()
    }

    pub fn take_reports(&self) -> Vec<Report> {
        let mut reports = std::mem::take(&mut *self.pending.borrow_mut());
        let done = {
            let mut slot = self.sign_in.borrow_mut();
            slot.as_mut().and_then(|(window, checked)| match window.progress() {
                Progress::Closed => Some(false),
                Progress::SignedIn if checked.elapsed() >= Duration::from_millis(400) => {
                    *checked = Instant::now();
                    window.has_cookie("https://www.twitch.tv/", "auth-token").then_some(true)
                }
                Progress::Signing | Progress::SignedIn => None,
            })
        };
        if let Some(confirmed) = done {
            self.sign_in.borrow_mut().take();
            reports.push(Report::SignInWindow(false));
            let _ = self.reload();
            if confirmed {
                self.confirming.start();
                reports.push(Report::Confirming(true));
            }
        }
        for message in self.view.take_page_messages() {
            if message == r#"{"ready":true}"# {
                for owed in self.outbox.borrow_mut().ready() {
                    let _ = self.view.post_json(&owed);
                }
            } else if let Some(bars) = speakers::read_spectrum(&message) {
                reports.push(Report::Spectrum(bars));
            } else if let Some(report) = read_report(&message) {
                reports.push(report);
            }
        }
        let signed_in = reports.iter().rev().find_map(|report| match report {
            Report::Account(account) => Some(account.signed_in),
            _ => None,
        });
        if self.confirming.ended(signed_in) {
            reports.push(Report::Confirming(false));
        }
        reports
    }

    pub fn failed(&self) -> bool {
        self.view.take_failure().is_some()
    }

    pub fn close(self, stage: &Stage) {
        self.sign_in.borrow_mut().take();
        let _ = stage.remove(&self.view);
    }
}

/// `{"type":"twitch","state":...}` for the cabin page.
pub fn state_message(state: Option<&State>) -> String {
    serde_json::json!({ "type": "twitch", "state": state }).to_string()
}

/// `{"type":"twitchAccount","signedIn":...,"name":...,"avatar":...}` for the cabin page.
pub fn account_message(account: &Account) -> String {
    serde_json::json!({
        "type": "twitchAccount",
        "signedIn": account.signed_in,
        "name": account.name,
        "avatar": account.avatar,
    })
    .to_string()
}

/// `{"type":"twitchSignIn","open":...}` for the cabin page.
pub fn sign_in_message(open: bool) -> String {
    serde_json::json!({ "type": "twitchSignIn", "open": open }).to_string()
}

/// `{"type":"twitchAnswer","id":...,"streams":[...]}` for the cabin page.
pub fn answer_message(answer: &Answer) -> String {
    let mut value = serde_json::to_value(answer).unwrap_or_default();
    value["type"] = "twitchAnswer".into();
    value.to_string()
}

fn read_report(message: &str) -> Option<Report> {
    let value: serde_json::Value = serde_json::from_str(message).ok()?;
    if let Some(state) = value.get("state") {
        let mut parsed: State = serde_json::from_value(state.clone()).ok()?;
        if parsed.channel.as_deref().is_some_and(|ch| !is_channel_login(ch)) {
            parsed.channel = None;
        }
        parsed.volume = if parsed.volume.is_finite() { parsed.volume.clamp(0.0, 1.0) } else { 1.0 };
        return Some(Report::State(parsed));
    }
    if let Some(account) = value.get("account") {
        let mut parsed: Account = serde_json::from_value(account.clone()).ok()?;
        if let Some(name) = &mut parsed.name {
            cut(name, 80);
        }
        if parsed.avatar.as_deref().is_some_and(|url| !is_twitch_image(url)) {
            parsed.avatar = None;
        }
        return Some(Report::Account(parsed));
    }
    if let Some(answer) = value.get("answer") {
        let parsed: Answer = serde_json::from_value(answer.clone()).ok()?;
        return Some(Report::Answer(parsed.sound()));
    }
    None
}

fn is_channel_login(text: &str) -> bool {
    (2..=32).contains(&text.len()) && text.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'_')
}

fn is_twitch_image(url: &str) -> bool {
    let Some(rest) = url.strip_prefix("https://") else { return false };
    let host = rest.split('/').next().unwrap_or("");
    host == "static-cdn.jtvnw.net" || host.ends_with(".jtvnw.net")
}

fn cut(text: &mut String, max_chars: usize) {
    if let Some((idx, _)) = text.char_indices().nth(max_chars) {
        text.truncate(idx);
    }
}

fn within(page: (u32, u32), x: f32, y: f32, width: u32, height: u32) -> (f32, f32, u32, u32) {
    let (pw, ph) = (page.0.max(1), page.1.max(1));
    let x = x.clamp(0.0, (pw - 1) as f32);
    let y = y.clamp(0.0, (ph - 1) as f32);
    let max_w = (pw - x as u32).max(1);
    let max_h = (ph - y as u32).max(1);
    (x, y, width.clamp(1, max_w), height.clamp(1, max_h))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn accepts_only_sound_twitch_commands() {
        assert!(Command::Load { channel: "shroud".into() }.is_sound());
        assert!(Command::Load { channel: "riot_games_2".into() }.is_sound());
        assert!(!Command::Load { channel: "../evil".into() }.is_sound());
        assert!(!Command::Load { channel: "a".into() }.is_sound());
        assert!(Command::Quality { quality: "chunked".into() }.is_sound());
        assert!(!Command::Quality { quality: "4k".into() }.is_sound());
        assert!(Command::Volume { percent: 80 }.is_sound());
        assert!(!Command::Volume { percent: 150 }.is_sound());
        assert!(Command::Feed { id: 1, which: Feed::Live, language: Some("ZH".into()) }.is_sound());
        assert!(Command::Feed { id: 2, which: Feed::Live, language: Some("DE".into()) }.is_sound());
        assert!(Command::Feed { id: 3, which: Feed::Live, language: Some("TR".into()) }.is_sound());
        assert!(Command::Feed { id: 4, which: Feed::Live, language: Some("ALL".into()) }.is_sound());
        assert!(!Command::Feed { id: 5, which: Feed::Live, language: Some("XX".into()) }.is_sound());
    }

    #[test]
    fn filters_answer_streams_and_image_hosts() {
        let answer = Answer {
            id: 7,
            streams: vec![
                Stream {
                    login: "good_channel".into(),
                    name: "Good".into(),
                    title: "Driving ETS2".into(),
                    game: "Euro Truck Simulator 2".into(),
                    viewers: 1234,
                    thumbnail: Some("https://static-cdn.jtvnw.net/previews-ttv/live_user_good-640x360.jpg".into()),
                    avatar: Some("https://evil.example/a.png".into()),
                    live: true,
                },
                Stream {
                    login: "bad/path".into(),
                    name: "Bad".into(),
                    title: String::new(),
                    game: String::new(),
                    viewers: 0,
                    thumbnail: None,
                    avatar: None,
                    live: false,
                },
            ],
            failed: false,
        }
        .sound();
        assert_eq!(answer.streams.len(), 1);
        assert!(answer.streams[0].thumbnail.is_some());
        assert!(answer.streams[0].avatar.is_none());
    }
}
