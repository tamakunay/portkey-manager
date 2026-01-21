import { invoke } from "@tauri-apps/api/core";
import { TunnelProfile } from "../types";

export const fetchProfiles = async (): Promise<TunnelProfile[]> => {
  return await invoke("get_profiles");
};

export const saveProfile = async (profile: TunnelProfile): Promise<void> => {
  await invoke("save_profile", { profile });
};

export const deleteProfile = async (profileId: string): Promise<void> => {
  await invoke("delete_profile", { profileId });
};

export const startTunnel = async (profile: TunnelProfile): Promise<string> => {
  return await invoke("start_tunnel", { profile });
};

export const stopTunnel = async (profileId: string): Promise<string> => {
  return await invoke("stop_tunnel", { profileId });
};


export async function submitPassword(id: string, password: string): Promise<void> {
  await invoke("submit_password", { profileId: id, password });
}

export interface PortUsage {
  in_use: boolean;
  pid: number | null;
  process_name: string | null;
}

export async function checkPortUsage(port: number): Promise<PortUsage> {
  return await invoke("check_port_usage", { port });
}

export async function killPortProcess(port: number): Promise<string> {
  return await invoke("kill_port_process", { port });
}
