import { useState, useRef, useEffect } from "react";

interface PasswordModalProps {
  isOpen: boolean;
  onSubmit: (password: string) => void;
  onCancel: () => void;
  promptText?: string;
}

export default function PasswordModal({ isOpen, onSubmit, onCancel, promptText }: PasswordModalProps) {
  const [password, setPassword] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setPassword("");
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(password);
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <h2>Authentication Required</h2>
        
        {/* Helper text - slightly differentiated from label */}
        <p style={{ fontSize: "0.9rem", color: "#aaa", marginBottom: "1rem" }}>
           {promptText || "Please enter the password for the remote host."}
        </p>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Password / Passphrase</label>
            <input
              ref={inputRef}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password..."
              className="form-input"
            />
          </div>

          <div className="modal-actions">
            <button type="button" onClick={onCancel} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Submit
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
