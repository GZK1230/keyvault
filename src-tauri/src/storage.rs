use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;

// ──────────────────────────── Data Structures ────────────────────────────

/// A single API key entry stored in the vault.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ApiKeyEntry {
    pub id: String,
    pub name: String,
    pub key: String,
    pub provider: String,
    #[serde(default)]
    pub project: String,
    pub tags: Vec<String>,
    pub env: String,
    pub created: u64,
    pub expires: Option<u64>,
    pub status: String,
    pub note: String,
}

/// The top-level vault data that gets serialized, encrypted, and stored.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct VaultData {
    pub keys: Vec<ApiKeyEntry>,
}

/// Application-wide settings persisted in plain JSON.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AppSettings {
    pub auto_lock_minutes: u32,
    pub clipboard_monitor: bool,
    pub clipboard_clear_seconds: u32,
    pub theme: String,
    pub start_on_boot: bool,
    pub minimize_to_tray: bool,
}

impl Default for AppSettings {
    fn default() -> Self {
        Self {
            auto_lock_minutes: 5,
            clipboard_monitor: true,
            clipboard_clear_seconds: 30,
            theme: "light".to_string(),
            start_on_boot: false,
            minimize_to_tray: true,
        }
    }
}

/// Vault metadata stored in plain JSON (password hash is never the raw password).
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct VaultMeta {
    pub vault_exists: bool,
    pub password_hash: String,
}

// ──────────────────────────── Directory helpers ────────────────────────────

/// Returns the KeyVault data directory, creating it if it does not exist.
///
/// Typically resolves to:
///   - Linux:   `~/.local/share/KeyVault/`
///   - macOS:   `~/Library/Application Support/KeyVault/`
///   - Windows: `C:\Users\<user>\AppData\Roaming\KeyVault\`
pub fn get_data_dir() -> Result<PathBuf, String> {
    let data_dir = dirs::data_dir()
        .ok_or_else(|| "Could not resolve application data directory".to_string())?;
    let keyvault_dir = data_dir.join("KeyVault");

    if !keyvault_dir.exists() {
        fs::create_dir_all(&keyvault_dir).map_err(|e| e.to_string())?;
    }

    Ok(keyvault_dir)
}

// ──────────────────────────── Vault I/O ────────────────────────────

/// Save encrypted vault data to `vault.json`.
pub fn save_vault(encrypted_data: &[u8]) -> Result<(), String> {
    let dir = get_data_dir()?;
    fs::write(dir.join("vault.json"), encrypted_data).map_err(|e| e.to_string())
}

/// Load the raw encrypted vault bytes from `vault.json`.
pub fn load_vault() -> Result<Vec<u8>, String> {
    let dir = get_data_dir()?;
    fs::read(dir.join("vault.json")).map_err(|e| e.to_string())
}

// ──────────────────────────── Settings I/O ────────────────────────────

/// Persist application settings to `settings.json`.
pub fn save_settings(settings: &AppSettings) -> Result<(), String> {
    let dir = get_data_dir()?;
    let json = serde_json::to_string_pretty(settings).map_err(|e| e.to_string())?;
    fs::write(dir.join("settings.json"), json).map_err(|e| e.to_string())
}

/// Load application settings from `settings.json`.
/// Returns the default settings if the file does not exist.
pub fn load_settings() -> Result<AppSettings, String> {
    let dir = get_data_dir()?;
    let path = dir.join("settings.json");

    if !path.exists() {
        return Ok(AppSettings::default());
    }

    let content = fs::read_to_string(path).map_err(|e| e.to_string())?;
    serde_json::from_str(&content).map_err(|e| e.to_string())
}

// ──────────────────────────── Metadata I/O ────────────────────────────

/// Persist vault metadata to `meta.json`.
pub fn save_meta(meta: &VaultMeta) -> Result<(), String> {
    let dir = get_data_dir()?;
    let json = serde_json::to_string_pretty(meta).map_err(|e| e.to_string())?;
    fs::write(dir.join("meta.json"), json).map_err(|e| e.to_string())
}

/// Load vault metadata from `meta.json`.
pub fn load_meta() -> Result<VaultMeta, String> {
    let dir = get_data_dir()?;
    let path = dir.join("meta.json");

    if !path.exists() {
        return Ok(VaultMeta {
            vault_exists: false,
            password_hash: String::new(),
        });
    }

    let content = fs::read_to_string(path).map_err(|e| e.to_string())?;
    serde_json::from_str(&content).map_err(|e| e.to_string())
}

/// Check whether a vault has been created (i.e. `meta.json` exists and
/// its `vault_exists` flag is `true`).
pub fn vault_exists() -> bool {
    load_meta()
        .map(|m| m.vault_exists)
        .unwrap_or(false)
}
