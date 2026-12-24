const AGE_GROUPS = Object.freeze([
  { id: "child", title: "کودک", range: "۶ تا ۱۱ سال", note: "با همراهی والد یا سرپرست قانونی" },
  { id: "adolescent", title: "نوجوان", range: "۱۲ تا ۱۷ سال", note: "با رعایت رضایت و الزامات مربوط به افراد زیر سن قانونی" },
  { id: "adult", title: "بزرگسال", range: "۱۸ تا ۶۴ سال", note: "نسخه بزرگسال" },
  { id: "older_adult", title: "سالمند", range: "۶۵ سال به بالا", note: "با امکان تنظیم راحتی و دسترس‌پذیری" }
]);

/**
 * Collects only a broad age band, not date of birth.
 * This is a demographic context field, not a validated age norm.
 */
export function showAgeGroupGate() {
  return new Promise((resolve) => {
    const overlay = document.createElement("div");
    overlay.id = "pg-age-group";
    Object.assign(overlay.style, {
      position: "fixed", inset: "0", zIndex: "20500", display: "grid",
      placeItems: "center", padding: "20px", background: "rgba(3,5,8,.94)",
      direction: "rtl", fontFamily: "Tahoma,Arial,sans-serif", color: "#fff"
    });
    const card = document.createElement("section");
    Object.assign(card.style, {
      width: "min(520px,94vw)", padding: "24px", border: "1px solid rgba(255,255,255,.16)",
      borderRadius: "18px", background: "#0c121b", boxShadow: "0 20px 60px rgba(0,0,0,.45)"
    });
    const heading = document.createElement("h2");
    heading.textContent = "گروه سنی مراجع";
    Object.assign(heading.style, { margin: "0 0 8px", fontSize: "20px" });
    const intro = document.createElement("p");
    intro.textContent = "برای انتخاب نسخه مناسب بازی، فقط گروه سنی را مشخص کنید؛ تاریخ تولد دریافت نمی‌شود.";
    Object.assign(intro.style, { fontSize: "13px", lineHeight: "1.9", color: "#cbd5df" });
    const choices = document.createElement("div");
    Object.assign(choices.style, { display: "grid", gap: "10px", marginTop: "16px" });
    AGE_GROUPS.forEach((group) => {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.ageGroup = group.id;
      button.innerHTML = "";
      const title = document.createElement("strong");
      title.textContent = group.title + " · " + group.range;
      const note = document.createElement("span");
      note.textContent = group.note;
      Object.assign(button.style, {
        display: "grid", gap: "5px", textAlign: "right", padding: "13px 15px",
        border: "1px solid #526071", borderRadius: "12px", background: "#182330",
        color: "#fff", font: "inherit", cursor: "pointer"
      });
      Object.assign(note.style, { fontSize: "11px", color: "#b8c4d1" });
      button.append(title, note);
      button.addEventListener("click", () => {
        overlay.remove();
        resolve(group.id);
      });
      choices.append(button);
    });
    card.append(heading, intro, choices);
    overlay.append(card);
    document.body.append(overlay);
  });
}
