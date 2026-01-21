import { PortUsage } from "../api/tunnels";

interface PortConflictModalProps {
  isOpen: boolean;
  port: number;
  usage: PortUsage | null;
  onCancel: () => void;
  onKillAndStart: () => void;
  isKilling: boolean;
}

export default function PortConflictModal({ 
  isOpen, 
  port, 
  usage, 
  onCancel, 
  onKillAndStart, 
  isKilling 
}: PortConflictModalProps) {
  if (!isOpen || !usage) return null;

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <h2 style={{ color: "#ff6b6b" }}>Port Conflict Detected</h2>
        
        <p style={{ marginBottom: "1.5rem", lineHeight: "1.5" }}>
            The local port <strong style={{ color: "white" }}>{port}</strong> is currently in use by another process.
        </p>

        <div style={{ 
            backgroundColor: "#222", 
            padding: "1rem", 
            borderRadius: "6px", 
            border: "1px solid #444",
            marginBottom: "1.5rem",
            fontSize: "0.9rem"
        }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.5rem" }}>
                <span style={{ color: "#aaa" }}>Process Name:</span>
                <span style={{ color: "white", fontWeight: 500 }}>{usage.process_name || "Unknown"}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#aaa" }}>Process ID (PID):</span>
                <span style={{ color: "white", fontFamily: "monospace" }}>{usage.pid || "?"}</span>
            </div>
        </div>

        <p style={{ fontSize: "0.9rem", color: "#ccc", marginBottom: "1.5rem" }}>
            Do you want to terminate this process and start the tunnel?
        </p>

        <div className="modal-actions">
          <button onClick={onCancel} className="btn-secondary" disabled={isKilling}>
            Cancel
          </button>
          <button 
            onClick={onKillAndStart} 
            className="btn-primary" 
            disabled={isKilling}
            style={{ backgroundColor: "#ff4d4d" }} // Red for destructive action
          >
            {isKilling ? "Killing..." : "Kill Process & Start"}
          </button>
        </div>
      </div>
    </div>
  );
}
