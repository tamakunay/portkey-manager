import { useState, useEffect } from "react";
import * as api from "../api/tunnels";
import { TunnelProfile } from "../types";
import { listen } from "@tauri-apps/api/event";

export type TunnelStatus = "Running" | "Stopped" | "Error" | "Loading";

interface TunnelExitPayload {
  id: string;
  code: number | null;
  success: boolean;
  error?: string;
}

interface TunnelPromptPayload {
  id: string;
  prompt: string;
}

export function useTunnels() {
  const [activeTunnels, setActiveTunnels] = useState<Record<string, TunnelStatus>>({});
  const [authPrompt, setAuthPrompt] = useState<{ id: string; text: string } | null>(null);

  useEffect(() => {
    // Exit Listener
    const unlistenExit = listen<TunnelExitPayload>("tunnel-exit", (event) => {
      console.log("Tunnel exited:", event.payload);
      const { id, success } = event.payload;
      
      setActiveTunnels((prev) => {
        if (prev[id]) {
            return { ...prev, [id]: success ? "Stopped" : "Error" };
        }
        return prev;
      });
      
      // Clear prompt if the relevant tunnel exited
      setAuthPrompt((prev) => (prev?.id === id ? null : prev));
    });

    // Prompt Listener
    const unlistenPrompt = listen<TunnelPromptPayload>("tunnel-prompt", (event) => {
        console.log("Details requested:", event.payload);
        setAuthPrompt({ id: event.payload.id, text: event.payload.prompt });
    });

    return () => {
      unlistenExit.then((unlisten) => unlisten());
      unlistenPrompt.then((unlisten) => unlisten());
    };
  }, []);

  const start = async (profile: TunnelProfile) => {
    try {
      setActiveTunnels((prev) => ({ ...prev, [profile.id]: "Loading" }));
      await api.startTunnel(profile);
      setActiveTunnels((prev) => ({ ...prev, [profile.id]: "Running" }));
    } catch (err) {
      console.error("Failed to start tunnel:", err);
      setActiveTunnels((prev) => ({ ...prev, [profile.id]: "Error" }));
    }
  };

  const stop = async (profileId: string) => {
    try {
      setActiveTunnels((prev) => ({ ...prev, [profileId]: "Loading" }));
      await api.stopTunnel(profileId);
      setActiveTunnels((prev) => {
        const next = { ...prev };
        delete next[profileId];
        return next;
      });
      if (authPrompt?.id === profileId) {
          setAuthPrompt(null);
      }
    } catch (err) {
      console.error("Failed to stop tunnel:", err);
      setActiveTunnels((prev) => ({ ...prev, [profileId]: "Error" }));
    }
  };

  const submitAuth = async (password: string) => {
      if (!authPrompt) return;
      try {
          await api.submitPassword(authPrompt.id, password);
          setAuthPrompt(null);
      } catch (e) {
          console.error("Failed to submit password:", e);
      }
  };

  const cancelAuth = async () => {
      if (!authPrompt) return;
      // If user cancels, we should probably stop the tunnel attempt?
      await stop(authPrompt.id); 
      setAuthPrompt(null);
  };

  return { activeTunnels, start, stop, authPrompt, submitAuth, cancelAuth };
}
