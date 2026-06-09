use crate::clipboard as clipboard_monitor;
use crate::crypto;
use crate::storage::{self, ApiKeyEntry, AppSettings, VaultData, VaultMeta};
use std::collections::HashMap;
use std::sync::mpsc::Sender;
use std::sync::Mutex;
use tauri::{Manager, State};

// ──────────────────────────── Shared Application State ────────────────────────────

/// Mutable state shared across all Tauri command handlers.
///
/// Wrapped in `Mutex` and managed via `tauri::State`.
pub struct AppState {
    /// Whether the vault is currently unlocked (decrypted data in memory).
    pub is_unlocked: bool,
    /// The AES-256 encryption key derived from the user's password.
    /// `None` when the vault is locked.
    pub encryption_key: Option<Vec<u8>>,
    /// Whether the clipboard monitor background thread is running.
    pub clipboard_running: bool,
    /// Sender used to signal the clipboard monitor thread to stop.
    /// `None` when the monitor is not running.
    pub clipboard_stop_tx: Option<Sender<()>>,
}

impl AppState {
    pub fn new() -> Self {
        Self {
            is_unlocked: false,
            encryption_key: None,
            clipboard_running: false,
            clipboard_stop_tx: None,
        }
    }
}

// ──────────────────────────── Vault Commands ────────────────────────────

/// Create a new vault with the given password.
///
/// Hashes the password, derives an encryption key, creates an empty vault,
/// encrypts it, and saves everything to disk.
#[tauri::command]
pub async fn create_vault(
    password: String,
    state: State<'_, Mutex<AppState>>,
) -> Result<(), String> {
    // Hash the password for future verification.
    let password_hash = crypto::hash_password(&password);

    // Derive an encryption key from the password.
    // The password hash string serves as deterministic salt material so
    // that the same password always produces the same encryption key.
    let salt = password_hash.as_bytes();
    let encryption_key = crypto::derive_key(&password, salt);

    // Create an empty vault and encrypt it.
    let vault = VaultData { keys: vec![] };
    let vault_json = serde_json::to_string(&vault).map_err(|e| e.to_string())?;
    let encrypted = crypto::encrypt(vault_json.as_bytes(), &encryption_key)?;
    storage::save_vault(&encrypted)?;

    // Save metadata.
    let meta = VaultMeta {
        vault_exists: true,
        password_hash,
    };
    storage::save_meta(&meta)?;

    // Update in-memory state in a scoped block so the MutexGuard is
    // dropped before the implicit Future poll (std::sync::MutexGuard
    // is !Send and must not be held across .await points).
    {
        let mut s = state.lock().map_err(|e| e.to_string())?;
        s.is_unlocked = true;
        s.encryption_key = Some(encryption_key);
    }

    Ok(())
}

/// Unlock an existing vault with the given password.
///
/// Verifies the password against the stored hash, derives the encryption key,
/// decrypts the vault, and returns all API key entries.
#[tauri::command]
pub async fn unlock_vault(
    password: String,
    state: State<'_, Mutex<AppState>>,
) -> Result<Vec<ApiKeyEntry>, String> {
    let meta = storage::load_meta()?;

    // Verify password.
    if !crypto::verify_password(&password, &meta.password_hash)? {
        return Err("Invalid password".to_string());
    }

    // Derive encryption key (must use the same salt as create_vault).
    let salt = meta.password_hash.as_bytes();
    let encryption_key = crypto::derive_key(&password, salt);

    // Decrypt vault.
    let encrypted = storage::load_vault()?;
    let decrypted = crypto::decrypt(&encrypted, &encryption_key)?;
    let vault: VaultData = serde_json::from_slice(&decrypted).map_err(|e| e.to_string())?;

    // Update in-memory state (guard dropped before .await).
    {
        let mut s = state.lock().map_err(|e| e.to_string())?;
        s.is_unlocked = true;
        s.encryption_key = Some(encryption_key);
    }

    Ok(vault.keys)
}

