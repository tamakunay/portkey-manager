use serde::{Deserialize, Serialize};

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct TunnelProfile {
    pub id: String,
    pub name: String,
    pub host: String,       // e.g. "user@100.x.y.z"
    pub local_port: u16,
    pub remote_port: u16,
    pub identity_file: Option<String>,
}
