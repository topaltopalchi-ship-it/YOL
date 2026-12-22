import { ROOM_GOLDEN_KEY_CHALLENGES } from "../config/RoomGoldenKeyChallenges.js";

/**
 * Presents one short, room-specific task before a golden key is collected.
 * Results are descriptive task observations, never clinical scores.
 */
export class RoomGoldenKeyChallenge {
  constructor(tracker, onComplete) {
    this.tracker = tracker;
    this.onComplete = onComplete;
    this.active = false;
    this.overlay = null;
    this.attempts = {};
  }

  open(roomNumber, keyNumber, objectId) {
    if (this.active || typeof document === "undefined") return false;
    const challenge = ROOM_GOLDEN_KEY_CHALLENGES[roomNumber]?.[keyNumber - 1];
    if (!challenge) return false;

    this.active = true;
    const roomId = `ROOM_${String(roomNumber).padStart(2, "0")}`;
    const attemptKey = challenge.id;
    const attempt = (this.attempts[attemptKey] || 0) + 1;
    this.attempts[attemptKey] = attempt;
    const startedAt = performance.now();

    const overlay = document.createElement("div");
    overlay.id = "pg-golden-key-challenge";
    Object.assign(overlay.style, {
      position:"fixed", inset:"0", zIndex:"25000", display:"grid",
      placeItems:"center", padding:"18px", boxSizing:"border-box",
      background:"rgba(3,7,12,.88)", direction:"rtl",
      fontFamily:"Tahoma,Arial,sans-serif"
    });
    const panel = document.createElement("section");
    Object.assign(panel.style, {
      width:"min(560px,100%)", maxHeight:"90vh", overflowY:"auto",
      boxSizing:"border-box", padding:"22px", borderRadius:"16px",
      background:"#121b27", border:"1px solid #53677e", color:"#f4f6fa",
      boxShadow:"0 18px 60px rgba(0,0,0,.45)"
    });
    const title = document.createElement("div");
    title.textContent = `معمای کلید طلایی ${keyNumber} · اتاق ${roomNumber}`;
    title.style.cssText = "font-size:18px;font-weight:700;margin-bottom:8px";
    const skill = document.createElement("div");
    skill.textContent = challenge.skill;
    skill.style.cssText = "font-size:12px;color:#b9c7d8;margin-bottom:14px";
    const prompt = document.createElement("p");
    prompt.textContent = challenge.prompt;
    prompt.style.cssText = "font-size:15px;line-height:1.9;margin:0 0 18px";
    const options = document.createElement("div");
    Object.assign(options.style,{display:"grid",gap:"10px"});
    const feedback = document.createElement("p");
    feedback.style.cssText = "font-size:13px;line-height:1.8;margin:14px 0 0;min-height:24px";
    const cancel = document.createElement("button");
    cancel.type = "button";
    cancel.textContent = "فعلاً انصراف";
    cancel.style.cssText = "width:100%;padding:10px;border:1px solid #43536a;border-radius:10px;background:transparent;color:#d3dbe5;font-size:13px;margin-top:8px";
    cancel.addEventListener("click", () => {
      this.overlay?.remove();
      this.overlay = null;
      this.active = false;
      this.tracker.log("ROOM_GOLDEN_KEY_CHALLENGE_CANCELLED", { roomId, objectId, challengeId:challenge.id, keyNumber, attempt });
    });

    const close = document.createElement("button");
    close.type = "button";
    close.textContent = "ثبت پاسخ و برداشتن کلید";
    close.disabled = true;
    close.style.cssText = "width:100%;padding:13px;border:0;border-radius:10px;background:#a8874c;color:#10151c;font-weight:700;font-size:14px;margin-top:14px;opacity:.45";
    let selectedIndex = null;

    challenge.choices.forEach((label, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = label;
      button.style.cssText = "width:100%;padding:12px;text-align:right;white-space:normal;line-height:1.7;border:1px solid #43536a;border-radius:10px;background:#1b2838;color:#f4f6fa;font-size:14px";
      button.addEventListener("click", () => {
        selectedIndex = index;
        [...options.children].forEach((item, i) => {
          item.style.borderColor = i === index ? "#d7b66e" : "#43536a";
          item.style.background = i === index ? "#35402f" : "#1b2838";
        });
        const correct = index === challenge.correctIndex;
        feedback.textContent = correct
          ? "پاسخ با راهنمای این معما سازگار است. می‌توانی کلید را برداری."
          : "پاسخت ثبت شد. بازخورد معما: " + challenge.rationale + ". می‌توانی ادامه بدهی.";
        feedback.style.color = correct ? "#b8dfbd" : "#e5cf9f";
        close.disabled = false;
        close.style.opacity = "1";
      });
      options.appendChild(button);
    });

    close.addEventListener("click", () => {
      if (selectedIndex === null) return;
      const reactionTimeMs = Math.max(0, Math.round(performance.now() - startedAt));
      const correct = selectedIndex === challenge.correctIndex;
      this.tracker.log("ROOM_GOLDEN_KEY_CHALLENGE_ANSWERED", {
        roomId, objectId, challengeId:challenge.id, keyNumber, attempt,
        skill:challenge.skill, selectedIndex, correct,
        reactionTimeMs, choiceCount:challenge.choices.length,
        scoreMeaning:"TASK_RESPONSE_ONLY"
      });
      this.overlay?.remove();
      this.overlay = null;
      this.active = false;
      this.onComplete?.(objectId, { roomId, challengeId:challenge.id, keyNumber, correct });
    });

    panel.append(title, skill, prompt, options, feedback, close, cancel);
    overlay.appendChild(panel);
    document.body.appendChild(overlay);
    this.overlay = overlay;
    this.tracker.log("ROOM_GOLDEN_KEY_CHALLENGE_PRESENTED", {
      roomId, objectId, challengeId:challenge.id, keyNumber, attempt, skill:challenge.skill
    });
    return true;
  }

  destroy() {
    this.overlay?.remove();
    this.overlay = null;
    this.active = false;
  }
}
