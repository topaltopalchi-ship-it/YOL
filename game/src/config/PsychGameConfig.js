const env = import.meta.env || {};

export const PsychGameConfig = Object.freeze({
  mode: String(env.VITE_PSYCHGAME_MODE || "specialist").toLowerCase(),
  dataCollectionEnabled: String(env.VITE_DATA_COLLECTION_ENABLED ?? "true").toLowerCase() === "true",
  // Remote transfer stays opt-in and requires an explicitly configured API URL.
  dataUploadEnabled: String(env.VITE_DATA_UPLOAD_ENABLED ?? "false").toLowerCase() === "true",
  apiUrl: String(env.VITE_API_URL || "").trim().replace(/\\/+$/, ""),
  authorToken: String(env.VITE_AUTHOR_TOKEN || "")
});
