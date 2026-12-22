/**
 * Adult (18–65) YOL assessment blueprint.
 * Tasks are experimental gameplay observations, not validated clinical tests.
 * Do not derive diagnoses or clinical cut-offs from these tasks.
 */
export const ADULT_ASSESSMENT_VERSION = "adult-18-65-v1";

const task = (id, title, domain, modality, trials, metrics, safeguards = []) => ({
  id, title, domain, modality, trials, metrics, safeguards
});

export const ADULT_ASSESSMENT_ROOMS = Object.freeze({
  1: { title: "Response inhibition and action pacing", tasks: [
    task("R01_GO_NO_GO", "Go / No-Go", "response_inhibition", "visual_motor", 40, ["commission_errors","omission_errors","correct_reaction_time_ms","reaction_time_variability"], ["Balance go/no-go frequencies; practice block before scored trials."]),
    task("R01_REWARD_CHOICE", "Immediate versus delayed reward", "reward_choice", "decision", 12, ["choice_by_delay","choice_consistency","response_time_ms"], ["Use hypothetical in-game rewards only; do not infer impulsivity from one choice."]),
    task("R01_WARNING_CHECK", "Warning before reward", "information_sampling", "decision", 12, ["warning_seen","warning_opened","choice_after_warning"], ["Record whether the warning was actually displayed and readable."])
  ]},
  2: { title: "Decision revision and cognitive flexibility", tasks: [
    task("R02_BRANCHING_PATH", "Evidence-based route choice", "decision_making", "navigation", 8, ["initial_choice","evidence_views","final_choice","choice_revision"]),
    task("R02_REVERSAL", "Reversal learning", "cognitive_flexibility", "rule_switch", 24, ["perseverative_errors","switch_cost_ms","trials_to_new_rule"]),
    task("R02_NEW_CLUE", "Update after new evidence", "belief_updating", "decision", 8, ["revision_after_evidence","evidence_considered","confidence_change"])
  ]},
  3: { title: "Sustained attention and ambiguity", tasks: [
    task("R03_INCOMPLETE_MESSAGE", "Resolve an incomplete message", "uncertainty_management", "information_search", 8, ["information_requests","premature_choices","time_to_decision"]),
    task("R03_VISUAL_SEARCH", "Target search in a busy scene", "selective_attention", "visual_search", 30, ["hits","misses","false_alarms","search_time_ms"]),
    task("R03_PERSISTENCE", "Continue or leave a multi-step task", "task_persistence", "navigation", 3, ["steps_completed","pauses","voluntary_exit"])
  ]},
  4: { title: "Working memory and instruction retention", tasks: [
    task("R04_SEQUENCE", "Remember a symbol sequence", "working_memory", "sequence", 12, ["span_reached","order_errors","recalled_items"]),
    task("R04_TRACKING", "Track a moving target", "visual_attention", "tracking", 20, ["target_accuracy","lost_target_count","tracking_latency_ms"]),
    task("R04_MULTISTEP", "Follow a multi-step route instruction", "instruction_memory", "navigation", 6, ["steps_correct","sequence_errors","instruction_replays"])
  ]},
  5: { title: "Rechecking and evidence sufficiency", tasks: [
    task("R05_DIFFERENCE", "Find meaningful differences", "visual_discrimination", "visual_search", 12, ["correct_differences","false_differences","time_ms"]),
    task("R05_RECHECK", "Review a completed choice", "rechecking_behavior", "decision", 8, ["rechecks","rechecks_after_new_evidence","rechecks_without_new_evidence"]),
    task("R05_STOP_RULE", "Decide when evidence is sufficient", "decision_termination", "decision", 8, ["decision_changes","information_sampled","confidence_at_stop"])
  ]},
  6: { title: "Evidence evaluation and belief updating", tasks: [
    task("R06_CONFLICTING_EVIDENCE", "Compare conflicting clues", "reasoning", "evidence_review", 8, ["supporting_clues_used","contradictory_clues_used","conclusion"]),
    task("R06_SOURCE_CHECK", "Check information sources", "source_evaluation", "decision", 8, ["sources_opened","source_cross_checks","unverified_acceptance"]),
    task("R06_UPDATE", "Revise an interpretation after a new clue", "belief_updating", "decision", 8, ["revision_direction","revision_latency_ms","confidence_delta"])
  ]},
  7: { title: "Social information and independent judgment", tasks: [
    task("R07_ADVICE", "Evaluate a companion's advice", "social_decision", "social_choice", 10, ["advice_accepted","advice_verified","independent_choice"]),
    task("R07_HELP_SEEKING", "Optional help-seeking task", "help_seeking", "interaction", 6, ["help_requests","time_before_help","completion_with_help"]),
    task("R07_CONFLICT", "Resolve disagreement between sources", "source_evaluation", "decision", 8, ["source_comparison","final_choice","confidence"])
  ]},
  8: { title: "Response to setbacks and recovery", tasks: [
    task("R08_CORRECTABLE_ERROR", "Recover from a correctable error", "error_recovery", "problem_solving", 6, ["recovery_latency_ms","correction_success","strategy_change"]),
    task("R08_RETRY_CHOICE", "Choose a next step after a setback", "persistence", "decision", 6, ["retry","break_choice","help_choice","task_abandonment"]),
    task("R08_ALTERNATE_ROUTE", "Find an alternative strategy", "cognitive_flexibility", "navigation", 4, ["alternative_found","attempts","time_to_alternative"])
  ]},
  9: { title: "Sustained attention", tasks: [
    task("R09_CONTINUOUS_PERFORMANCE", "Continuous target detection", "sustained_attention", "visual_go_no_go", 60, ["hits","omissions","commissions","reaction_time_trend","reaction_time_variability"]),
    task("R09_TARGET_TRACK", "Track a target among distractors", "selective_attention", "tracking", 20, ["tracking_accuracy","target_loss","recovery_time_ms"]),
    task("R09_TIME_ON_TASK", "Compare early and late task blocks", "attention_stability", "visual_search", 4, ["block_accuracy","block_latency","within_task_change"])
  ]},
  10: { title: "Set shifting and rule learning", tasks: [
    task("R10_COLOR_SHAPE", "Sort by color then shape", "set_shifting", "sorting", 30, ["rule_errors","perseverative_errors","switch_cost_ms"]),
    task("R10_RULE_DISCOVERY", "Infer a changing rule", "rule_learning", "feedback_learning", 24, ["trials_to_criterion","feedback_use","rule_errors"]),
    task("R10_SWITCH_BACK", "Return to a previous rule", "cognitive_flexibility", "rule_switch", 16, ["switch_back_cost_ms","carryover_errors"])
  ]},
  11: { title: "Spatial memory and navigation", tasks: [
    task("R11_ROUTE_RECALL", "Reproduce a viewed route", "spatial_memory", "navigation", 8, ["route_accuracy","wrong_turns","route_recall_latency_ms"]),
    task("R11_LANDMARKS", "Navigate using landmarks", "spatial_orientation", "navigation", 6, ["landmarks_used","navigation_errors","backtracks"]),
    task("R11_CHANGED_LANDMARK", "Adapt when a landmark moves", "spatial_updating", "navigation", 6, ["adaptation_errors","time_to_reorient_ms"])
  ]},
  12: { title: "Selective audio-visual attention", tasks: [
    task("R12_AUDIO_VISUAL_MATCH", "Match a sound and visual cue", "multisensory_attention", "audio_visual", 24, ["match_accuracy","false_alarms","omissions","reaction_time_ms"], ["Provide a silent visual-only equivalent and record audio availability."]),
    task("R12_IGNORE_DISTRACTOR", "Ignore irrelevant cues", "selective_attention", "audio_visual", 24, ["distractor_errors","target_omissions","latency_cost_ms"]),
    task("R12_MODALITY_CONTROL", "Visual-only comparison block", "attention_control", "visual", 20, ["visual_accuracy","visual_latency_ms"], ["Do not compare audio and visual blocks without accounting for sensory access."])
  ]},
  13: { title: "Complex working memory", tasks: [
    task("R13_REVERSE_SEQUENCE", "Recall a sequence in reverse", "working_memory", "sequence", 12, ["reverse_span","order_errors","intrusions"]),
    task("R13_UPDATE_SEQUENCE", "Update remembered items", "working_memory_updating", "sequence", 20, ["update_accuracy","stale_item_errors","response_latency_ms"]),
    task("R13_DUAL_RULE", "Remember items under a sorting rule", "working_memory", "sorting", 12, ["rule_accuracy","memory_accuracy","combined_task_cost"])
  ]},
  14: { title: "Decision-making under uncertainty", tasks: [
    task("R14_PROBABILITY", "Choose using displayed probabilities", "probabilistic_reasoning", "decision", 12, ["choice_consistency","probability_sensitivity","decision_latency_ms"]),
    task("R14_INFORMATION_VALUE", "Choose whether to request more information", "information_sampling", "decision", 10, ["information_requests","choice_after_information","sampling_cost"]),
    task("R14_CONFIDENCE", "Rate confidence after each decision", "metacognition", "confidence_rating", 12, ["confidence_accuracy_alignment","overconfidence","underconfidence"])
  ]},
  15: { title: "Motor response inhibition", tasks: [
    task("R15_STOP_SIGNAL", "Stop-signal movement task", "response_inhibition", "motor_stop_signal", 40, ["stop_success","go_accuracy","stop_signal_delay_ms","omissions"], ["Calibrate input latency; do not use a fixed clinical cut-off."]),
    task("R15_MOVEMENT_CUE", "Move only on a valid cue", "motor_control", "movement", 30, ["premature_moves","missed_moves","movement_latency_ms"]),
    task("R15_POST_ERROR", "Resume after a movement error", "error_monitoring", "movement", 12, ["post_error_slowing_ms","post_error_accuracy"])
  ]},
  16: { title: "Social-emotional cue interpretation", tasks: [
    task("R16_EXPRESSION_CONTEXT", "Match expressions to everyday contexts", "social_cognition", "visual_choice", 16, ["response_distribution","confidence","uncertain_responses"]),
    task("R16_CONTEXT_READING", "Interpret a brief social scenario", "social_reasoning", "scenario", 10, ["context_consistency","alternative_interpretations"]),
    task("R16_RESPONSE_OPTIONS", "Select a possible social response", "social_decision", "scenario", 10, ["response_choice","confidence","response_time_ms"])
  ]},
  17: { title: "Reward delay and choice consistency", tasks: [
    task("R17_DELAYED_REWARD", "Choose between immediate and delayed in-game rewards", "delay_discounting", "decision", 16, ["choice_by_delay","switching_point","response_time_ms"]),
    task("R17_RISK_REWARD", "Compare reward and disclosed risk", "risk_reasoning", "decision", 12, ["risk_choice","risk_information_opened","choice_consistency"]),
    task("R17_REPEATED_CHOICE", "Repeat choices with varied values", "choice_consistency", "decision", 12, ["within_person_consistency","value_sensitivity"])
  ]},
  18: { title: "Approach, avoidance and navigation", tasks: [
    task("R18_ROUTE_DIFFICULTY", "Choose between routes of differing effort", "approach_avoidance", "navigation", 8, ["route_choice","approach_latency_ms","route_switches"]),
    task("R18_NEUTRAL_OBSTACLE", "Navigate a predictable neutral obstacle", "motor_navigation", "movement", 6, ["obstacle_contacts","detours","completion_time_ms"]),
    task("R18_RETURN_OPTION", "Use an optional alternative route", "flexible_navigation", "navigation", 6, ["return_events","alternative_route_use"])
  ]},
  19: { title: "Divided attention and task switching", tasks: [
    task("R19_SINGLE_TASK_BASELINE", "Single-task baseline", "attention_control", "dual_task_control", 20, ["accuracy","latency_ms"]),
    task("R19_DUAL_TASK", "Two simple tasks presented together", "divided_attention", "dual_task", 20, ["primary_accuracy","secondary_accuracy","dual_task_cost"]),
    task("R19_TASK_SWITCH", "Alternate between two task rules", "task_switching", "rule_switch", 24, ["switch_cost_ms","switch_errors","omissions"])
  ]},
  20: { title: "Consistency, repeatability and data quality", tasks: [
    task("R20_REPEAT_SAMPLE", "Repeat selected earlier task formats", "within_session_repeatability", "repeat_assessment", 12, ["performance_difference","practice_effect_flag","latency_difference"]),
    task("R20_TRANSFER", "Apply a familiar rule with new surface features", "transfer", "rule_transfer", 12, ["transfer_accuracy","transfer_latency_ms"]),
    task("R20_SELF_REPORT", "Record fatigue, difficulty and confidence", "data_quality_context", "self_report", 1, ["fatigue_rating","difficulty_rating","confidence_rating","device_issue_flag"])
  ]}
});

export function getAdultRoomAssessment(roomNumber) {
  return ADULT_ASSESSMENT_ROOMS[Number(roomNumber)] || null;
}
