export const AGE_ACCESSIBILITY_PROFILE_VERSION = "1.1.0";

const PROFILES = Object.freeze({
  child: Object.freeze({ textScale: 1.18, hintMaxWidth: "90vw", interactionLabel: "کوتاه و ساده", reduceVisualClutter: true }),
  adolescent: Object.freeze({ textScale: 1.08, hintMaxWidth: "86vw", interactionLabel: "روشن و مستقیم", reduceVisualClutter: false }),
  adult: Object.freeze({ textScale: 1, hintMaxWidth: "76vw", interactionLabel: "استاندارد", reduceVisualClutter: false }),
  older_adult: Object.freeze({ textScale: 1.2, hintMaxWidth: "90vw", interactionLabel: "خوانایی بیشتر", reduceVisualClutter: true })
});

export function getAgeAccessibilityProfile(ageGroup) {
  const profile = PROFILES[ageGroup] || PROFILES.adult;
  return Object.freeze({ ...profile, ageGroup: PROFILES[ageGroup] ? ageGroup : "adult", version: AGE_ACCESSIBILITY_PROFILE_VERSION });
}
