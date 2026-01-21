import { TunnelProfile } from "../types";
import { TunnelStatus } from "../hooks/useTunnels";
import { confirm } from "@tauri-apps/plugin-dialog";

interface TunnelCardProps {
  profile: TunnelProfile;
  status?: TunnelStatus;
  onStart: (profile: TunnelProfile) => void;
  onStop: (id: string) => void;
  onDelete: (id: string) => void;
  onEdit: (profile: TunnelProfile) => void;
}

export function TunnelCard({ profile, status = "Stopped", onStart, onStop, onDelete, onEdit }: TunnelCardProps) {
  const isRunning = status === "Running";
  const isLoading = status === "Loading";

  return (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        padding: "0.8rem",
        backgroundColor: "#2a2a2a",
        borderRadius: "6px",
        border: "1px solid #333",
      }}
    >
      <div>
        <div style={{ fontWeight: 600 }}>{profile.name}</div>
        <div style={{ fontSize: "0.8rem", color: "#888" }}>
          {profile.local_port} {"->"} {profile.remote_port} ({profile.host})
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
        <div
          style={{
            width: "10px",
            height: "10px",
            borderRadius: "50%",
            backgroundColor: isRunning ? "#4CAF50" : status === "Error" ? "#F44336" : "#757575",
            transition: "background-color 0.3s",
          }}
          title={status}
        />
        {isRunning ? (
          <button
            onClick={() => onStop(profile.id)}
            disabled={isLoading}
            style={{ padding: "0.3rem 0.6rem", fontSize: "0.8rem", opacity: isLoading ? 0.7 : 1 }}
          >
            {isLoading ? "Stopping..." : "Stop"}
          </button>
        ) : (
          <button
            onClick={() => onStart(profile)}
            disabled={isLoading}
            style={{ padding: "0.3rem 0.6rem", fontSize: "0.8rem", opacity: isLoading ? 0.7 : 1 }}
          >
            {isLoading ? "Starting..." : "Start"}
          </button>
        )}
        <button
          onClick={() => onEdit(profile)}
          disabled={isRunning}
          style={{ padding: "0.3rem 0.6rem", fontSize: "0.8rem", backgroundColor: "transparent", color: "#2196F3", border: "1px solid #2196F3", opacity: isRunning ? 0.5 : 1 }}
        >
          Edit
        </button>
        <button
            type="button"
            onClick={async (e) => {
                e.preventDefault();
                try {
                    const yes = await confirm("Are you sure you want to delete this profile?", {
                        title: "Delete Profile",
                        kind: 'warning',
                    });
                    if (yes) {
                        onDelete(profile.id);
                    }
                } catch (err) {
                    console.error("Dialog failed", err);
                }
            }}
            style={{ padding: "0.3rem 0.6rem", fontSize: "0.8rem", backgroundColor: "transparent", color: "#f44336", border: "1px solid #f44336", cursor: "pointer" }}
        >
            X
        </button>
      </div>
    </div>
  );
}
