import { BehavioralAssessmentConfig } from "../config/BehavioralAssessmentConfig.js";

/**
 * Summarizes explicitly scored assessment-task observations.
 * Scores are task-performance indicators, not personality or clinical scores.
 */
export class BehavioralAssessmentEngine {
  constructor(events = []) {
    this.events = Array.isArray(events) ? events : [];
    this.scenarios = BehavioralAssessmentConfig.assessmentRooms || [];
    this.dimensions = BehavioralAssessmentConfig.assessmentDimensions || {};
  }

  analyze() {
    const rooms = {};
    const dimensionSamples = new Map();
    let scoredEventCount = 0;

    for (const scenario of this.scenarios) {
      const roomEvents = this.events.filter(event =>
        event?.assessmentRoomId === scenario.id || event?.roomId === scenario.id
      );
      const scoredEvents = roomEvents.filter(event => {
        const rawScore = event?.assessmentScore;
        const score = typeof rawScore === "number"
          ? rawScore
          : (typeof rawScore === "string" && rawScore.trim() !== "" ? Number(rawScore) : NaN);
        return event?.type === scenario.eventType &&
          Number.isFinite(score) && score >= 0 && score <= 100;
      });
      const scores = scoredEvents.map(event => Number(event.assessmentScore));
      const score = scores.length
        ? Math.round(scores.reduce((sum, value) => sum + value, 0) / scores.length)
        : null;
      const confidence = this.confidenceFor(scores.length);
      scoredEventCount += scores.length;

      rooms[scenario.id] = {
        roomNumber: scenario.roomNumber,
        title: scenario.title,
        dimension: scenario.dimension,
        status: scores.length ? "OBSERVED" : "NOT_OBSERVED",
        score,
        scoredEventCount: scores.length,
        evidenceInspected: scoredEvents.some(event => event.evidenceInspected === true),
        choiceSwitches: scoredEvents.reduce((sum, event) => sum + (Number(event.choiceSwitches) || 0), 0),
        confidence,
        confidenceBasis: "Number of scored task events; not psychometric validation",
        evidence: scoredEvents.map(event => ({
          eventIndex: Number.isFinite(Number(event.eventIndex)) ? Number(event.eventIndex) : null,
          type: event.type,
          score: Number(event.assessmentScore),
          observation: typeof event.observation === "string" ? event.observation.slice(0, 240) : null
        }))
      };

      if (scores.length) {
        if (!dimensionSamples.has(scenario.dimension)) dimensionSamples.set(scenario.dimension, []);
        dimensionSamples.get(scenario.dimension).push({ roomId: scenario.id, score, count: scores.length });
      }
    }

    const dimensions = {};
    for (const [key, meta] of Object.entries(this.dimensions)) {
      const samples = dimensionSamples.get(key) || [];
      const score = samples.length
        ? Math.round(samples.reduce((sum, item) => sum + item.score, 0) / samples.length)
        : null;
      const count = samples.reduce((sum, item) => sum + item.count, 0);
      dimensions[key] = {
        label: meta.label,
        score,
        status: samples.length ? "OBSERVED" : "NOT_OBSERVED",
        rooms: samples.map(item => item.roomId),
        scoredEventCount: count,
        confidence: this.confidenceFor(count),
        interpretation: score === null
          ? "No scored task data was recorded for this dimension."
          : "This value summarizes recorded performance in related tasks; it does not measure a stable personality trait."
      };
    }

    const observedRooms = Object.values(rooms).filter(room => room.status === "OBSERVED").map(room => room.title);
    const missingRooms = Object.values(rooms).filter(room => room.status === "NOT_OBSERVED").map(room => room.title);

    const observedResults = Object.values(rooms).filter(room => room.status === "OBSERVED");
    const evidenceReviewedRooms = observedResults.filter(room => room.evidenceInspected).length;
    const choiceRevisionRooms = observedResults.filter(room => room.choiceSwitches > 0).length;
    const observedScores = observedResults.map(room => room.score);
    const crossRoomPatterns = {
      observedRooms: observedResults.length,
      completionRatePercent: this.scenarios.length
        ? Math.round(observedResults.length / this.scenarios.length * 100)
        : null,
      evidenceReviewedRooms,
      evidenceReviewRatePercent: observedResults.length
        ? Math.round(evidenceReviewedRooms / observedResults.length * 100)
        : null,
      choiceRevisionRooms,
      choiceRevisionRatePercent: observedResults.length
        ? Math.round(choiceRevisionRooms / observedResults.length * 100)
        : null,
      totalChoiceSwitches: observedResults.reduce((sum, room) => sum + room.choiceSwitches, 0),
      taskCompletionScoreRange: observedScores.length
        ? { min: Math.min(...observedScores), max: Math.max(...observedScores) }
        : null,
      interpretation: "Clue-review and choice-revision patterns across these 12 tasks only; not personality indicators or clinical findings."
    };

    return {
      schemaVersion: 1,
      purpose: "TASK_BEHAVIOR_DESCRIPTION_ONLY",
      scoreScale: "0-100 task-performance indicator; not a clinical or personality scale",
      scoredEventCount,
      observedRoomCount: observedRooms.length,
      expectedRoomCount: this.scenarios.length,
      observedRooms,
      missingRooms,
      rooms,
      dimensions,
      crossRoomPatterns,
      limitations: [
        "Scores are calculated only when a valid room, event, and assessmentScore are recorded.",
        "Task scores are not psychiatric diagnoses or definitive personality measurements.",
        "Confidence is based only on the number of scored events and does not replace scientific validation.",
        "Missing data does not mean a behavior or characteristic is absent."
      ]
    };
  }

  confidenceFor(sampleCount) {
    if (sampleCount >= 6) return "HIGH";
    if (sampleCount >= 3) return "MODERATE";
    if (sampleCount > 0) return "LOW";
    return "NOT_AVAILABLE";
  }
}
