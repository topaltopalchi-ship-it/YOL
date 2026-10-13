const CLUES = Object.freeze({
  letter: {
    id: "letter",
    title: "نامهٔ آخر",
    initial: "نامه‌ای با جمله‌ای نیمه‌تمام پیدا می‌کنی. جوهر روی نام گیرنده پخش شده است.",
    later: "در پشت نامه، ردّی از جوهر دیده می‌شود که نشان می‌دهد بخشی از متن پیش از خشک‌شدن پاک شده است."
  },
  watch: {
    id: "watch",
    title: "ساعت متوقف‌شده",
    initial: "عقربه‌ها روی ۲:۱۷ ایستاده‌اند، اما ساعت شیشهٔ ترک‌خورده‌ای ندارد.",
    later: "گردوغبار زیر تاج ساعت دست‌نخورده است؛ زمان توقف به‌تنهایی زمان وقوع حادثه را ثابت نمی‌کند."
  },
  photograph: {
    id: "photograph",
    title: "عکس پاره‌شده",
    initial: "در نیمهٔ عکس، دو نفر کنار دری دیده می‌شوند؛ لبهٔ پارگی تازه به نظر می‌رسد.",
    later: "پشت عکس تاریخ دیگری نوشته شده است؛ ممکن است عکس به رویدادی متفاوت مربوط باشد."
  }
});

const VALID_CLUES = Object.keys(CLUES);
const VALID_HYPOTHESES = Object.freeze(["accident", "deliberate", "unknown"]);

/**
 * Pure narrative state model. Story hypotheses are constrained to the options
 * presented by the UI so malformed input cannot create untracked conclusions.
 */
export class LastLetterEncounter {
  static start() {
    return {
      schemaVersion: 1,
      caseId: "THE_LAST_LETTER",
      stage: "inspect",
      inspected: [],
      firstClue: null,
      hypothesis: null,
      revisionCount: 0,
      events: [{ type: "STORY_ENCOUNTER_STARTED", caseId: "THE_LAST_LETTER" }]
    };
  }

  static inspect(state, clueId) {
    if (!state || state.stage !== "inspect" || !VALID_CLUES.includes(clueId)) return state;
    const firstClue = state.firstClue ?? clueId;
    const isRepeat = state.inspected.includes(clueId);
    return {
      ...state,
      firstClue,
      inspected: isRepeat ? state.inspected : [...state.inspected, clueId],
      events: [...state.events, {
        type: isRepeat ? "STORY_CLUE_REVISITED" : "STORY_CLUE_INSPECTED",
        caseId: state.caseId,
        clueId,
        firstClue,
        availableClues: [...VALID_CLUES]
      }]
    };
  }

  static getClueText(clueId, stage = "initial") {
    const clue = CLUES[clueId];
    if (!clue) return null;
    return { id: clue.id, title: clue.title, text: stage === "later" ? clue.later : clue.initial };
  }

  static submitHypothesis(state, hypothesis) {
    if (!state || state.stage !== "inspect" || state.inspected.length === 0) return state;
    const value = String(hypothesis ?? "").trim();
    if (!VALID_HYPOTHESES.includes(value)) return state;
    return {
      ...state,
      stage: "reveal",
      hypothesis: value,
      events: [...state.events, {
        type: "STORY_HYPOTHESIS_SUBMITTED",
        caseId: state.caseId,
        hypothesis: value,
        firstClue: state.firstClue,
        inspectedClues: [...state.inspected],
        availableHypotheses: [...VALID_HYPOTHESES]
      }]
    };
  }

  static reviseHypothesis(state, hypothesis) {
    if (!state || state.stage !== "reveal") return state;
    const value = String(hypothesis ?? "").trim();
    if (!VALID_HYPOTHESES.includes(value) || value === state.hypothesis) return state;
    return {
      ...state,
      stage: "complete",
      revisionCount: state.revisionCount + 1,
      revisedHypothesis: value,
      events: [...state.events, {
        type: "STORY_HYPOTHESIS_REVISED",
        caseId: state.caseId,
        previousHypothesis: state.hypothesis,
        hypothesis: value,
        revisionCount: state.revisionCount + 1
      }, { type: "STORY_ENCOUNTER_COMPLETED", caseId: state.caseId }]
    };
  }

  static finishWithoutRevision(state) {
    if (!state || state.stage !== "reveal") return state;
    return {
      ...state,
      stage: "complete",
      events: [...state.events, { type: "STORY_ENCOUNTER_COMPLETED", caseId: state.caseId }]
    };
  }
}
