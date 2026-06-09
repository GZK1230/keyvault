use std::sync::Mutex;

mod clipboard;
mod cmd;
mod crypto;
mod storage;

use cmd::AppState;
use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_autostart::init(
            tauri_plugin_autostart::MacosLauncher::LaunchAgent,
            None,
        ))
        .manage(Mutex::new(AppState::new()))
        .invoke_handler(tauri::generate_handler![
            // Vault lifecycle
            cmd::create_vault,
            cmd::unlock_vault,
            cmd::lock_vault,
            cmd::check_vault_exists,
            // Key CRUD
            cmd::save_key,
            cmd::delete_key,
            cmd::update_key,
            cmd::get_all_keys,
            // Clipboard monitor
            cmd::start_clipboard_monitor,
            cmd::stop_clipboard_monitor,
            cmd::check_clipboard_once,
            // Settings
            cmd::get_settings,
            cmd::update_settings,
            // Password & Reset
            cmd::change_password,
            cmd::reset_vault,
            // Window controls
            cmd::minimize_window,
            cmd::close_window,
            cmd::hide_window,
            cmd::toggle_maximize,
        ])
        .setup(|app| {
            // Setup system tray
            use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
            use tauri::menu::{MenuBuilder, MenuItemBuilder};
            
            let show_item = MenuItemBuilder::with_id("show", "显示 KeyVault").build(app)?;
            let quit_item = MenuItemBuilder::with_id("quit", "退出").build(app)?;
            
            let menu = MenuBuilder::new(app)
                .item(&show_item)
                .separator()
                .item(&quit_item)
                .build()?;
            
            let _tray = TrayIconBuilder::new()
                .menu(&menu)
                .on_menu_event(|app, event| {
                    match event.id().as_ref() {
                        "show" => {
                            if let Some(window) = app.get_webview_window("main") {
                                let _ = window.show();
                                let _ = window.set_focus();
                            }
                        }
                        "quit" => {
                            app.exit(0);
                        }
                        _ => {}
                    }
                })
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click { button: MouseButton::Left, button_state: MouseButtonState::Up, .. } = event {
                        let app = tray.app_handle();
                        if let Some(window) = app.get_webview_window("main") {
                            let _ = window.show();
                            let _ = window.set_focus();
                        }
                    }
                })
                .build(app)?;
            
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running KeyVault");
}