/// Lock the vault, clearing all decrypted data from memory.
///
/// Also stops the clipboard monitor if it is running.
#[tauri::command]
pub async fn lock_vault(
    state: State<'_, Mutex<AppState>>,
) -> Result<(), String> {
    // Extract the stop sender inside a scoped block so the MutexGuard
    // is dropped before we call .send() (which may interact with async
    // code on the receiver side).
    let stop_tx = {
        let mut s = state.lock().map_err(|e| e.to_string())?;

        let stop_tx = if s.clipboard_running {
            s.clipboard_running = false;
            s.clipboard_stop_tx.take()
        } else {
            None
        };

        // Clear sensitive data.
        s.is_unlocked = false;
        s.encryption_key = None;

        stop_tx
    };

    // Stop clipboard monitor outside the lock.
    if let Some(tx) = stop_tx {
        let _ = tx.send(());
    }

    Ok(())
}

/// Check whether a vault has been created on disk.
#[tauri::command]
pub async fn check_vault_exists() -> Result<bool, String> {
    Ok(storage::vault_exists())
}

// ──────────────────────────── Key Management Commands ────────────────────────────

/// Save a new API key entry into the vault.
///
/// The vault must be unlocked. The vault is re-encrypted after saving.
#[tauri::command]
pub async fn save_key(
    key_data: ApiKeyEntry,
    state: State<'_, Mutex<AppState>>,
) -> Result<(), String> {
    // Clone the encryption key out of state so the MutexGuard is dropped
    // before any further operations (which may be async).
    let enc_key = {
        let s = state.lock().map_err(|e| e.to_string())?;
        if !s.is_unlocked {
            return Err("Vault is locked".to_string());
        }
        s.encryption_key
            .as_ref()
            .ok_or("No encryption key")?
            .clone()
    };

    // Load, modify, re-encrypt.
    let encrypted = storage::load_vault()?;
    let decrypted = crypto::decrypt(&encrypted, &enc_key)?;
    let mut vault: VaultData = serde_json::from_slice(&decrypted).map_err(|e| e.to_string())?;

    vault.keys.push(key_data);

    let vault_json = serde_json::to_string(&vault).map_err(|e| e.to_string())?;
    let re_encrypted = crypto::encrypt(vault_json.as_bytes(), &enc_key)?;
    storage::save_vault(&re_encrypted)?;

    Ok(())
}

/// Return all API key entries from the vault.
///
/// The vault must be unlocked.
#[tauri::command]
pub async fn get_all_keys(
    state: State<'_, Mutex<AppState>>,
) -> Result<Vec<ApiKeyEntry>, String> {
    let enc_key = {
        let s = state.lock().map_err(|e| e.to_string())?;
        if !s.is_unlocked {
            return Err("Vault is locked".to_string());
        }
        s.encryption_key
            .as_ref()
            .ok_or("No encryption key")?
            .clone()
    };

    let encrypted = storage::load_vault()?;
    let decrypted = crypto::decrypt(&encrypted, &enc_key)?;
    let vault: VaultData = serde_json::from_slice(&decrypted).map_err(|e| e.to_string())?;

    Ok(vault.keys)
}

/// Delete an API key entry by its `id`.
///
/// The vault must be unlocked. The vault is re-encrypted after deletion.
#[tauri::command]
pub async fn delete_key(
    id: String,
    state: State<'_, Mutex<AppState>>,
) -> Result<(), String> {
    let enc_key = {
        let s = state.lock().map_err(|e| e.to_string())?;
        if !s.is_unlocked {
            return Err("Vault is locked".to_string());
        }
        s.encryption_key
            .as_ref()
            .ok_or("No encryption key")?
            .clone()
    };

    let encrypted = storage::load_vault()?;
    let decrypted = crypto::decrypt(&encrypted, &enc_key)?;
    let mut vault: VaultData = serde_json::from_slice(&decrypted).map_err(|e| e.to_string())?;

    vault.keys.retain(|k| k.id != id);

    let vault_json = serde_json::to_string(&vault).map_err(|e| e.to_string())?;
    let re_encrypted = crypto::encrypt(vault_json.as_bytes(), &enc_key)?;
    storage::save_vault(&re_encrypted)?;

    Ok(())
}

