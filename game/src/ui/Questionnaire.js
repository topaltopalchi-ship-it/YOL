function screen(lines, buttons) {
  const overlay = document.createElement("div");
  overlay.id = "pg-questionnaire";
  overlay.style.cssText = "position:fixed;inset:0;z-index:22000;overflow:auto;display:flex;padding:20px;background:#05080d;color:#fff;direction:rtl;font-family:Tahoma,Arial,sans-serif;text-align:center";
  const card = document.createElement("section");
  card.style.cssText = "margin:auto;width:min(460px,100%);display:flex;flex-direction:column;gap:10px;line-height:2";
  for (const line of lines) {
    const p = document.createElement("p");
    p.textContent = line;
    card.append(p);
  }
  for (const [label, onClick] of buttons) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    button.style.cssText = "padding:12px;border:1px solid #526071;border-radius:10px;background:#182330;color:#fff;font:inherit;cursor:pointer";
    button.addEventListener("click", () => { overlay.remove(); onClick(); }, { once: true });
    card.append(button);
  }
  overlay.append(card);
  document.body.appendChild(overlay);
}

// Shows one item per screen. Answers are logged as self-report; the patient sees no score.
export function runQuestionnaire(scale, tracker, { onDone, onRisk, onSpecialist }) {
  let index = 0;
  const next = () => {
    const item = scale.items[index];
    if (!item) return onDone();
    const answer = (value) => {
      const base = { scaleId: scale.id, itemId: item.id, itemText: item.text, value, responseType: "self_report" };
      tracker.log("QUESTIONNAIRE_RESPONSE", base);
      if (item.risk && value === null) tracker.log("RISK_ITEM_UNANSWERED", base);
      if (item.risk && value > 0) {
        tracker.log("RISK_FLAG", base);
        screen([
          "همین حالا به یکی از کادر درمان یا فردی که کنارت است خبر بده.",
          "اگر در خطر هستی، با اورژانس ۱۱۵ یا اورژانس اجتماعی ۱۲۳ تماس بگیر. مشاوره بهزیستی: ۱۴۸۰.",
          "تنها نمان. بازی متوقف شد. پاسخ‌ها به‌صورت زنده پایش نمی‌شوند."
        ], [["ورود متخصص", onSpecialist]]);
        return onRisk();
      }
      index += 1;
      next();
    };
    screen(
      [scale.intro, item.text],
      [...scale.options.map(([label, value]) => [label, () => answer(value)]), ["ترجیح می‌دهم پاسخ ندهم", () => answer(null)]]
    );
  };
  next();
}
