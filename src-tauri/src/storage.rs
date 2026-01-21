use crate::models::TunnelProfile;
use std::fs;
use tauri::{AppHandle, Manager};

const PROFILES_FILE: &str = "profiles.json";

/// Loads profiles from `profiles.json` in the App Config directory.
pub fn load_profiles(app: &AppHandle) -> Result<Vec<TunnelProfile>, String> {
    let config_dir = app.path().app_config_dir().map_err(|e| e.to_string())?;
    let path = config_dir.join(PROFILES_FILE);

    if !path.exists() {
        return Ok(Vec::new());
    }

    let content = fs::read_to_string(path).map_err(|e| e.to_string())?;
    let profiles: Vec<TunnelProfile> = serde_json::from_str(&content).map_err(|e| e.to_string())?;

    Ok(profiles)
}

/// Saves profiles to `profiles.json` in the App Config directory.
pub fn save_profiles(app: &AppHandle, profiles: &Vec<TunnelProfile>) -> Result<(), String> {
    let config_dir = app.path().app_config_dir().map_err(|e| e.to_string())?;

    if !config_dir.exists() {
        fs::create_dir_all(&config_dir).map_err(|e| e.to_string())?;
    }

    let path = config_dir.join(PROFILES_FILE);
    let content = serde_json::to_string_pretty(profiles).map_err(|e| e.to_string())?;

    fs::write(path, content).map_err(|e| e.to_string())?;

    Ok(())
}
