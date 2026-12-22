export class SpecialistReport {
  static build(sessionData) {
    const events = Array.isArray(sessionData?.events) ? sessionData.events : [];
    const byType = {};
    const rooms = {};
    const path = [];
    const timeline = [];
    const roomEntries = {};
    const roomExits = {};
    const lookStats = {};
    const interactionStats = {};

    const inferRoomId = (event) => {
      if (event?.roomId) return event.roomId;
      const match = String(event?.type || "").match(/^ROOM_(\d{2})(?:_|$)/);
      return match ? `ROOM_${match[1]}` : null;
    };

    const ensureRoom = (roomId) => {
      if (!rooms[roomId]) {
        rooms[roomId] = {
          events: 0, completed: 0, interactions: 0, failures: 0,
          decisions: 0, inspections: 0, switches: 0,
          firstChoice: null, lastChoice: null, durationMs: null
        };
      }
      return rooms[roomId];
    };

    const ensureLook = (roomId, objectId) => {
      const key = `${roomId || "UNKNOWN"}::${objectId || "UNKNOWN"}`;
      if (!lookStats[key]) {
        lookStats[key] = { roomId, objectId, looks: 0, totalLookMs: 0, maxLookMs: 0, lastLookMs: null };
      }
      return lookStats[key];
    };

    for (const event of events) {
      const type = event?.type || "UNKNOWN";
      byType[type] = (byType[type] || 0) + 1;
      const roomId = inferRoomId(event);

      if (roomId) {
        const room = ensureRoom(roomId);
        room.events++;
        if (type === "ROOM_ENTER") {
          if (!Number.isFinite(roomEntries[roomId])) roomEntries[roomId] = event.elapsedMs ?? null;
          if (!path.includes(roomId)) path.push(roomId);
        }
        if (type === "ROOM_COMPLETED") {
          room.completed++;
          roomExits[roomId] = event.elapsedMs ?? null;
        }
        if (type === "OBJECT_INTERACTION") {
          room.interactions++;
          const key = `${roomId}::${event.objectId || "UNKNOWN"}`;
          if (!interactionStats[key]) interactionStats[key] = { roomId, objectId: event.objectId || null, attempts: 0 };
          interactionStats[key].attempts += 1;
        }
        if (type === "FAILURE") room.failures++;
        if (type.includes("CHOICE") || type.includes("EXIT_CHECKED")) {
          room.decisions++;
          room.lastChoice = event.choice ?? event.path ?? event.firstChoice ?? event.lastChoice ?? room.lastChoice;
          if (!room.firstChoice) room.firstChoice = event.firstChoice ?? event.path ?? event.choice ?? null;
        }
        if (type.includes("INSPECTED") || type.includes("CHECKED")) room.inspections++;
        room.switches += Number(event.choiceSwitches || 0) + Number(event.switchCount || 0);
      }

      if (type === "OBJECT_LOOK_END") {
        const stat = ensureLook(roomId, event.objectId);
        const duration = Number(event.durationMs) || 0;
        stat.looks++;
        stat.totalLookMs += duration;
        stat.maxLookMs = Math.max(stat.maxLookMs, duration);
        stat.lastLookMs = duration;
      }

      if (timeline.length < 500) {
        timeline.push({
          index: event.eventIndex ?? timeline.length,
          type, roomId,
          elapsedMs: Number.isFinite(event.elapsedMs) ? event.elapsedMs : null,
          timestamp: event.timestamp ?? null,
          objectId: event.objectId ?? null,
          choice: event.choice ?? event.path ?? null,
          durationMs: event.durationMs ?? null,
          attempt: event.attempt ?? null
        });
      }
    }

    for (const roomId of Object.keys(rooms)) {
      const start = roomEntries[roomId];
      const end = roomExits[roomId];
      if (Number.isFinite(start) && Number.isFinite(end) && end >= start) rooms[roomId].durationMs = end - start;
    }

    const lookSummary = Object.values(lookStats).map(stat => ({
      ...stat,
      averageLookMs: stat.looks ? Math.round(stat.totalLookMs / stat.looks) : 0
    }));
    const repeatedInteractions = Object.values(interactionStats).filter(stat => stat.attempts > 1).sort((a,b) => b.attempts - a.attempts);
    const decisionEvents = events.filter(event =>
      String(event?.type || "").includes("CHOICE") || String(event?.type || "").includes("EXIT_CHECKED")
    );
    const roomDurations = Object.fromEntries(Object.entries(rooms).map(([id, room]) => [id, room.durationMs]));
    const completedRooms = Object.entries(rooms).filter(([, room]) => room.completed > 0).map(([id]) => id);
    const lastEvent = events[events.length - 1];
    const firstDecision = decisionEvents[0];
    const expectedRooms = ["ROOM_01", "ROOM_02", "ROOM_03", "ROOM_04", "ROOM_05", "ROOM_06", "ROOM_07", "ROOM_08"];
    const observedRooms = expectedRooms.filter((roomId) => rooms[roomId]);
    const missingRooms = expectedRooms.filter((roomId) => !rooms[roomId]);
    const dataQuality = {
      expectedRooms,
      observedRooms,
      missingRooms,
      completeRoomCount: completedRooms.length,
      eventCount: events.length,
      hasDecisionLatency: events.some((event) => Number.isFinite(event?.reactionTimeMs)),
      hasRoomDurations: observedRooms.filter((roomId) => Number.isFinite(rooms[roomId]?.durationMs)).length,
      note: missingRooms.length
        ? "این گزارش بر اساس اتاق‌ها و رویدادهای ثبت‌شده تهیه شده است؛ برای اتاق یا شاخص ثبت‌نشده، نتیجه‌ای استنباط نشده است."
        : "پوشش رویدادهای اتاق‌های ۰۱ تا ۰۸ در این جلسه ثبت شده است."
    };
    const latestEventOfType = (type, roomId) => {
      for (let i = events.length - 1; i >= 0; i--) {
        const event = events[i];
        if (event?.type === type && (!roomId || inferRoomId(event) === roomId)) return event;
      }
      return null;
    };


    const specialistReportFa = {
      schemaVersion: 1,
      language: "fa-IR",
      title: "گزارش رفتاری بازی برای متخصص",
      scope: "توصیف رفتارهای مشاهده‌شده در بازی برای استفاده متخصص؛ بدون تشخیص بالینی.",
      methodology: "این گزارش بر پایه شاخص‌های رفتاری ثبت‌شده در روند بازی تهیه شده است و تشخیص بالینی یا نتیجه‌گیری قطعی درباره وضعیت روان‌شناختی بازیکن نیست.",
      session: {
        playerCode: sessionData?.playerCode ?? null,
        sessionId: sessionData?.sessionId ?? null,
        تعداد_رویدادها: events.length,
        مدت_جلسه_میلی_ثانیه: Number.isFinite(lastEvent?.elapsedMs) ? lastEvent.elapsedMs : null,
        تعداد_تصمیم‌ها: decisionEvents.length,
        زمان_تا_اولین_تصمیم_میلی_ثانیه: Number.isFinite(firstDecision?.elapsedMs) ? firstDecision.elapsedMs : null
      },
      مسیر_اتاق‌ها: path,
      اتاق‌های_تکمیل‌شده: completedRooms,
      کیفیت_داده: dataQuality,
      خلاصه_اتاق‌ها: {
        ROOM_01: {
          عنوان: "اتاق ۰۱",
          مدت_حضور_میلی_ثانیه: rooms.ROOM_01?.durationMs ?? null,
          فشردن_دکمه_قرمز: sessionData?.analysis?.phase1Profile?.observed?.room01?.redButtonPresses ?? 0,
          تلاش_مجدد_پس_از_شکست: sessionData?.analysis?.phase1Profile?.observed?.room01?.retriesAfterFailure ?? 0,
          تعامل_با_اشیا: sessionData?.analysis?.phase1Profile?.observed?.room01?.objectInteractions ?? 0,
          زمان_واکنش_اولین_تصمیم_میلی_ثانیه: sessionData?.analysis?.phase1Profile?.observed?.room01?.firstDecisionReactionTimeMs ?? null
        },
        ROOM_02: {
          عنوان: "اتاق ۰۲",
          مدت_حضور_میلی_ثانیه: rooms.ROOM_02?.durationMs ?? null,
          تعداد_انتخاب_مسیر: sessionData?.analysis?.phase1Profile?.observed?.room02?.pathChoices ?? 0,
          تعداد_مسیر_منحصربه‌فرد: sessionData?.analysis?.phase1Profile?.observed?.room02?.uniquePaths ?? 0,
          تغییر_مسیر: sessionData?.analysis?.phase1Profile?.observed?.room02?.pathSwitches ?? 0,
          رویدادهای_بی‌کاری: sessionData?.analysis?.phase1Profile?.observed?.room02?.idleEvents ?? 0,
          زمان_واکنش_اولین_انتخاب_میلی_ثانیه: sessionData?.analysis?.phase1Profile?.observed?.room02?.firstPathReactionTimeMs ?? null
        },
        ROOM_03: {
          عنوان: "اتاق ۰۳",
          مدت_حضور_میلی_ثانیه: rooms.ROOM_03?.durationMs ?? null,
          بررسی_های_انتظار: sessionData?.analysis?.phase1Profile?.observed?.room03?.waitingChecks ?? 0,
          پاسخ_های_حافظه: sessionData?.analysis?.phase1Profile?.observed?.room03?.memoryResponses ?? 0,
          زمان_واکنش_اولین_بررسی_انتظار_میلی_ثانیه: sessionData?.analysis?.phase1Profile?.observed?.room03?.firstWaitingReactionTimeMs ?? null
        },
        ROOM_04: {
          عنوان: "اتاق ۰۴",
          مدت_حضور_میلی_ثانیه: rooms.ROOM_04?.durationMs ?? null,
          رویدادهای_حرکتی: byType.ROOM_04_MOVEMENT || 0,
          بررسی_نشانه: byType.ROOM_04_MARK_INSPECTED || 0,
          جابه‌جایی_حافظه: byType.ROOM_04_MEMORY_SHIFT || 0,
          اختلال_حلقه: byType.ROOM_04_LOOP_GLITCH || 0,
          تعداد_عقب‌نشینی: latestEventOfType("ROOM_04_MEMORY_SHIFT", "ROOM_04")?.retreatCount ?? null,
          بیشترین_عمق_ثبت‌شده: latestEventOfType("ROOM_04_MARK_INSPECTED", "ROOM_04")?.maxDepth ?? null,
          اکتشاف_فراتر_از_عمق_۶: latestEventOfType("ROOM_04_MARK_INSPECTED", "ROOM_04")?.explored ?? null
        },
        ROOM_05: {
          عنوان: "اتاق ۰۵",
          مدت_حضور_میلی_ثانیه: rooms.ROOM_05?.durationMs ?? null,
          بررسی_آینه: byType.ROOM_05_MIRROR_INSPECTED || 0,
          اختلال_بازتاب: byType.ROOM_05_REFLECTION_GLITCH || 0,
          تصمیم: byType.ROOM_05_CHOICE || 0,
          انتخاب_اولیه: latestEventOfType("ROOM_05_CHOICE", "ROOM_05")?.firstMirror ?? null,
          بررسی_تکراری_آینه: latestEventOfType("ROOM_05_CHOICE", "ROOM_05")?.repeatedMirrorChecks ?? null,
          تعداد_اختلال: latestEventOfType("ROOM_05_CHOICE", "ROOM_05")?.glitchCount ?? null
        },
        ROOM_06: {
          عنوان: "اتاق ۰۶",
          مدت_حضور_میلی_ثانیه: rooms.ROOM_06?.durationMs ?? null,
          بررسی_ضبط: byType.ROOM_06_RECORDING_CHECKED || 0,
          رویداد_نجوا: byType.ROOM_06_WHISPER_EVENT || 0,
          اعوجاج_سیگنال: byType.ROOM_06_SIGNAL_DISTORTION || 0,
          پروفایل_اعتماد: byType.ROOM_06_TRUST_PROFILE || 0,
          انتخاب_اولیه: latestEventOfType("ROOM_06_EXIT_CHECKED", "ROOM_06")?.firstChoice ?? null,
          انتخاب_نهایی: latestEventOfType("ROOM_06_EXIT_CHECKED", "ROOM_06")?.lastChoice ?? null,
          تغییر_انتخاب: latestEventOfType("ROOM_06_EXIT_CHECKED", "ROOM_06")?.switchCount ?? null,
          تعداد_بررسی: latestEventOfType("ROOM_06_EXIT_CHECKED", "ROOM_06")?.totalChecks ?? null
        },
        ROOM_07: {
          عنوان: "اتاق ۰۷",
          مدت_حضور_میلی_ثانیه: rooms.ROOM_07?.durationMs ?? null,
          انتخاب_اعتماد: byType.ROOM_07_TRUST_CHOICE || 0,
          درخواست_همراه: byType.ROOM_07_COMPANION_PROMPT || 0,
          پروفایل_اعتماد: byType.ROOM_07_TRUST_PROFILE || 0,
          انتخاب_اولیه: latestEventOfType("ROOM_07_EXIT_CHECKED", "ROOM_07")?.firstChoice ?? null,
          انتخاب_نهایی: latestEventOfType("ROOM_07_EXIT_CHECKED", "ROOM_07")?.lastChoice ?? null,
          دفعات_پیروی: latestEventOfType("ROOM_07_EXIT_CHECKED", "ROOM_07")?.followCount ?? null,
          دفعات_نادیده_گرفتن: latestEventOfType("ROOM_07_EXIT_CHECKED", "ROOM_07")?.ignoreCount ?? null,
          تغییر_انتخاب: latestEventOfType("ROOM_07_EXIT_CHECKED", "ROOM_07")?.choiceSwitches ?? null
        },
        ROOM_08: {
          عنوان: "اتاق ۰۸",
          مدت_حضور_میلی_ثانیه: rooms.ROOM_08?.durationMs ?? null,
          پروفایل_رفتاری: byType.ROOM_08_BEHAVIORAL_PROFILE || 0,
          زمینه_رفتاری: byType.ROOM_08_BEHAVIOR_CONTEXT || 0,
          پاسخ_هسته: byType.ROOM_08_CORE_RESPONSE || 0,
          بررسی_خروج: byType.ROOM_08_EXIT_CHECKED || 0,
          توالی_پایانی: byType.ROOM_08_FINAL_SEQUENCE || 0,
          تأخیر_تا_هسته_میلی_ثانیه: latestEventOfType("ROOM_08_CORE_RESPONSE", "ROOM_08")?.firstCoreDelayMs ?? null
        }
      },
      شاخص‌های_رفتاری: sessionData?.analysis ? {
        اکتشاف: sessionData.analysis.exploration === "HIGH" ? "بالا" : sessionData.analysis.exploration === "MODERATE" ? "متوسط" : sessionData.analysis.exploration === "LOW" ? "پایین" : "مشاهده‌نشده",
        ریسک‌پذیری: sessionData.analysis.riskTaking === "HIGH" ? "بالا" : sessionData.analysis.riskTaking === "MODERATE" ? "متوسط" : sessionData.analysis.riskTaking === "LOW" ? "پایین" : "مشاهده‌نشده",
        پشتکار: sessionData.analysis.persistence === "HIGH" ? "بالا" : sessionData.analysis.persistence === "MODERATE" ? "متوسط" : sessionData.analysis.persistence === "LOW" ? "پایین" : "مشاهده‌نشده",
        تغییر_راهبرد: sessionData.analysis.strategyChange === "OBSERVED" ? "مشاهده شد" : "مشاهده نشد",
        زمان_تصمیم‌گیری: sessionData.analysis.decisionLatency === "SHORT" ? "کوتاه" : sessionData.analysis.decisionLatency === "MODERATE" ? "متوسط" : sessionData.analysis.decisionLatency === "LONG" ? "طولانی" : "مشاهده‌نشد",
        کمک‌خواهی: sessionData.analysis.helpSeeking === "OBSERVED" ? "مشاهده شد" : "مشاهده نشد",
        رفتار_اتاق‌ها: sessionData.analysis.roomBehavior ?? {}
      } : null,
      برداشت_متخصص: (() => {
        const a = sessionData?.analysis || {};
        const observations = [];
        if (a.exploration === "HIGH") observations.push("تعامل با طیف گسترده‌ای از عناصر بازی مشاهده شده است.");
        else if (a.exploration === "MODERATE") observations.push("میزان تعامل با عناصر بازی در محدوده متوسط مشاهده شده است.");
        else if (a.exploration === "LOW") observations.push("تعامل ثبت‌شده با عناصر بازی محدود بوده است.");
        if (a.persistence === "HIGH") observations.push("چندین تلاش مجدد پس از شکست ثبت شده است.");
        else if (a.persistence === "MODERATE") observations.push("حداقل یک تلاش مجدد پس از شکست ثبت شده است.");
        if (a.strategyChange === "OBSERVED") observations.push("پس از یک رویداد شکست، تغییر در الگوی تعامل مشاهده شده است.");
        if (a.helpSeeking === "OBSERVED") observations.push("درخواست کمک در جریان بازی ثبت شده است.");
        if (a.decisionLatency === "SHORT") observations.push("برای نخستین تصمیم دارای زمان واکنش، تأخیر کوتاهی ثبت شده است.");
        else if (a.decisionLatency === "MODERATE") observations.push("برای نخستین تصمیم دارای زمان واکنش، تأخیر متوسط ثبت شده است.");
        else if (a.decisionLatency === "LONG") observations.push("برای نخستین تصمیم دارای زمان واکنش، تأخیر طولانی ثبت شده است.");
        if (!observations.length) observations.push("برای تولید برداشت توصیفی کافی، شاخص رفتاری قابل اتکایی در داده‌های فعلی ثبت نشده است.");
        return observations;
      })(),
      پروفایل_مرحله_اول: sessionData?.analysis?.phase1Profile ?? null,
      تحلیل_ثبت‌شده: sessionData?.analysis ?? null
    };

    const trainingResult = sessionData?.trainingResult ?? null;
    const trainingProgress = sessionData?.trainingProgress ?? null;
    const trainingAssignments = Array.isArray(trainingResult?.assignments)
      ? trainingResult.assignments
      : (Array.isArray(trainingProgress?.assignments) ? trainingProgress.assignments : []);
    const trainingLabels = {
      WAIT_TOLERANCE: "Delay and waiting tolerance",
      RESPONSE_INHIBITION: "Response inhibition",
      ATTENTION_SUSTAIN: "Sustained attention",
      DECISION_COMMITMENT: "Decision stability",
      UNCERTAINTY_TOLERANCE: "Uncertainty tolerance",
      REPETITION_REDUCTION: "Reduction of repetitive checking",
      GRADUAL_APPROACH: "Gradual approach practice",
      EMOTIONAL_PAUSE: "Pause before responding"
    };
    const trainingRoomActivity = Array.from({ length: 12 }, (_, index) => {
      const roomId = `ROOM_${String(index + 9).padStart(2, "0")}`;
      const roomEvents = events.filter(event => inferRoomId(event) === roomId);
      const completionEvents = roomEvents.filter(event =>
        event.type === "TRAINING_PHASE_ROOM_COMPLETED" ||
        event.type === "TRAINING_PHASE_COMPLETED" ||
        event.type === "ROOM_COMPLETED" ||
        (event.type === "psychgame-training-room-complete" && event.final === true)
      );
      const assigned = trainingAssignments.filter(item =>
        Number(item.roomId) === index + 9 || item.roomIds?.includes?.(index + 9)
      );
      return {
        roomId,
        eventCount: roomEvents.length,
        recordedAsCompleted: completionEvents.length > 0,
        assignedTargets: assigned.map(item => item.targetId).filter(Boolean),
        status: roomEvents.length ? (completionEvents.length ? "completed_event_recorded" : "activity_recorded_completion_not_confirmed") : "no_recorded_data"
      };
    });
    const screening = sessionData?.analysis?.indicators?.behavioralIndicators?.clinicalScreeningSupport
      || sessionData?.analysis?.behavioralIndicators?.clinicalScreeningSupport
      || sessionData?.analysis?.clinicalScreeningSupport
      || {};
    const screeningDomains = Object.entries(screening)
      .filter(([key, value]) => key !== "dataLimitations" && value && typeof value === "object")
      .map(([domain, value]) => ({
        domain,
        observedMetrics: Object.fromEntries(Object.entries(value).filter(([key, item]) =>
          key !== "interpretation" && ["string", "number", "boolean"].includes(typeof item)
        )),
        interpretation: value.interpretation || null,
        status: "descriptive_gameplay_observation_not_a_diagnosis"
      }));
    const reportEnglish = {
      schemaVersion: 1,
      language: "en-US",
      title: "YOL — Clinician Review Report",
      reportPurpose: "Descriptive review of recorded gameplay behavior and assigned practice activities. This report is not a diagnostic instrument and does not establish a psychiatric diagnosis.",
      patient: {
        patientCode: sessionData?.playerCode ?? null,
        sessionId: sessionData?.sessionId ?? null,
        sessionStart: sessionData?.sessionStart ?? null,
        reportGeneratedAt: new Date().toISOString(),
        consentRecorded: sessionData?.consent === true
      },
      assessmentPhase: {
        rooms: "01–08",
        observedRooms: observedRooms,
        missingRooms,
        behavioralSummary: sessionData?.analysis ?? null,
        screeningDomains
      },
      interventionPhase: {
        intendedRooms: "09–20",
        roomActivity: trainingRoomActivity,
        assignedExercises: trainingAssignments.map(item => ({
          targetId: item.targetId || null,
          label: trainingLabels[item.targetId] || item.targetId || "Unspecified exercise",
          level: item.level ?? null,
          attempts: item.attempts ?? 0,
          successes: item.successes ?? 0,
          failures: item.failures ?? 0,
          completed: item.completed === true,
          exhausted: item.exhausted === true,
          aborted: item.aborted === true,
          assignedBy: item.assignedBy || null,
          safeguards: item.safeguards || null
        })),
        trainingOutcome: trainingResult ? {
          status: trainingResult.status || "not_specified",
          completedAt: trainingResult.completedAt || null,
          summary: trainingResult.summary || null,
          finalActions: trainingResult.finalActions ?? null
        } : { status: "not_available", note: "No finalized training result was saved." }
      },
      progressReview: {
        baselineToPostChange: "Not calculated unless comparable baseline and post-training measures are available.",
        assignmentCompletionRate: trainingAssignments.length
          ? Math.round(trainingAssignments.filter(item => item.completed === true).length / trainingAssignments.length * 100)
          : null,
        completedAssignments: trainingAssignments.filter(item => item.completed === true).length,
        totalAssignments: trainingAssignments.length,
        interpretation: "Progress indicators describe completion and performance within YOL tasks only. They must not be interpreted as clinical improvement without independent validated outcome measures."
      },
      clinicianFormulation: {
        diagnosis: "Not determined by YOL. Requires independent clinical assessment.",
        clinicianImpression: null,
        differentialConsiderations: [],
        recommendations: "Review the observations in context, obtain clinical history, and use validated age- and language-appropriate instruments where indicated."
      },
      dataQuality: {
        eventCount: events.length,
        assessmentRoomsObserved: observedRooms,
        assessmentRoomsMissing: missingRooms,
        trainingRoomsWithRecordedActivity: trainingRoomActivity.filter(item => item.eventCount > 0).map(item => item.roomId),
        trainingRoomsWithoutRecordedData: trainingRoomActivity.filter(item => item.eventCount === 0).map(item => item.roomId),
        limitations: [
          "Gameplay behavior is context-dependent and is not equivalent to symptoms in daily life.",
          "No recorded event does not prove that a behavior was absent.",
          "Training room activity is reported only when corresponding events exist; no exercise completion is inferred from room presence alone.",
          "Clinical diagnosis and treatment decisions remain the responsibility of a qualified clinician."
        ]
      }
    };

    return {
      generatedAt: new Date().toISOString(),
      playerCode: sessionData?.playerCode ?? null,
      sessionId: sessionData?.sessionId ?? null,
      consent: sessionData?.consent === true,
      sessionStart: sessionData?.sessionStart ?? null,
      eventCount: events.length,
      events,
      sessionDurationMs: Number.isFinite(lastEvent?.elapsedMs) ? lastEvent.elapsedMs : null,
      decisionCount: decisionEvents.length,
      timeToFirstDecisionMs: Number.isFinite(firstDecision?.elapsedMs) ? firstDecision.elapsedMs : null,
      completedRooms,
      path,
      roomDurations,
      lookSummary,
      repeatedInteractions,
      timeline,
      eventTypes: byType,
      rooms,
      trainingResult,
      trainingProgress,
      reportEnglish,
      roomDetails: {
        ROOM_04: { movementEvents: byType.ROOM_04_MOVEMENT || 0, markInspections: byType.ROOM_04_MARK_INSPECTED || 0, memoryShifts: byType.ROOM_04_MEMORY_SHIFT || 0, loopGlitches: byType.ROOM_04_LOOP_GLITCH || 0 },
        ROOM_05: { mirrorInspections: byType.ROOM_05_MIRROR_INSPECTED || 0, reflectionGlitches: byType.ROOM_05_REFLECTION_GLITCH || 0, choices: byType.ROOM_05_CHOICE || 0 },
        ROOM_06: { recordingChecks: byType.ROOM_06_RECORDING_CHECKED || 0, whisperEvents: byType.ROOM_06_WHISPER_EVENT || 0, signalDistortions: byType.ROOM_06_SIGNAL_DISTORTION || 0, trustProfiles: byType.ROOM_06_TRUST_PROFILE || 0 },
        ROOM_07: { trustChoices: byType.ROOM_07_TRUST_CHOICE || 0, companionPrompts: byType.ROOM_07_COMPANION_PROMPT || 0, trustProfiles: byType.ROOM_07_TRUST_PROFILE || 0 },
        ROOM_08: { behavioralProfiles: byType.ROOM_08_BEHAVIORAL_PROFILE || 0, behaviorContexts: byType.ROOM_08_BEHAVIOR_CONTEXT || 0, coreResponses: byType.ROOM_08_CORE_RESPONSE || 0, exitChecks: byType.ROOM_08_EXIT_CHECKED || 0, finalSequences: byType.ROOM_08_FINAL_SEQUENCE || 0 }
      },
      analysis: sessionData?.analysis ?? null,
      dataQuality,
      specialistReportFa
    };
  }
}