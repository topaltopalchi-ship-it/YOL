import { ClinicalBehaviorMetrics } from "./ClinicalBehaviorMetrics.js";
export class BehaviorAnalyzer {
  constructor(events = []) {
    this.events = events;
  }

  analyze() {
    return {
      exploration: this.calculateExploration(),
      riskTaking: this.calculateRiskTaking(),
      persistence: this.calculatePersistence(),
      strategyChange: this.calculateStrategyChange(),
      decisionLatency: this.calculateDecisionLatency(),
      helpSeeking: this.calculateHelpSeeking(),
      roomBehavior: this.calculateRoomBehavior(),
      behavioralIndicators: this.calculateBehavioralIndicators(),
      clinicalBehaviorMetrics: new ClinicalBehaviorMetrics(this.events).analyze()
    };
  }

  calculateBehavioralIndicators() {
    const events = this.events;
    const count = (type) => events.filter(e => e.type === type).length;
    const sum = (field, filter = () => true) => events.reduce((n,e) => n + (filter(e) ? Number(e[field]) || 0 : 0), 0);
    const avg = (field, filter = () => true) => {
      const values = events.filter(filter).map(e => Number(e[field])).filter(Number.isFinite);
      return values.length ? Math.round(values.reduce((a,b) => a+b,0) / values.length) : null;
    };
    const repeatedChecks = events.filter(e => Number(e.attempt) > 1 || /RECHECK|REPEAT|REPEATED/i.test(String(e.type || ""))).length;
    const evidenceInspections = events.filter(e => e.type === "ROOM_EVIDENCE_INSPECTED").length;
    const evidenceRevisits = events.filter(e => e.type === "ROOM_EVIDENCE_REVISITED").length;
    const choiceSwitches = sum("choiceSwitches") + sum("switchCount");
    const backtracks = sum("retreatCount") + count("PATH_RETURN");
    const riskEvents = count("RED_BUTTON_PRESS") + events.filter(e => ["PATH_LEFT","PATH_RIGHT"].includes(e.path)).length;
    const failures = count("FAILURE");
    const retries = count("RETRY_AFTER_FAILURE");
    const blocked = events.filter(e => String(e.type || "").endsWith("_EXIT_BLOCKED")).length;
    const companionFollow = events.filter(e => e.choice === "FOLLOW_COMPANION" || e.firstChoice === "FOLLOW_COMPANION").length;
    const alone = events.filter(e => e.choice === "GO_ALONE" || e.firstChoice === "GO_ALONE").length;
    return {
      stress: { failures, blockedExits: blocked, recoveryRetries: retries, postFailureReactionMs: avg("reactionTimeMs", e => e.type === "FAILURE") },
      anxiety: { rechecks: repeatedChecks, backtracks, uncertaintyDelaysMs: avg("reactionTimeMs", e => /CHECK|INSPECT/.test(String(e.type || ""))) },
      excitement: { riskEvents, rapidDecisions: events.filter(e => Number(e.reactionTimeMs) >= 0 && Number(e.reactionTimeMs) < 2000).length },
      hesitation: { choiceSwitches, longDecisionCount: events.filter(e => Number(e.reactionTimeMs) >= 5000).length, averageDecisionMs: avg("reactionTimeMs", e => Number.isFinite(e.reactionTimeMs)) },
      compulsiveChecking: { repeatedChecks, repeatedObjectTypes: new Set(events.filter(e => Number(e.attempt) > 1).map(e => e.objectId).filter(Boolean)).size },
      impulsivity: { veryFastActions: events.filter(e => Number(e.reactionTimeMs) >= 0 && Number(e.reactionTimeMs) < 1200).length, actionWithoutInspection: count("ACTION_WITHOUT_INSPECTION") },
      attention: { missedClues: count("CLUE_MISSED"), detailInspections: count("CLUE_INSPECTED") + count("DECISION_POINT_INSPECTED") },
      suspiciousness: { sourceChecks: count("SOURCE_CHECKED") + count("CLUE_INSPECTED"), companionOverrides: alone },
      pessimism: { negativeChoices: count("NEGATIVE_OUTCOME_CHOICE"), threatChecks: count("THREAT_CHECKED") },
      trust: { companionFollow, independentOverrides: alone, choiceSwitches },
      independence: { aloneChoices: alone, selfDirectedInteractions: count("SELF_DIRECTED_SEARCH"), helpRequests: count("HELP_REQUEST") },
      persistence: { failures, retries, totalRetryBehavior: retries + count("ROOM_RETRY") },
      threatSensitivity: { threatChecks: count("THREAT_CHECKED") + count("PATH_SCARE"), blockedExits: blocked },
      frustrationTolerance: { failures, retries, recoveryAfterFailure: retries > 0 },
      intoleranceOfUncertainty: { repeatedChecks, blockedExits: blocked, longDecisionCount: events.filter(e => Number(e.reactionTimeMs) >= 5000).length },
      cognitiveFlexibility: { choiceSwitches, strategyChanges: this.calculateStrategyChange() === "OBSERVED" ? 1 : 0 },
      noveltyResponse: { exploration: this.calculateExploration(), unknownInteractions: count("UNKNOWN_OBJECT_INSPECTED") },
      evidenceReview: {
        evidenceInspections,
        evidenceRevisits,
        distinctEvidenceItems: new Set(events.filter(e => String(e.type || "").startsWith("ROOM_EVIDENCE_")).map(e => e.objectId).filter(Boolean)).size,
        interpretation: "میزان بررسی و بازبینی سرنخ‌های بازی؛ نه شاخص تشخیصی"
      },
      rewardSensitivity: { riskEvents, rewardChoices: count("REWARD_CHOICE") },
      ruleFollowing: { failures, shortcuts: count("RULE_BYPASS") },
      socialDependency: { companionFollow, helpRequests: count("HELP_REQUEST") },
      // Descriptive gameplay observations only; these are not validated symptom scores.
      clinicalScreeningSupport: {
        attentionAndActivity: {
          missedClues: count("CLUE_MISSED"),
          detailInspections: count("CLUE_INSPECTED") + count("DECISION_POINT_INSPECTED"),
          idleEvents: count("BEHAVIOR_IDLE_EVENT"),
          veryFastActions: events.filter(e => Number(e.reactionTimeMs) >= 0 && Number(e.reactionTimeMs) < 1200).length,
          movementEvents: count("ROOM_04_MOVEMENT"),
          interpretation: "رفتارهای توجه و سرعت عمل در بازی؛ برای ارزیابی ADHD کافی نیست و سابقه رشدی و عملکرد در چند محیط لازم است."
        },
        stressAndAnxietyResponse: {
          failures,
          blockedExits: blocked,
          recoveryRetries: retries,
          longDecisionCount: events.filter(e => Number(e.reactionTimeMs) >= 5000).length,
          interpretation: "پاسخ به دشواری بازی؛ معادل سنجش استرس یا اختلال اضطرابی نیست."
        },
        repetitiveCheckingAndUncertainty: {
          repeatedChecks,
          repeatedObjectTypes: new Set(events.filter(e => Number(e.attempt) > 1).map(e => e.objectId).filter(Boolean)).size,
          backtracks,
          interpretation: "تکرار بررسی در این تکلیف؛ به‌تنهایی وسواس فکری یا عملی را نشان نمی‌دهد."
        },
        avoidanceAndFear: {
          retreatEvents: backtracks,
          pathChoices: count("PATH_CHOICE"),
          threatChecks: count("THREAT_CHECKED"),
          interpretation: "برای بررسی فوبیا باید محرک مشخص و پاسخ ترس/اجتناب نسبت به همان محرک ثبت شود؛ داده فعلی برای نتیجه‌گیری کافی نیست."
        },
        moodEpisodes: {
          status: "NOT_ASSESSED",
          interpretation: "دوقطبی بودن به بررسی دوره‌های تغییر خلق، انرژی، خواب و عملکرد در طول زمان نیاز دارد؛ بازی فعلی این موارد را معتبر اندازه نمی‌گیرد."
        },
        unusualPerceptionsOrBeliefs: {
          status: "NOT_ASSESSED",
          interpretation: "شیزوفرنی یا روان‌پریشی از رفتار داخل بازی قابل تشخیص نیست؛ در صورت نگرانی، ارزیابی مستقیم متخصص لازم است."
        },
        dataLimitations: [
          "هیچ‌یک از این شاخص‌ها تشخیص یا احتمال ابتلا به اختلال نیست.",
          "زمان واکنش و انتخاب‌ها ممکن است تحت تأثیر آشنایی با بازی، سن، زبان، خستگی، دستگاه و شرایط محیطی باشند.",
          "برای غربالگری معتبر باید ابزار استاندارد مناسب سن و زبان، رضایت آگاهانه و ارزیابی متخصص به‌کار رود."
        ]
      }
    };
  }

