mod models;
mod storage;

use crate::models::TunnelProfile;
use tauri::{
    menu::{Menu, MenuItem},
    tray::TrayIconBuilder,
    AppHandle, Manager, State, Emitter, Wry,
};
use std::collections::HashMap;
use std::sync::{Mutex, Arc};
use portable_pty::{CommandBuilder, NativePtySystem, PtySize, PtySystem};
use std::process::Command;
use serde::{Deserialize, Serialize};
use std::io::{Read, Write};

#[derive(Serialize, Deserialize)]
struct PortUsage {
    in_use: bool,
    pid: Option<u32>,
    process_name: Option<String>,
}

// 2. State Management
struct TunnelProcess {
    child: Box<dyn portable_pty::Child + Send>,
    writer: Arc<Mutex<Box<dyn Write + Send>>>,
}

// Holds a map of Profile ID -> TunnelProcess
pub struct TunnelManager {
    processes: Mutex<HashMap<String, TunnelProcess>>,
}

impl TunnelManager {
    fn new() -> Self {
        Self {
            processes: Mutex::new(HashMap::new()),
        }
    }

    pub fn running_count(&self) -> usize {
        match self.processes.lock() {
            Ok(map) => map.len(),
            Err(_) => 0,
        }
    }
}

pub struct TrayMenuState(pub Mutex<Option<MenuItem<Wry>>>);

fn update_tray_count(app: &AppHandle) {
    let tunnel_manager = app.state::<TunnelManager>();
    let tray_state = app.state::<TrayMenuState>();
    let count = tunnel_manager.running_count();
    
    // Clone the handle out of the lock to avoid holding the lock/borrow
    let item = (*tray_state).0.lock().ok().and_then(|g| g.clone());

    if let Some(item) = item {
        let _ = item.set_text(format!("{} Tunnels Running", count));
    }
}

// 3. Commands

#[tauri::command]
fn get_profiles(app: AppHandle) -> Result<Vec<TunnelProfile>, String> {
    storage::load_profiles(&app)
}

#[tauri::command]
fn save_profile(app: AppHandle, profile: TunnelProfile) -> Result<(), String> {
    let mut profiles = storage::load_profiles(&app)?;
    
    // Upsert logic: Update if exists, else Append
    if let Some(index) = profiles.iter().position(|p| p.id == profile.id) {
        profiles[index] = profile;
    } else {
        profiles.push(profile);
    }

    storage::save_profiles(&app, &profiles)
}

#[tauri::command]
fn delete_profile(app: AppHandle, profile_id: String) -> Result<(), String> {
    let mut profiles = storage::load_profiles(&app)?;
    
    profiles.retain(|p| p.id != profile_id);

    storage::save_profiles(&app, &profiles)
}

