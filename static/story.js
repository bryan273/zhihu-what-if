/* Which 2D scene each authored moment uses. [template, params]. Custom AI cases carry their own "anim" on each event. */
window.WI_STORY = {
  career: {
    cover: ["fly", {}], paths: { A: ["fly", {}], B: ["office", {}], C: ["crossroads", { n: 2 }] },
    events: {
      a1: ["message", {}], a1_deferred: ["message", { time: "dusk", mood: "flat" }], a2: ["paperwork", {}], a2_visa: ["paperwork", { time: "dusk" }],
      a3: ["letter", {}], a3_search: ["search", {}], a4: ["newcity", {}], a4_family: ["homecall", {}], a5: ["crossroads", {}],
      st_a: ["storm", { sign: true }], b1: ["office", {}], b2: ["team", {}], b3: ["message", { time: "night" }], b4: ["study", {}],
      b5: ["crossroads", {}], st_b: ["storm", {}], c1: ["calendar", { label: "12" }], c2: ["search", { two: true }],
      c3: ["letter", { two: true }], c4: ["interview", {}], c5: ["crossroads", {}], st_c: ["letter", { good: false, time: "dusk" }],
    },
    endings: { planned: ["fly", {}], deferred: ["calendar", { label: "+1" }], growth_cost: ["newcity", { time: "dusk" }], stability: ["home", {}], options: ["crossroads", {}], mixed: ["crossroads", { time: "night" }] },
  },
  startup: {
    cover: ["launch", {}], paths: { A: ["launch", {}], B: ["night", {}], C: ["calendar", { label: "6" }] },
    events: {
      leap_a: ["idea", {}], leap_b: ["night", {}], leap_c: ["study", { time: "day" }], interviews: ["customers", {}], launch: ["launch", {}],
      cash: ["money", {}], review: ["pitch", {}], st_s1: ["storm", {}],
    },
    endings: { grounded: ["customers", {}], fragile: ["money", {}], waiting: ["calendar", { label: "?" }], sustainable: ["office", { mood: "happy" }], closed: ["home", {}], mixed: ["crossroads", {}] },
  },
  masters: {
    cover: ["graduation", {}], paths: { A: ["fly", {}], B: ["office", {}], C: ["campus", {}] },
    events: {
      letter: ["letter", {}], work_now: ["office", {}], local_wait: ["campus", {}], budget: ["money", {}], term: ["study", {}],
      opportunity: ["interview", {}], after: ["graduation", {}], st_m1: ["money", { time: "night" }],
    },
    endings: { aligned: ["graduation", {}], stretched: ["night", {}], prepared_later: ["calendar", { label: "+1" }], local_fit: ["campus", {}], tight: ["money", { down: false }], mixed: ["crossroads", {}] },
  },
};
