# PortKey Manager

![Tauri](https://img.shields.io/badge/Tauri-v2-blue) ![Rust](https://img.shields.io/badge/Rust-Status-orange) ![React](https://img.shields.io/badge/Frontend-React_TypeScript-blueviolet)

**PortKey Manager** is a desktop Menu Bar Utility (Agent) designed to manage SSH Tunnels and Port Forwarding configurations effortlessly. Built with **Tauri v2**, it runs efficiently in the background, accessible exclusively via the System Tray.

## Features

- **Menu Bar Agent**: Runs quietly in the background; no Dock icon (macOS) or Taskbar clutter.
- **System Tray Control**: Quick access to Quit and Toggle the manager window.
- **Cross-Platform**: Built on Rust and Web Technologies (WebView).
- **Dev Container Ready**: Fully configured Docker environment for consistent development across machines.

## Getting Started

### Prerequisites

- **Rust**: `curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh`
- **Node.js**: v18+ (LTS Recommended)
- **Package Manager**: `pnpm` (Recommended), `yarn`, or `npm`.

### Running Locally

1.  Clone the repository:
    ```bash
    git clone https://github.com/your-username/portkey-manager.git
    cd portkey-manager
    ```

2.  Install dependencies:
    ```bash
    pnpm install
    ```

3.  Run the development server:
    ```bash
    pnpm tauri dev
    ```
    *Note: On macOS, the Dock icon is hidden by default. Look for the Tray Icon (top right).*


## Project Structure

- **`src-tauri`**: Rust Backend (Tauri Main Process).
    - `src/main.rs`: Entry point, Tray Monitor, and Event Loop.
    - `tauri.conf.json`: App Config (Capabilities, Windows, Permissions).
    - `Info.plist`: macOS-specific property list (Agent Mode settings).
- **`src`**: Frontend (React + TypeScript).
- **`.devcontainer`**: Docker configuration.

## Contributing

1.  Fork the repository.
2.  Create a feature branch (`git checkout -b feature/amazing-feature`).
3.  Commit your changes (`git commit -m 'Add some amazing feature'`).
4.  Push to the branch (`git push origin feature/amazing-feature`).
5.  Open a Pull Request.

## License

[MIT](LICENSE)