#[tauri::command]
fn start_tunnel(app: AppHandle, state: State<TunnelManager>, profile: TunnelProfile) -> Result<String, String> {
    println!("Starting tunnel: {} ({})", profile.name, profile.id);

    let system = NativePtySystem::default();
    let pair = system.openpty(PtySize::default()).map_err(|e| e.to_string())?;

    let mut cmd = CommandBuilder::new("ssh");
    cmd.arg("-N");
    cmd.arg("-o"); cmd.arg("ConnectTimeout=10");
    // cmd.arg("-o"); cmd.arg("BatchMode=yes"); // Removed to allow interaction
    cmd.arg("-o"); cmd.arg("StrictHostKeyChecking=no"); // Auto-accept keys for now
    cmd.arg("-o"); cmd.arg("ExitOnForwardFailure=yes");

    let forward_arg = format!("{}:localhost:{}", profile.local_port, profile.remote_port);
    cmd.arg("-L"); cmd.arg(forward_arg);

    if let Some(identity) = profile.identity_file {
        cmd.arg("-i"); cmd.arg(identity);
    }

    cmd.arg(profile.host);

    let child = pair.slave.spawn_command(cmd).map_err(|e| e.to_string())?;
    
    // We need to keep the writer to send passwords
    let writer = pair.master.take_writer().map_err(|e| e.to_string())?;
    let writer = Arc::new(Mutex::new(writer));
    
    // Store process
    {
        let mut processes = state.processes.lock().map_err(|e| e.to_string())?;
        processes.insert(profile.id.clone(), TunnelProcess {
            child: child,
            writer: writer.clone(),
        });
    }

    let profile_id = profile.id.clone();
    let app_handle = app.clone();
    let mut reader = pair.master.try_clone_reader().map_err(|e| e.to_string())?;

    // Monitoring / Reading Thread
    std::thread::spawn(move || {
        let mut buf = [0u8; 1024];
        loop {
            match reader.read(&mut buf) {
                Ok(n) if n > 0 => {
                    let s = String::from_utf8_lossy(&buf[..n]);
                    print!("{}", s); // Debug output to console

                    // Detect prompts
                    if s.to_lowercase().contains("password:") || s.to_lowercase().contains("passphrase") {
                         app_handle.emit("tunnel-prompt", serde_json::json!({
                            "id": profile_id,
                            "prompt": s.to_string()
                        })).unwrap_or_default();
                    }
                }
                Ok(_) => break, // EOF
                Err(_) => break, // Error
            }
        }
        
        // When loop breaks, process likely exited.
        // We can double check exit status but child.wait() is needed on the child handle.
        // However, child is owned by the state.
        // Ideally we should have a separate wait thread or just rely on the reader closing as indication.
        // For accurate exit code, we need to wait on child.
        // But child is in the Mutex.
        
        // Workaround: We emit an event saying "it stopped reading", which usually means it died.
        // Or we can try to grab the lock and check status? No, blocking.
        
        // Simplified: Just emit exit.
        app_handle.emit("tunnel-exit", serde_json::json!({
            "id": profile_id,
            "code": 0, // We don't know the code here easily without blocking the map
            "success": false, // Assume false if it closes unexpectedly? OR we trust the cleanup.
            "error": "Process stream closed"
        })).unwrap_or_default();
    });

    update_tray_count(&app);

    Ok("started".to_string())
}

#[tauri::command]
fn submit_password(state: State<TunnelManager>, profile_id: String, password: String) -> Result<(), String> {
    let mut processes = state.processes.lock().map_err(|e| e.to_string())?;
    if let Some(proc) = processes.get_mut(&profile_id) {
        let mut writer = proc.writer.lock().map_err(|e| e.to_string())?;
        writeln!(writer, "{}", password).map_err(|e| e.to_string())?;
        Ok(())
    } else {
        Err("Tunnel not found".to_string())
    }
}

#[tauri::command]
fn stop_tunnel(app: AppHandle, state: State<TunnelManager>, profile_id: String) -> Result<String, String> {
    let should_update = {
        let mut processes = state.processes.lock().map_err(|e| e.to_string())?;
        
        if let Some(mut proc) = processes.remove(&profile_id) {
            // Kill the process
            proc.child.kill().map_err(|e| e.to_string())?;
            println!("Killed process for profile {}", profile_id);
            true
        } else {
            false
        }
    }; // Lock is dropped here

    if should_update {
        update_tray_count(&app);
        Ok("Stopped".to_string())
    } else {
        Err("Tunnel not found or not running".to_string())
    }
}

#[tauri::command]
fn check_port_usage(port: u16) -> Result<PortUsage, String> {
    // Run lsof -i :<port> -sTCP:LISTEN -F pcn
    let output = Command::new("lsof")
        .arg("-i")
        .arg(format!(":{}", port))
        .arg("-sTCP:LISTEN")
        .arg("-F")
        .arg("pcn") // Ask for PID (p), Command (c), Name (n)
        .output()
        .map_err(|e| e.to_string())?;

    if !output.status.success() {
        // If lsof fails (returns 1), specific port mostly likely unused or lsof had no output
        // We verify emptiness to be sure
        if output.stdout.is_empty() {
            return Ok(PortUsage { in_use: false, pid: None, process_name: None });
        }
        // Otherwise ignore error 1 (means no matches usually)
    }

    let stdout = String::from_utf8_lossy(&output.stdout);
    if stdout.trim().is_empty() {
        return Ok(PortUsage { in_use: false, pid: None, process_name: None });
    }

    // Parse output
    // Example format:
    // p12345
    // cPython
    // n*:8080
    
    let mut pid: Option<u32> = None;
    let mut name: Option<String> = None;

    for line in stdout.lines() {
        if line.starts_with('p') {
            pid = line[1..].parse().ok();
        } else if line.starts_with('c') {
            name = Some(line[1..].to_string());
        }
    }

    if let Some(p) = pid {
        Ok(PortUsage { in_use: true, pid: Some(p), process_name: name })
    } else {
         Ok(PortUsage { in_use: false, pid: None, process_name: None })
    }
}

