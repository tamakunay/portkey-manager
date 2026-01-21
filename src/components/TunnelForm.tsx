import { open } from "@tauri-apps/plugin-dialog";
import { useState } from "react";
import { TunnelProfile } from "../types";

interface TunnelFormProps {
  onClose: () => void;
  onSave: (profile: TunnelProfile) => Promise<void>;
  initialProfile?: TunnelProfile;
}

export function TunnelForm({ onClose, onSave, initialProfile }: TunnelFormProps) {
  const [profile, setProfile] = useState<TunnelProfile>(
    initialProfile || {
      id: crypto.randomUUID(),
      name: "",
      host: "",
      local_port: 0,
      remote_port: 0,
      identity_file: undefined,
    }
  );
  const [saving, setSaving] = useState(false);

  const handleBrowse = async () => {
    try {
        const selected = await open({
            multiple: false,
            directory: false,
        });
        if (selected) {
            setProfile({ ...profile, identity_file: selected as string });
        }
    } catch (err) {
        console.error("Failed to open file picker:", err);
    }
  };

  const handleSubmit = async () => {
    if (!profile.name || !profile.host || !profile.local_port || !profile.remote_port) {
      alert("Please fill in all required fields");
      return;
    }

    try {
      setSaving(true);
      await onSave(profile);
    } catch(e) {
      console.error(e);
      alert("Failed to save profile");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <h2>{initialProfile ? "Edit Tunnel" : "New Tunnel"}</h2>
        
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          <div className="form-group">
            <label>Name</label>
            <input
              className="form-input"
              placeholder="My API Tunnel"
              value={profile.name}
              onChange={(e) => setProfile({ ...profile, name: e.target.value })}
            />
          </div>
          
          <div className="form-group">
            <label>SSH Host</label>
            <input
              className="form-input"
              placeholder="user@example.com"
              value={profile.host}
              onChange={(e) => setProfile({ ...profile, host: e.target.value })}
            />
          </div>
          
          <div style={{ display: "flex", gap: "1rem" }}>
            <div className="form-group" style={{ flex: 1 }}>
              <label>Local Port</label>
              <input
                className="form-input"
                type="number"
                placeholder="8080"
                value={profile.local_port || ""}
                onChange={(e) => setProfile({ ...profile, local_port: parseInt(e.target.value) || 0 })}
              />
            </div>
            <div className="form-group" style={{ flex: 1 }}>
              <label>Remote Port</label>
              <input
                className="form-input"
                type="number"
                placeholder="80"
                value={profile.remote_port || ""}
                onChange={(e) => setProfile({ ...profile, remote_port: parseInt(e.target.value) || 0 })}
              />
            </div>
          </div>
          
          <div className="form-group">
            <label>Identity File (Optional)</label>
            <div style={{ display: "flex", gap: "0.5rem" }}>
                <input
                className="form-input"
                placeholder="/path/to/private/key"
                value={profile.identity_file || ""}
                onChange={(e) => setProfile({ ...profile, identity_file: e.target.value || undefined })}
                style={{ flex: 1 }}
                />
                <button 
                    type="button" 
                    onClick={handleBrowse}
                    className="btn-secondary"
                    style={{ whiteSpace: "nowrap" }}
                >
                    Browse...
                </button>
            </div>
          </div>

          <div className="modal-actions">
            <button onClick={onClose} disabled={saving} className="btn-secondary">
              Cancel
            </button>
            <button onClick={handleSubmit} disabled={saving} className="btn-primary">
              {saving ? "Saving..." : "Save"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
