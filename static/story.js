/* WHAT IF? v5 Story-to-Scene Map (Non-Human Architectural Environments + Hero Objects).
 * Authored events specify their own `anim: [env, { time, obj }]`; this map provides curated cover/path/ending fallbacks. */
window.WI_STORY = {
  career: {
    cover: ["viaduct", { time: "dawn", obj: "boarding_pass" }],
    paths: {
      A: ["terminal", { time: "day", obj: "visa_dossier" }],
      B: ["office", { time: "day", obj: "offer_letter" }],
      C: ["viaduct", { time: "dusk", obj: "dual_clock" }],
    },
  },
  startup: {
    cover: ["lab", { time: "night", obj: "runway_ledger" }],
    paths: {
      A: ["lab", { time: "night", obj: "laptop_build" }],
      B: ["studio", { time: "dusk", obj: "dual_clock" }],
      C: ["boardroom", { time: "day", obj: "term_sheet" }],
    },
  },
  masters: {
    cover: ["campus", { time: "day", obj: "admission_letter" }],
    paths: {
      A: ["campus", { time: "dawn", obj: "thesis_volume" }],
      B: ["office", { time: "day", obj: "offer_letter" }],
      C: ["studio", { time: "dusk", obj: "runway_ledger" }],
    },
  },
};