/// Update an existing API key entry by its `id`.
///
/// Accepts a `HashMap<String, String>` so that only the specified fields
/// are updated. This allows clearing fields by setting them to empty strings.
#[tauri::command]
pub async fn update_key(
    id: String,
    updates: HashMap<String, String>,
    state: State<'_, Mutex<AppState>>,
) -> Result<(), String> {
    let enc_key = {
        let s = state.lock().map_err(|e| e.to_string())?;
        if !s.is_unlocked {
            return Err("Vault is locked".to_string());
        }
        s.encryption_key
            .as_ref()
            .ok_or("No encryption key")?
            .clone()
    };

    let encrypted = storage::load_vault()?;
    let decrypted = crypto::decrypt(&encrypted, &enc_key)?;
    let mut vault: VaultData = serde_json::from_slice(&decrypted).map_err(|e| e.to_string())?;

    let entry = vault
        .keys
        .iter_mut()
        .find(|k| k.id == id)
        .ok_or("Key not found")?;

    // Apply updates — only fields present in the map are changed.
    // Empty strings are valid updates (clearing a field).
    if let Some(v) = updates.get("name") {
        entry.name = v.clone();
    }
    if let Some(v) = updates.get("key") {
        entry.key = v.clone();
    }
    if let Some(v) = updates.get("provider") {
        entry.provider = v.clone();
    }
    if let Some(v) = updates.get("project") {
        entry.project = v.clone();
    }
    if let Some(v) = updates.get("tags") {
        // Parse comma-separated string into Vec<String>
        entry.tags = if v.is_empty() {
            vec![]
        } else {
            v.split(',').map(|s| s.trim().to_string()).filter(|s| !s.is_empty()).collect()
        };
    }
    if let Some(v) = updates.get("env") {
        entry.env = v.clone();
    }
    if let Some(v) = updates.get("status") {
        entry.status = v.clone();
    }
    if let Some(v) = updates.get("note") {
        entry.note = v.clone();
    }

    let vault_json = serde_json::to_string(&vault).map_err(|e| e.to_string())?;
    let re_encrypted = crypto::encrypt(vault_json.as_bytes(), &enc_key)?;
    storage::save_vault(&re_encrypted)?;

    Ok(())
}

// ──────────────────────────── Clipboard Monitor Commands ────────────────────────────

/// Start the clipboard monitor background thread.
///
/// The monitor checks the system clipboard every 500 ms for strings matching
/// `sk-[a-zA-Z0-9_-]{16,}` and emits a `clipboard-key` Tauri event when found.
#[tauri::command]
pub async fn start_clipboard_monitor(
    app: tauri::AppHandle,
    state: State<'_, Mutex<AppState>>,
) -> Result<(), String> {
    // All work is synchronous here; the MutexGuard is dropped before
    // the function returns (no .await while holding the lock).
    let mut s = state.lock().map_err(|e| e.to_string())?;

    if s.clipboard_running {
        return Ok(());
    }

    let tx = clipboard_monitor::start_monitor(app);
    s.clipboard_running = true;
    s.clipboard_stop_tx = Some(tx);

    Ok(())
}

/// Stop the clipboard monitor background thread.
#[tauri::command]
pub async fn stop_clipboard_monitor(
    state: State<'_, Mutex<AppState>>,
) -> Result<(), String> {
    // Extract the sender inside a scoped block so the MutexGuard is
    // dropped before we call .send().
    let stop_tx = {
        let mut s = state.lock().map_err(|e| e.to_string())?;

        if !s.clipboard_running {
            return Ok(());
        }

        s.clipboard_running = false;
        s.clipboard_stop_tx.take()
    };

    if let Some(tx) = stop_tx {
        let _ = tx.send(());
    }

    Ok(())
}

/// Check the system clipboard once for an API key pattern.
///
/// Returns the detected key string if found, otherwise an empty string.
/// This is the preferred method for on-demand clipboard checks (e.g. when
/// the window regains focus), as opposed to the continuous background monitor.
#[tauri::command]
pub async fn check_clipboard_once() -> Result<String, String> {
    match clipboard_monitor::check_clipboard_once() {
        Ok(Some(key)) => Ok(key),
        Ok(None) => Ok(String::new()),
        Err(e) => Err(e),
    }
}

// ──────────────────────────── Settings Commands ────────────────────────────

/// Load application settings from disk.
///
/// Returns default settings if no settings file exists yet.
#[tauri::command]
pub async fn get_settings() -> Result<AppSettings, String> {
    storage::load_settings()
}

