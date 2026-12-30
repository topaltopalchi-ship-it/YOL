const env = import.meta.env || {};

const offlineAndroidBuild = String(env.VITE_YOL_OFFLINE_ANDROID || "").toLowerCase() === "true";
const apiUrl = offlineAndroidBuild ? "" : String(env.VITE_API_URL || "").trim();
let normalizedApiUrl = apiUrl;
while (normalizedApiUrl.endsWith("/")) {
  normalizedApiUrl = normalizedApiUrl.slice(0, -1);
}

export const PsychGameConfig = Object.freeze({
  mode: String(env.VITE_PSYCHGAME_MODE || "specialist").toLowerCase(),
  dataCollectionEnabled: String(env.VITE_DATA_COLLECTION_ENABLED ?? "true").toLowerCase() === "true",
  // Remote transfer stays opt-in and requires an explicitly configured API URL.
  dataUploadEnabled: !offlineAndroidBuild && String(env.VITE_DATA_UPLOAD_ENABLED ?? "false").toLowerCase() === "true",
  apiUrl: normalizedApiUrl,
  authorToken: offlineAndroidBuild ? "" : String(env.VITE_AUTHOR_TOKEN || "")
});
