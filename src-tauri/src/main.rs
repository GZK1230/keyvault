// Prevents a console window from opening on production builds (Windows).
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    keyvault_lib::run()
}