  calculateExploration() {
    const inspectedObjects =
      new Set();

    this.events.forEach(
      (event) => {
        if (
          event.type ===
          "OBJECT_INTERACTION"
        ) {
          inspectedObjects.add(
            event.objectId
          );
        }
      }
    );

    const count =
      inspectedObjects.size;

    if (count >= 5) {
      return "HIGH";
    }

    if (count >= 3) {
      return "MODERATE";
    }

    return "LOW";
  }

  calculateRiskTaking() {
    const buttonPresses =
      this.events.filter(
        (event) =>
          event.type ===
          "RED_BUTTON_PRESS"
      );

    if (
      buttonPresses.length >= 2
    ) {
      return "HIGH";
    }

    if (
      buttonPresses.length === 1
    ) {
      return "MODERATE";
    }

    return "LOW";
  }

  calculatePersistence() {
    const retries =
      this.events.filter(
        (event) =>
          event.type ===
          "RETRY_AFTER_FAILURE"
      );

    if (retries.length >= 3) {
      return "HIGH";
    }

    if (retries.length >= 1) {
      return "MODERATE";
    }

    return "LOW";
  }

  calculateStrategyChange() {
    // Count explicit within-room switches emitted by the room systems.
    const explicitSwitches = this.events.reduce((total, event) =>
      total + Math.max(0, Number(event.choiceSwitches) || 0) +
        Math.max(0, Number(event.switchCount) || 0), 0);

    // Some rooms log each choice rather than a switch counter.
    const choiceEvents = this.events.filter(event =>
      ["PATH_CHOICE", "ROOM_05_CHOICE", "ROOM_06_TRUST_PROFILE",
        "ROOM_07_TRUST_PROFILE", "ROOM_10_DECISION"].includes(event.type) &&
      (event.path || event.choice || event.lastChoice || event.firstChoice)
    );
    const choicesByRoom = new Map();
    for (const event of choiceEvents) {
      const key = event.roomId || event.type;
      const choice = event.path || event.choice || event.lastChoice || event.firstChoice;
      if (!choicesByRoom.has(key)) choicesByRoom.set(key, new Set());
      choicesByRoom.get(key).add(choice);
    }
    const changedChoice = [...choicesByRoom.values()].some(choices => choices.size > 1);

    const firstFailure = this.events.find(event => event.type === "FAILURE");
    const laterDifferentInteraction = firstFailure && this.events.some(event =>
      event.type === "OBJECT_INTERACTION" &&
      Number.isFinite(Number(event.elapsedMs)) &&
      Number.isFinite(Number(firstFailure.elapsedMs)) &&
      Number(event.elapsedMs) > Number(firstFailure.elapsedMs) &&
      event.objectId !== firstFailure.objectId
    );

    if (explicitSwitches > 0 || changedChoice || laterDifferentInteraction) {
      return "OBSERVED";
    }
    // No logged switch is not proof that a player never changed strategy.
    return "NOT_OBSERVED";
  }

