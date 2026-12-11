// A door into the terminal for trying the app, in a development build only (lib.rs, `debug_assertions`): a
// developer's own Claude Code, on the same Mac -- an orchestrator session outside the app -- types into the app's
// terminal as a person would and reads back what it shows, so the app can be rebuilt, reopened and tried without the
// session doing it living inside it. Never in a release build. The same door as Thrifty Builder's and Researcher's;
// the orchestrator's door script talks to it with `--app com.thriftyui.terminal-and-files`.
//
// A TCP server on this Mac only (127.0.0.1, a port the system gives), one JSON request a line, one JSON answer a line,
// each request carrying the key written beside the port in the app's data folder (test-door.json, its owner's only),
// as Veloci-dapter's Live script takes its requests. Requests:
//
//   {"key", "op": "status"}                 whether an app is open and its terminal running
//   {"key", "op": "type", "text"}           the text typed, then Enter a moment later as a key of its own
//   {"key", "op": "keys", "data"}           keys as they are: "\u001b" for Escape, "\r" for Enter
//   {"key", "op": "screen"}                 the terminal's screen, its lines, read from the window's terminal
//
// The screen is the window's: the terminal draws in the page (ghostty-web), so the door asks the page for its
// lines (the event `test-door-screen`) and waits for its answer (the command `test_door_screen`).

use std::collections::HashMap;
use std::io::{BufRead, BufReader, Read, Write};
use std::net::{TcpListener, TcpStream};
use std::path::Path;
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::mpsc::{channel, Sender};
use std::sync::Mutex;
use std::time::Duration;

use tauri::{AppHandle, Emitter, Manager, State};

/// How long Enter waits after the text, so it arrives as a key of its own; how long the page has to send its screen.
const SUBMIT_PAUSE: Duration = Duration::from_millis(100);
const SCREEN_WAIT: Duration = Duration::from_secs(3);
/// The longest request line taken.
const MOST: u64 = 64 * 1024;

/// The screens asked of the page, waiting for its answer, by request.
#[derive(Default)]
pub struct Door {
    waiting: Mutex<HashMap<u64, Sender<Vec<String>>>>,
    next: AtomicU64,
}

/// A key of 32 random bytes, as hex.
fn new_key() -> std::io::Result<String> {
    let mut bytes = [0u8; 32];
    std::fs::File::open("/dev/urandom")?.read_exact(&mut bytes)?;
    Ok(bytes.iter().map(|b| format!("{b:02x}")).collect())
}

/// The same text, compared in time that does not depend on where they differ.
fn same(a: &str, b: &str) -> bool {
    a.len() == b.len() && a.bytes().zip(b.bytes()).fold(0u8, |acc, (x, y)| acc | (x ^ y)) == 0
}

/// Opens the door and writes where it is, with its key, into `data`/test-door.json.
pub fn open(app: AppHandle, data: &Path) -> std::io::Result<()> {
    let listener = TcpListener::bind("127.0.0.1:0")?;
    let port = listener.local_addr()?.port();
    let key = new_key()?;
    std::fs::create_dir_all(data)?;
    let file = data.join("test-door.json");
    std::fs::write(&file, serde_json::json!({ "port": port, "key": key }).to_string())?;
    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        std::fs::set_permissions(&file, std::fs::Permissions::from_mode(0o600))?;
    }
    std::thread::spawn(move || {
        for stream in listener.incoming().flatten() {
            let (app, key) = (app.clone(), key.clone());
            std::thread::spawn(move || serve(&app, &key, stream));
        }
    });
    Ok(())
}

fn serve(app: &AppHandle, key: &str, stream: TcpStream) {
    let Ok(mut out) = stream.try_clone() else { return };
    let mut reader = BufReader::new(stream.take(MOST));
    let mut line = String::new();
    while reader.read_line(&mut line).map(|n| n > 0).unwrap_or(false) {
        let answer = answer(app, key, line.trim());
        if writeln!(out, "{answer}").is_err() {
            return;
        }
        line.clear();
    }
}

fn answer(app: &AppHandle, key: &str, line: &str) -> serde_json::Value {
    let fail = |e: &str| serde_json::json!({ "ok": false, "error": e });
    let Ok(request) = serde_json::from_str::<serde_json::Value>(line) else { return fail("Not JSON.") };
    if !same(request["key"].as_str().unwrap_or(""), key) {
        return fail("Wrong key.");
    }
    let state = app.state::<crate::AppState>();
    let write = |data: &str| -> Result<(), String> {
        match state.term.lock().unwrap().as_mut() {
            Some(t) => t.write(data),
            None => Err("No terminal is running: open a project first.".into()),
        }
    };
    match request["op"].as_str().unwrap_or("") {
        "status" => serde_json::json!({
            "ok": true,
            "project": state.folder.lock().unwrap().as_ref().map(|p| p.display().to_string()),
            "terminal": state.term.lock().unwrap().is_some(),
        }),
        "type" => {
            let text = request["text"].as_str().unwrap_or("");
            match write(text).and_then(|_| {
                std::thread::sleep(SUBMIT_PAUSE);
                write("\r")
            }) {
                Ok(()) => serde_json::json!({ "ok": true }),
                Err(e) => fail(&e),
            }
        }
        "keys" => match write(request["data"].as_str().unwrap_or("")) {
            Ok(()) => serde_json::json!({ "ok": true }),
            Err(e) => fail(&e),
        },
        "screen" => {
            let door = app.state::<Door>();
            let id = door.next.fetch_add(1, Ordering::Relaxed);
            let (tx, rx) = channel();
            door.waiting.lock().unwrap().insert(id, tx);
            let _ = app.emit("test-door-screen", id);
            let lines = rx.recv_timeout(SCREEN_WAIT);
            door.waiting.lock().unwrap().remove(&id);
            match lines {
                Ok(lines) => serde_json::json!({ "ok": true, "lines": lines }),
                Err(_) => fail("The window did not answer: is a project open, its terminal shown?"),
            }
        }
        _ => fail("Unknown op: status, type, keys or screen."),
    }
}

/// The page's answer: the terminal's screen for request `id`.
#[tauri::command]
pub fn test_door_screen(door: State<Door>, id: u64, lines: Vec<String>) {
    if let Some(tx) = door.waiting.lock().unwrap().remove(&id) {
        let _ = tx.send(lines);
    }
}

#[cfg(test)]
mod tests {
    #[test]
    fn keys_are_random_and_compared_whole() {
        let (a, b) = (super::new_key().unwrap(), super::new_key().unwrap());
        assert_eq!(a.len(), 64);
        assert_ne!(a, b);
        assert!(super::same(&a, &a));
        assert!(!super::same(&a, &b));
        assert!(!super::same(&a, &a[..63]));
    }
}
