import { useState, useEffect, useCallback } from "react";
import * as api from "../api/tunnels";
import { TunnelProfile } from "../types";

export function useProfiles() {
  const [profiles, setProfiles] = useState<TunnelProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchProfiles = useCallback(async () => {
    try {
      setLoading(true);
      const data = await api.fetchProfiles();
      console.log("Fetched profiles:", data);
      setProfiles(data);
      setError(null);
    } catch (err) {
      console.error("Failed to fetch profiles:", err);
      setError(String(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProfiles();
  }, [fetchProfiles]);

  const saveProfile = async (profile: TunnelProfile) => {
    try {
      await api.saveProfile(profile);
      await fetchProfiles();
    } catch (err) {
      console.error("Failed to save profile:", err);
      setError(String(err));
      throw err;
    }
  };

  const deleteProfile = async (id: string) => {
    try {
      await api.deleteProfile(id);
      await fetchProfiles();
    } catch (err) {
      console.error("Failed to delete profile:", err);
      setError(String(err));
      throw err;
    }
  };

  return {
    profiles,
    loading,
    error,
    fetchProfiles,
    saveProfile,
    deleteProfile,
  };
}
