"""Dedicated unit tests for static/engine.js v2 probabilistic rules, hard constraints, anti-streak, and 4 replay modes."""
import json
import shutil
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent


def _run_node(js_code: str):
    r = subprocess.run(
        ["node", "-e", js_code],
        cwd=str(ROOT),
        capture_output=True,
        text=True,
        timeout=30,
    )
    assert r.returncode == 0, r.stdout + r.stderr
    return json.loads(r.stdout.strip())


@pytest.mark.skipif(shutil.which("node") is None, reason="node not installed")
def test_hard_constraints_block_impossible_outcomes():
    out = _run_node("""
    const E = require('./static/engine.js');
    const kase = {
      id: 't', indicators: [{id:'cash_runway', label:'Cash', start:20}],
      paths: [{id:'A', start_event:'e1'}],
      events: {
        e1: {
          id:'e1', chapter:'M1', title:'Gate', narrative:'test', prompt:'choose',
          choices: [{
            id:'c1', label:'Enroll', tradeoff:'cost',
            outcomes: [
              {id:'funded', title:'Funded', if:{min:{cash_runway:50}}, baseWeight:90, next:'@end'},
              {id:'gap', title:'Funding gap', baseWeight:10, next:'@end'}
            ]
          }, {id:'c2', label:'Wait', tradeoff:'time', next:'@end'}]
        }
      },
      endings: [{id:'end', title:'End', summary:'s', if:{}}]
    };
    const rLow = E.startRun(kase, 'A', {}, {seed:42});
    const dLow = E.evaluateOutcomes(kase, rLow, kase.events.e1.choices[0]).distribution;
    const rHigh = E.startRun(kase, 'A', {}, {seed:42});
    rHigh.vars.cash_runway = 70;
    const dHigh = E.evaluateOutcomes(kase, rHigh, kase.events.e1.choices[0]).distribution;
    console.log(JSON.stringify({dLow, dHigh}));
    """)
    assert [x["id"] for x in out["dLow"]] == ["gap"]
    assert out["dLow"][0]["pct"] == 100.0
    assert [x["id"] for x in out["dHigh"]] == ["funded", "gap"]
    assert abs(sum(x["pct"] for x in out["dHigh"]) - 100.0) < 0.01


@pytest.mark.skipif(shutil.which("node") is None, reason="node not installed")
def test_modifiers_shift_weights_and_anti_streak_blocks_consecutive_shocks():
    out = _run_node("""
    const E = require('./static/engine.js');
    const kase = {
      id: 't2', indicators: [{id:'skill_readiness', label:'Skill', start:30}],
      paths: [{id:'A', start_event:'e1'}],
      sharedEvents: [
        {id:'sh1', before:'e2', eventId:'shock_ev', baseChance:0.99, shock:true}
      ],
      events: {
        e1: {
          id:'e1', chapter:'M1', title:'Step 1', narrative:'t', prompt:'p',
          choices: [
            {id:'c1', label:'Try', tradeoff:'t', outcomes:[
              {id:'good', title:'Good', baseWeight:20, modifiers:[{if:{min:{skill_readiness:70}}, add:30, reason:'High skill'}], shock:true, next:'e2'},
              {id:'bad', title:'Bad', baseWeight:80, shock:true, next:'e2'}
            ]},
            {id:'c2', label:'Alt', tradeoff:'t', next:'e2'}
          ]
        },
        e2: {id:'e2', chapter:'M2', title:'Step 2', narrative:'t', prompt:'p', choices:[{id:'x1',label:'a',tradeoff:'t',next:'@end'},{id:'x2',label:'b',tradeoff:'t',next:'@end'}]},
        shock_ev: {id:'shock_ev', chapter:'Shock', title:'Shock', narrative:'t', prompt:'p', shock:true, choices:[{id:'s1',label:'a',tradeoff:'t',next:'@return'},{id:'s2',label:'b',tradeoff:'t',next:'@return'}]}
      },
      endings: [{id:'end', title:'End', summary:'s', if:{}}]
    };
    const r1 = E.startRun(kase, 'A', {}, {seed:7});
    const d1 = E.evaluateOutcomes(kase, r1, kase.events.e1.choices[0]).distribution;
    const r2 = E.startRun(kase, 'A', {}, {seed:7});
    r2.vars.skill_readiness = 80;
    const d2 = E.evaluateOutcomes(kase, r2, kase.events.e1.choices[0]).distribution;
    const afterShock = E.choose(kase, r1, 'c1');
    console.log(JSON.stringify({lowGood: d1[0].pct, highGood: d2[0].pct, nextEventAfterShock: afterShock.eventId}));
    """)
    assert out["highGood"] > out["lowGood"]
    assert out["nextEventAfterShock"] == "e2"  # shock_ev blocked by anti-streak after shock outcome!


@pytest.mark.skipif(shutil.which("node") is None, reason="node not installed")
def test_custom_ai_deterministic_compatibility():
    out = _run_node("""
    const E = require('./static/engine.js');
    const customCase = {
      id: 'u123', custom: true, lang: 'vi',
      indicators: [{id:'progress', label:'Progress', start:50}],
      paths: [{id:'A', start_event:'A1'}],
      events: {
        A1: {id:'A1', chapter:'M1', title:'Start', narrative:'t', prompt:'p', choices:[{id:'c1', label:'Go', tradeoff:'t', deltas:{progress:6}, next:'@end'},{id:'c2', label:'Stay', tradeoff:'t', deltas:{progress:-4}, next:'@end'}]}
      },
      endings: [{id:'mixed', title:'Mixed', summary:'s', if:{}}]
    };
    let r = E.startRun(customCase, 'A', {});
    r = E.choose(customCase, r, 'c1');
    console.log(JSON.stringify({status: r.status, progress: r.vars.progress, endingId: r.endingId}));
    """)
    assert out == {"status": "ended", "progress": 56, "endingId": "mixed"}
