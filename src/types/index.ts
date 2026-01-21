export interface TunnelProfile {
  id: string;
  name: string;
  host: string;
  local_port: number;
  remote_port: number;
  identity_file?: string;
}