#[tauri::command]
fn kill_port_process(port: u16) -> Result<String, String> {
    let usage = check_port_usage(port)?;
    if let Some(pid) = usage.pid {
         let output = Command::new("kill")
            .arg("-9") // Force kill
            .arg(pid.to_string())
            .output()
            .map_err(|e| e.to_string())?;
            
         if output.status.success() {
             Ok(format!("Killed process {} on port {}", pid, port))
         } else {
             Err(format!("Failed to kill process: {}", String::from_utf8_lossy(&output.stderr)))
         }
    } else {
        Err("No process found on that port".to_string())
    }
}

fn main() {
    tauri::Builder::default()
        // Register State
        .manage(TunnelManager::new())
        .manage(TrayMenuState(Mutex::new(None)))
        // Register Commands
        .invoke_handler(tauri::generate_handler![
            get_profiles,
            save_profile,
            delete_profile,
            start_tunnel,
            stop_tunnel,
            submit_password,
            check_port_usage,
            kill_port_process,
        ])

        .setup(|app| {
            #[cfg(target_os = "macos")]
            app.set_activation_policy(tauri::ActivationPolicy::Accessory);
            
            app.handle().plugin(tauri_plugin_dialog::init())?;

            use tauri::menu::PredefinedMenuItem;

            // 1. Status Header (Disabled)
            let status_i = MenuItem::with_id(app, "status", "PortKey Running", true, None::<&str>)?;
            status_i.set_enabled(false)?; // Make it look like a header/status indicator

            // 2. Dashboard
            let dashboard_i = MenuItem::with_id(app, "dashboard", "Open Dashboard", true, None::<&str>)?;

            // count running tunnels
            let running_count = app.handle().state::<TunnelManager>().running_count();

            let running_i = MenuItem::with_id(app, "running", format!("{} Tunnels Running", running_count), true, None::<&str>)?;
            running_i.set_enabled(false)?; // Make it look like a header/status indicator
            
            // Store the menu item for updates
            if let Some(state) = app.handle().try_state::<TrayMenuState>() {
                *state.0.lock().unwrap() = Some(running_i.clone());
            }
            
            // 3. Separator
            let separator = PredefinedMenuItem::separator(app)?;

            // 4. Quit
            let quit_i = MenuItem::with_id(app, "quit", "Quit PortKey Manager", true, None::<&str>)?;

            let menu = Menu::with_items(app, &[
                &status_i,
                &running_i,
                &dashboard_i,
                &separator,
                &quit_i
            ])?;

            let _tray = TrayIconBuilder::with_id("tray")
                .icon(app.default_window_icon().unwrap().clone())
                .menu(&menu)
                .show_menu_on_left_click(true)
                .on_menu_event(|app, event| match event.id.as_ref() {
                    "dashboard" => {
                        if let Some(window) = app.get_webview_window("main") {
                            let _ = window.show();
                            let _ = window.set_focus();
                        }
                    }
                    "quit" => {
                        println!("quit menu item was clicked");
                        app.exit(0);
                    }
                    _ => {
                        println!("menu item {:?} was clicked", event.id);
                    }
                })
                // .on_tray_icon_event(|tray, event| match event {
                //     TrayIconEvent::Click {
                //         button: MouseButton::Left,
                //         ..
                //     } => {
                //         println!("system tray received a left click");
                //         let app = tray.app_handle();
                //         if let Some(window) = app.get_webview_window("main") {
                //             let _ = window.show();
                //             let _ = window.set_focus();
                //         }
                //     }
                //     _ => {}
                // })
                .build(app)?;

            Ok(())
        })
        .on_window_event(|window, event| match event {
            tauri::WindowEvent::CloseRequested { api, .. } => {
                window.hide().unwrap();
                api.prevent_close();
            }
            _ => {}
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
