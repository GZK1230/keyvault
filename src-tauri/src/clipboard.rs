use regex::Regex;
use std::sync::mpsc::{self, Sender};
use std::time::Duration;
use tauri::Emitter;

/// Detect an API key pattern in the given text.
///
/// Matches common API key formats:
/// - `sk-[a-zA-Z0-9_-]{16,}` (OpenAI, Anthropic, DeepSeek, 通义千问, Kimi, 硅基流动, etc.)
/// - `xai-[a-zA-Z0-9_-]{16,}` (xAI)
/// - `AIza[a-zA-Z0-9_-]{35,}` (Google AI / Gemini)
///
/// Returns the matched substring if found, otherwise `None`.
pub fn detect_key(text: &str) -> Option<String> {
    let re = match Regex::new(r"(?:sk-[a-zA-Z0-9_-]{16,}|xai-[a-zA-Z0-9_-]{16,}|AIza[a-zA-Z0-9_-]{35,})") {
        Ok(re) => re,
        Err(_) => return None,
    };
    re.find(text).map(|m| m.as_str().to_string())
}

/// Read the system clipboard once and return a detected API key, if any.
///
/// Returns `Ok(Some(key))` if an API key pattern is found,
/// `Ok(None)` if the clipboard is empty or contains no matching pattern,
/// `Err(...)` if the clipboard cannot be accessed.
pub fn check_clipboard_once() -> Result<Option<String>, String> {
    let mut clipboard = arboard::Clipboard::new().map_err(|e| e.to_string())?;
    let text = clipboard.get_text().map_err(|e| e.to_string())?;
    Ok(detect_key(&text))
}

/// Start a background thread that monitors the system clipboard for API keys.
///
/// The thread checks the clipboard every 500 ms. When it detects text matching
/// an API key pattern it emits a Tauri `clipboard-key` event
/// with the matched string as payload.
///
/// # Arguments
///
/// * `app` - The Tauri [`AppHandle`] used to emit events to the frontend.
///
/// # Returns
///
/// A [`Sender<()>`] that acts as a stop-signal channel. Sending any value
/// (or dropping the sender) will cause the monitor thread to exit on its
/// next iteration.
pub fn start_monitor(app: tauri::AppHandle) -> Sender<()> {
    let (tx, rx) = mpsc::channel::<()>();

    std::thread::spawn(move || {
        // Try to acquire clipboard access.
        let mut clipboard = match arboard::Clipboard::new() {
            Ok(c) => c,
            Err(_) => return,
        };

        let mut last_detected: Option<String> = None;

        loop {
            // Check for stop signal (non-blocking).
            match rx.try_recv() {
                Ok(_) | Err(mpsc::TryRecvError::Disconnected) => break,
                Err(mpsc::TryRecvError::Empty) => {}
            }

            std::thread::sleep(Duration::from_millis(500));

            // Re-check after sleep so we exit promptly when signaled.
            match rx.try_recv() {
                Ok(_) | Err(mpsc::TryRecvError::Disconnected) => break,
                Err(mpsc::TryRecvError::Empty) => {}
            }

            // Read clipboard text.
            if let Ok(text) = clipboard.get_text() {
                if let Some(detected) = detect_key(&text) {
                    // Only emit when we see a *new* key to avoid spamming events.
                    if last_detected.as_ref() != Some(&detected) {
                        last_detected = Some(detected.clone());
                        let _ = app.emit("clipboard-key", &detected);
                    }
                }
            }
        }
    });

    tx
}