/// Persist updated application settings to disk.
#[tauri::command]
pub async fn update_settings(settings: AppSettings) -> Result<(), String> {
    storage::save_settings(&settings)
}

// ──────────────────────────── Window Control Commands ────────────────────────────

/// Minimize the application window.
#[tauri::command]
pub async fn minimize_window(app: tauri::AppHandle) -> Result<(), String> {
    if let Some(window) = app.get_webview_window("main") {
        window.minimize().map_err(|e| e.to_string())?;
    }
    Ok(())
}

/// Close the application window (minimize to tray or quit).
#[tauri::command]
pub async fn close_window(app: tauri::AppHandle) -> Result<(), String> {
    if let Some(window) = app.get_webview_window("main") {
        window.close().map_err(|e| e.to_string())?;
    }
    Ok(())
}

/// Hide the window (minimize to tray).
#[tauri::command]
pub async fn hide_window(app: tauri::AppHandle) -> Result<(), String> {
    if let Some(window) = app.get_webview_window("main") {
        window.hide().map_err(|e| e.to_string())?;
    }
    Ok(())
}

/// Toggle the window between maximized and normal state.
#[tauri::command]
pub async fn toggle_maximize(app: tauri::AppHandle) -> Result<(), String> {
    if let Some(window) = app.get_webview_window("main") {
        if window.is_maximized().map_err(|e| e.to_string())? {
            window.unmaximize().map_err(|e| e.to_string())?;
        } else {
            window.maximize().map_err(|e| e.to_string())?;
        }
    }
    Ok(())
}

// ──────────────────────────── Password & Reset Commands ────────────────────────────

/// Change the master password.
///
/// Verifies the old password, re-encrypts the vault with a new key derived
/// from the new password, and updates the stored password hash.
#[tauri::command]
pub async fn change_password(
    old_password: String,
    new_password: String,
    state: State<'_, Mutex<AppState>>,
) -> Result<(), String> {
    let meta = storage::load_meta()?;

    // Verify old password.
    if !crypto::verify_password(&old_password, &meta.password_hash)? {
        return Err("旧密码不正确".to_string());
    }

    // Derive old encryption key and decrypt vault.
    let old_salt = meta.password_hash.as_bytes();
    let old_key = crypto::derive_key(&old_password, old_salt);
    let encrypted = storage::load_vault()?;
    let decrypted = crypto::decrypt(&encrypted, &old_key)?;

    // Derive new encryption key from new password.
    let new_hash = crypto::hash_password(&new_password);
    let new_salt = new_hash.as_bytes();
    let new_key = crypto::derive_key(&new_password, new_salt);

    // Re-encrypt vault with new key.
    let re_encrypted = crypto::encrypt(&decrypted, &new_key)?;
    storage::save_vault(&re_encrypted)?;

    // Update meta with new password hash.
    let new_meta = VaultMeta {
        vault_exists: true,
        password_hash: new_hash,
    };
    storage::save_meta(&new_meta)?;

    // Update in-memory state.
    {
        let mut s = state.lock().map_err(|e| e.to_string())?;
        s.encryption_key = Some(new_key);
    }

    Ok(())
}

/// Reset the application by deleting all vault data.
///
/// This removes the vault file, metadata, and settings, effectively
/// returning the app to its initial onboarding state.
#[tauri::command]
pub async fn reset_vault(
    state: State<'_, Mutex<AppState>>,
) -> Result<(), String> {
    // Clear in-memory state first.
    {
        let mut s = state.lock().map_err(|e| e.to_string())?;
        s.is_unlocked = false;
        s.encryption_key = None;

        // Stop clipboard monitor if running.
        if s.clipboard_running {
            s.clipboard_running = false;
            if let Some(tx) = s.clipboard_stop_tx.take() {
                let _ = tx.send(());
            }
        }
    }

    // Delete data files (ignore errors if files don't exist).
    let dir = storage::get_data_dir()?;
    let _ = std::fs::remove_file(dir.join("vault.json"));
    let _ = std::fs::remove_file(dir.join("meta.json"));
    let _ = std::fs::remove_file(dir.join("settings.json"));

    Ok(())
}