  calculateDecisionLatency() {
    const decisionTypes = /CHOICE|DECISION|BUTTON_PRESS|PATH_CHOICE|EXIT_CHECKED|WAITING_.*(INSPECTED|CHECKED)/i;
    const times = this.events
      .filter(event =>
        decisionTypes.test(String(event.type || "")) &&
        event.reactionTimeMs !== null &&
        event.reactionTimeMs !== undefined &&
        Number.isFinite(Number(event.reactionTimeMs)) &&
        Number(event.reactionTimeMs) >= 0
      )
      .map(event => Number(event.reactionTimeMs))
      .sort((a, b) => a - b);

    if (!times.length) return "NOT_OBSERVED";

    // Median is less affected by a single unusually long pause than the first event.
    const middle = Math.floor(times.length / 2);
    const median = times.length % 2
      ? times[middle]
      : (times[middle - 1] + times[middle]) / 2;

    if (median < 2000) return "SHORT";
    if (median < 5000) return "MODERATE";
    return "LONG";
  }

  calculateRoomBehavior() {
    const rooms = {};

    // Summarize observable gameplay in every release room, not just rooms 4–8.
    // These counts describe behavior in this task and are not clinical scores.
    for (let roomNumber = 1; roomNumber <= 20; roomNumber++) {
      const roomId = `ROOM_${String(roomNumber).padStart(2, "0")}`;
      const roomEvents = this.events.filter(event => event.roomId === roomId);
      if (!roomEvents.length) continue;

      const interactions = roomEvents.filter(event => event.type === "OBJECT_INTERACTION").length;
      const inspections = roomEvents.filter(event =>
        /INSPECTED|CHECKED|LOOK_START/i.test(String(event.type || ""))
      ).length;
      const switches = roomEvents.reduce(
        (sum, event) => sum + Number(event.choiceSwitches || 0) + Number(event.switchCount || 0),
        0
      );
      const retries = roomEvents.filter(event => event.type === "RETRY_AFTER_FAILURE" || event.type === "PATH_RETURN").length;
      const blockedExits = roomEvents.filter(event =>
        /EXIT_BLOCKED|KEY_ORDER_BLOCKED/.test(String(event.type || ""))
      ).length;
      const keyEvents = roomEvents.filter(event => event.type === "KEY_FOUND");
      const evidenceInspections = roomEvents.filter(event => event.type === "ROOM_EVIDENCE_INSPECTED").length;
      const evidenceRevisits = roomEvents.filter(event => event.type === "ROOM_EVIDENCE_REVISITED").length;
      const distinctEvidenceItems = new Set(roomEvents.filter(event => String(event.type || "").startsWith("ROOM_EVIDENCE_")).map(event => event.objectId).filter(Boolean)).size;
      const keyOrderErrors = roomEvents.filter(event => event.type === "ROOM_KEY_ORDER_BLOCKED").length;
      const lookDurations = roomEvents
        .filter(event => event.type === "OBJECT_LOOK_END" && Number.isFinite(Number(event.durationMs)))
        .map(event => Number(event.durationMs));
      const decisionTimes = roomEvents
        .filter(event => Number.isFinite(Number(event.reactionTimeMs)) && event.reactionTimeMs !== null)
        .map(event => Number(event.reactionTimeMs));
      const uniqueObjects = new Set(roomEvents
        .filter(event => event.type === "OBJECT_INTERACTION" || event.type === "OBJECT_LOOK_START")
        .map(event => event.objectId)
        .filter(Boolean));
      const average = values => values.length
        ? Math.round(values.reduce((sum, value) => sum + value, 0) / values.length)
        : null;

      rooms[roomId] = {
        interactions,
        distinctObjectsObserved: uniqueObjects.size,
        inspections,
        averageLookDurationMs: average(lookDurations),
        averageDecisionTimeMs: average(decisionTimes),
        switches,
        retries,
        blockedExits,
        keysFound: keyEvents.length,
        keyOrderErrors,
        evidenceInspections,
        evidenceRevisits,
        distinctEvidenceItems,
        failures: roomEvents.filter(event => event.type === "FAILURE").length,
        observedEvents: roomEvents.length,
        interpretation: "شاخص‌های توصیفیِ همین اتاق؛ بدون امتیاز یا تشخیص بالینی"
      };
    }

    return rooms;
  }

