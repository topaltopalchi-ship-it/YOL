import assert from "node:assert/strict";
import fs from "node:fs";

const config = fs.readFileSync(new URL("../game/src/config/PsychGameConfig.js", import.meta.url), "utf8");
assert.match(config, /VITE_YOL_OFFLINE_ANDROID/);
assert.match(config, /offlineAndroidBuild \? ""/);
assert.match(config, /!offlineAndroidBuild &&/);
assert.match(config, /authorToken: offlineAndroidBuild \? ""/);

for (const path of [
  "../.github/workflows/android-apk.yml",
  "../.github/workflows/android-pr.yml"
]) {
  const workflow = fs.readFileSync(new URL(path, import.meta.url), "utf8");
  assert.match(workflow, /VITE_YOL_OFFLINE_ANDROID: "true"/, path);
  assert.match(workflow, /VITE_DATA_UPLOAD_ENABLED: "false"/, path);
  assert.match(workflow, /VITE_API_URL: ""/, path);
  assert.match(workflow, /VITE_AUTHOR_TOKEN: ""/, path);
  assert.match(workflow, /npm run test:android-offline-contract/, path);
}
console.log("Android offline build contract passed: remote API URL, upload and author token are disabled.");
