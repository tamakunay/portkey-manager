import { useState } from "react";
import { TunnelForm } from "./TunnelForm";
import PasswordModal from "./PasswordModal";
import PortConflictModal from "./PortConflictModal";
import { TunnelCard } from "./TunnelCard";
import { useProfiles } from "../hooks/useProfiles";
import { useTunnels } from "../hooks/useTunnels";
import { TunnelProfile } from "../types";
import * as api from "../api/tunnels";

export function TunnelList() {
  const { profiles, loading, saveProfile, deleteProfile } = useProfiles();
  const { activeTunnels, start, stop, authPrompt, submitAuth, cancelAuth } = useTunnels();
  
  const [showModal, setShowModal] = useState(false);
  const [editingProfile, setEditingProfile] = useState<TunnelProfile | undefined>(undefined);

  // Port Conflict State
  const [conflict, setConflict] = useState<{ profile: TunnelProfile; usage: api.PortUsage } | null>(null);
  const [isKilling, setIsKilling] = useState(false);

  const handleStartRequest = async (profile: TunnelProfile) => {
      // 1. Check Port
      try {
          const usage = await api.checkPortUsage(profile.local_port);
          if (usage.in_use) {
              setConflict({ profile, usage });
              return; 
          }
      } catch (e) {
          console.error("Failed to check port:", e);
          // Fallback: try to start anyway, maybe it wasn't a real conflict or lsof failed
      }
      
      // 2. Start if clear
      start(profile);
  };

  const handleKillAndStart = async () => {
      if (!conflict) return;
      try {
          setIsKilling(true);
          await api.killPortProcess(conflict.profile.local_port);
          setIsKilling(false);
          setConflict(null); // Close modal
          
          // 3. Start after kill
          start(conflict.profile);
      } catch (e) {
          console.error("Failed to kill process:", e);
          alert("Failed to kill process. Check console for details.");
          setIsKilling(false);
      }
  };

  const handleSave = async (profile: TunnelProfile) => {
    await saveProfile(profile);
    setShowModal(false);
    setEditingProfile(undefined);
  };

  const handleEdit = (profile: TunnelProfile) => {
      setEditingProfile(profile);
      setShowModal(true);
  };

  const handleClose = () => {
      setShowModal(false);
      setEditingProfile(undefined);
  };

  if (loading && profiles.length === 0) {
      return <div style={{ padding: "2rem", textAlign: "center" }}>Loading profiles...</div>;
  }

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
        <h2 style={{ fontSize: "1rem", fontWeight: 500, margin: 0 }}>Active Tunnels</h2>
        <button
          onClick={() => { setEditingProfile(undefined); setShowModal(true); }}
          style={{ padding: "0.4rem 0.8rem", fontSize: "0.9rem" }}
        >
          + New Tunnel
        </button>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
        {profiles.length === 0 ? (
            <div style={{ padding: "2rem", textAlign: "center", color: "#666" }}>
                No tunnels configured. Click "+ New Tunnel" to add one.
            </div>
        ) : (
            profiles.map((profile) => (
            <TunnelCard
                key={profile.id}
                profile={profile}
                status={activeTunnels[profile.id]}
                onStart={handleStartRequest} // Use interceptor
                onStop={stop}
                onDelete={deleteProfile}
                onEdit={handleEdit}
            />
            ))
        )}
      </div>

      {showModal && <TunnelForm onClose={handleClose} onSave={handleSave} initialProfile={editingProfile} />}
      
      <PasswordModal 
        isOpen={!!authPrompt}
        promptText={authPrompt?.text}
        onSubmit={submitAuth}
        onCancel={cancelAuth}
      />

      <PortConflictModal 
        isOpen={!!conflict}
        port={conflict?.profile.local_port || 0}
        usage={conflict?.usage || null}
        onCancel={() => setConflict(null)}
        onKillAndStart={handleKillAndStart}
        isKilling={isKilling}
      />
    </div>
  );
}