  calculateHelpSeeking() {
    const helpEvents =
      this.events.filter(
        (event) =>
          event.type ===
          "HELP_REQUEST"
      );

    if (helpEvents.length > 0) {
      return "OBSERVED";
    }

    return "NOT_OBSERVED";
  }

  buildPhase1Profile() {
    const events = this.events.filter((event) =>
      ["ROOM_01", "ROOM_02", "ROOM_03"].includes(event.roomId)
    );

    const room01 = events.filter((event) => event.roomId === "ROOM_01");
    const room02 = events.filter((event) => event.roomId === "ROOM_02");
    const room03 = events.filter((event) => event.roomId === "ROOM_03");

    const redButton = room01.find((event) => event.type === "RED_BUTTON_PRESS");
    const pathChoices = room02.filter((event) => event.type === "PATH_CHOICE");
    const uniquePaths = new Set(pathChoices.map((event) => event.path).filter(Boolean));
    const waitingChecks = room03.filter((event) =>
      ["WAITING_OBJECT_INSPECTED", "WAITING_SEAT_INSPECTED", "WAITING_EXIT_CHECKED"].includes(event.type)
    );

    return {
      source: "ROOMS_01_03",
      sessionId: this.events[0]?.sessionId || null,
      observed: {
        room01: {
          redButtonPresses: room01.filter((event) => event.type === "RED_BUTTON_PRESS").length,
          firstDecisionReactionTimeMs: redButton?.reactionTimeMs ?? null,
          retriesAfterFailure: room01.filter((event) => event.type === "RETRY_AFTER_FAILURE").length,
          objectInteractions: room01.filter((event) => event.type === "OBJECT_INTERACTION").length
        },
        room02: {
          pathChoices: pathChoices.length,
          uniquePaths: uniquePaths.size,
          pathSwitches: Math.max(0, uniquePaths.size - 1),
          firstPathReactionTimeMs: pathChoices[0]?.reactionTimeMs ?? null,
          idleEvents: room02.filter((event) => event.type === "BEHAVIOR_IDLE_EVENT").length
        },
        room03: {
          waitingChecks: waitingChecks.length,
          firstWaitingReactionTimeMs: waitingChecks[0]?.reactionTimeMs ?? null,
          memoryResponses: room03.filter((event) => event.type === "ROOM_03_MEMORY_RESPONSE").length
        }
      }
    };
  }

  getReport() {
    const analysis =
      this.analyze();

    return {
      generatedAt:
        new Date().toISOString(),

      methodology:
        "Gameplay behavior indicators; not a clinical diagnosis.",

      indicators:
        analysis,

      phase1Profile:
        this.buildPhase1Profile()
    };
  }
}
