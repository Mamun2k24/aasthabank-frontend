import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import axios from "axios";

const API = String(import.meta.env.VITE_APP_SERVER_URL || "http://localhost:5000")
  .replace(/\/+$/, "");
const QUERY_KEY = ["general-settings"];
const TYPES = new Set(["header", "footer", "dashboard", "favicon"]);

const authHeaders = () => ({
  Authorization: `Bearer ${localStorage.getItem("token") || ""}`,
});

// Resolve /uploads/... against the backend, not the Vite frontend.
export function resolveLogoUrl(value) {
  if (typeof value !== "string" || !value.trim()) return "";
  const url = value.trim();
  if (/^https?:\/\//i.test(url)) return url;
  if (url.startsWith("/uploads/")) return API + url;
  if (url.startsWith("uploads/")) return API + "/" + url;
  return "";
}

// Preserve the existing bundled logo if the server image is missing.
export function useLogoSource(value, fallback = "") {
  const primary = resolveLogoUrl(value);
  const [failedUrl, setFailedUrl] = useState("");
  const src = primary && primary !== failedUrl ? primary : fallback;

  return {
    src,
    onError: () => {
      if (src === primary && src) setFailedUrl(primary);
    },
  };
}

export default function useGeneralSettings() {
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: QUERY_KEY,
    queryFn: async () => {
      const res = await axios.get(`${API}/api/settings/general`);
      return res.data?.data || {};
    },
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 30,
    // Pick up changes made from a separate browser tab when it receives focus.
    refetchOnWindowFocus: "always",
    retry: 1,
  });

  const refresh = (result) => {
    if (result?.data?._id) qc.setQueryData(QUERY_KEY, result.data);
    return qc.invalidateQueries({ queryKey: QUERY_KEY });
  };

  const updateGeneralSettings = useMutation({
    mutationFn: async (payload) => {
      const res = await axios.put(
        `${API}/api/admin/settings/general`, payload, { headers: authHeaders() }
      );
      return res.data;
    },
    onSuccess: refresh,
  });

  const uploadLogo = useMutation({
    mutationFn: async (payload) => {
      // Support older callers that send FormData directly.
      const legacy = payload instanceof FormData;
      const type = legacy ? "header" : payload?.type;
      if (!TYPES.has(type)) throw new Error("Invalid logo type.");

      const formData = legacy ? payload : new FormData();
      if (!legacy) formData.append("logo", payload.file);
      // Axios supplies the correct multipart boundary automatically.
      const res = await axios.post(
        `${API}/api/admin/settings/general/logo/${type}`,
        formData, { headers: authHeaders() }
      );
      return res.data;
    },
    onSuccess: refresh,
  });

  const deleteLogo = useMutation({
    mutationFn: async (type = "header") => {
      const logoType = type || "header";
      if (!TYPES.has(logoType)) throw new Error("Invalid logo type.");
      const res = await axios.delete(
        `${API}/api/admin/settings/general/logo/${logoType}`,
        { headers: authHeaders() }
      );
      return res.data;
    },
    onSuccess: refresh,
  });

  return { ...query, updateGeneralSettings, uploadLogo, deleteLogo };
}
