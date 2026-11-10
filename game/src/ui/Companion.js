// Companion UI and dialogue are intentionally disabled.
// Keep this compatibility class so existing room and interaction code continues
// to run without showing an avatar, text panel, or speaking voice.
export class Companion {
  constructor(tracker = null, audioManager = null) {
    this.tracker = tracker;
    this.audioManager = audioManager;
    this.disabled = true;
  }

  say() {}
  observe() {}
  createUI() {}
  installVoiceUnlock() {}
  destroy() {}
}
