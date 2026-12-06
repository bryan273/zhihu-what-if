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


@pytest.mark.skipif(shutil.which("node") is None, reason="node not installed")
def test_delayed_effects_determinism_and_if_gating():
    out = _run_node("""
    const E = require('./static/engine.js');
    const kase = {
      id: 'tdelay',
      indicators: [{id:'trust', label:'Trust', start:50}, {id:'cash', label:'Cash', start:50}],
      paths: [{id:'A', start_event:'e1'}],
      events: {
        e1: {
          id:'e1', chapter:'M1', title:'E1', narrative:'test narrative one', prompt:'choose',
          choices: [
            {
              id:'c1', label:'Quietly sign', tradeoff:'Delayed audit risk',
              deltas:{cash:10}, flags:['signed_secret'],
              delayedEffects:[
                {afterSteps:2, deltas:{trust:-15}, title:'Audit leak arrives', text:'Your quiet signature leaks two steps later.'},
                {afterSteps:2, if:{flag:'never_set'}, deltas:{cash:-40}, title:'Blocked', text:'Should not trigger.'}
              ],
              next:'e2'
            },
            {id:'c2', label:'Wait', tradeoff:'Slower start', next:'e2'}
          ]
        },
        e2: {
          id:'e2', chapter:'M2', title:'E2', narrative:'test narrative two', prompt:'choose',
          choices: [
            {id:'c1', label:'Hold steady', tradeoff:'No extra gain', next:'e3'},
            {id:'c2', label:'Push harder', tradeoff:'Spend cash', deltas:{cash:-5}, next:'e3'},
            {id:'c3', label:'Secret backchannel', tradeoff:'Requires prior secret', if:{flag:'signed_secret'}, deltas:{trust:5}, next:'e3'}
          ]
        },
        e3: {
          id:'e3', chapter:'M3', title:'E3', narrative:'test narrative three', prompt:'choose',
          choices: [
            {id:'c1', label:'Conclude', tradeoff:'Final step', next:'@end'},
            {id:'c2', label:'Pivot', tradeoff:'Alternative end', next:'@end'}
          ]
        }
      },
      endings: [{id:'end', title:'End', summary:'s', if:{}}]
    };

    const r0 = E.startRun(kase, 'A', {}, {seed: 123});
    const r1 = E.choose(kase, r0, 'c1'); // step 0 -> enqueues at step 2
    const visAtE2 = E.visibleChoices(kase, r1).map(c => c.id);
    const r2 = E.choose(kase, r1, 'c3'); // step 1 -> gated choice unlocked! trust: 50+5=55
    const r3 = E.choose(kase, r2, 'c1'); // step 2 -> delayed effect fires! trust: 55-15=40
    const branched = E.replayRun(kase, r3, 'branch_here', {atIndex: 2});
    const r3b = E.choose(kase, branched, 'c1');

    // Without secret flag
    const rAlt = E.choose(kase, r0, 'c2');
    const visNoSecret = E.visibleChoices(kase, rAlt).map(c => c.id);
    const lockedNoSecret = E.lockedChoices(kase, rAlt).map(c => c.id);

    console.log(JSON.stringify({
      visAtE2,
      visNoSecret,
      lockedNoSecret,
      triggeredAtStep1: r2.history[1].triggeredDelayed.length,
      triggeredAtStep2: r3.history[2].triggeredDelayed,
      trustAfterStep2: r3.vars.trust,
      cashAfterStep2: r3.vars.cash,
      branchMatch: r3b.vars.trust === r3.vars.trust && r3b.history[2].triggeredDelayed.length === 1
    }));
    """)
    assert out["visAtE2"] == ["c1", "c2", "c3"]
    assert out["visNoSecret"] == ["c1", "c2"]
    assert out["lockedNoSecret"] == ["c3"]
    assert out["triggeredAtStep1"] == 0
    assert len(out["triggeredAtStep2"]) == 1
    assert out["triggeredAtStep2"][0]["title"] == "Audit leak arrives"
    assert out["trustAfterStep2"] == 40
    assert out["cashAfterStep2"] == 60
    assert out["branchMatch"] is True


@pytest.mark.skipif(shutil.which("node") is None, reason="node not installed")
def test_world3d_localized_cast_and_no_octagonal_stage_cones():
    world_src = (ROOT / "static" / "world3d.js").read_text(encoding="utf-8")
    assert "CylinderGeometry(4.0, 3.7, 0.55, 8)" not in world_src
    assert "ConeGeometry(3.65, 2.9, 8)" not in world_src
    assert "jaw_box" not in world_src

    out = _run_node("""
    const fs = require('fs');
    const vm = require('vm');
    const store = {};
    const sandbox = {
      window: {
        localStorage: {
          getItem: (k) => store[k] || null,
          setItem: (k, v) => { store[k] = String(v); },
        }
      },
      localStorage: {
        getItem: (k) => store[k] || null,
        setItem: (k, v) => { store[k] = String(v); },
      },
      document: { documentElement: { lang: 'zh-CN' } },
      console,
    };
    vm.runInNewContext(fs.readFileSync('./static/world3d.js', 'utf8'), sandbox);
    const R = sandbox.window.WhatIfCharRegistry;
    const jeZh = R.castForScenario({ id: 'jaycent_elyssa' }, null, 'zh');
    const jeEn = R.castForScenario({ id: 'jaycent_elyssa' }, null, 'en');
    const aiZh = R.castForScenario({
      id: 'u_sh_wh', custom: true, lang: 'zh',
      title: '上海算法工程师回武汉照顾父亲还是留沪发展',
      question: '我是28岁算法工程师，父亲在武汉生病需要照顾，未婚妻在上海工作，我该回武汉还是留上海？'
    }, null, 'zh');
    const aiVi = R.castForScenario({
      id: 'u_vi_1', custom: true, lang: 'vi',
      title: 'Khởi nghiệp với đồng sáng lập hay nhận việc ổn định',
      question: 'Tôi nên khởi nghiệp cùng đồng sáng lập hay nhận lời mời làm quản lý?'
    }, null, 'vi');
    const hist = JSON.parse(store.wi_char_history || '[]');
    console.log(JSON.stringify({
      jeZh: [jeZh.protagonist.name, jeZh.companion.name],
      jeEn: [jeEn.protagonist.name, jeEn.companion.name],
      aiZh: [aiZh.protagonist.name, aiZh.companion.name, aiZh.protagonist.role],
      aiVi: [aiVi.protagonist.name, aiVi.companion.name],
      histHasComp: hist.length > 0 && Boolean(hist[hist.length - 1].compOutfit),
    }));
    """)
    assert out["jeZh"] == ["杰森", "埃莉萨"]
    assert out["jeEn"] == ["Jaycent", "Elyssa"]
    assert out["aiZh"] == ["你", "父亲", "family"]
    assert out["aiVi"] == ["Bạn", "Đồng sáng lập"]
    assert out["histHasComp"] is True


def test_flagship_outcomes_distinct_and_clean():
    for cid in ("jaycent_elyssa", "sam_board_coup", "elan_split_bet"):
        for lang in ("en", "zh", "vi"):
            k = json.loads((ROOT / "static" / "data" / lang / f"{cid}.json").read_text(encoding="utf-8"))
            titles = {
                o["title"]
                for ev in k["events"].values()
                for c in ev.get("choices", [])
                for o in c.get("outcomes", [])
            }
            assert len(titles) > 25, f"{lang}/{cid} only has {len(titles)} unique outcome titles"


@pytest.mark.skipif(shutil.which("node") is None, reason="node not installed")
def test_slice2_normalize_profile_and_empty_determinism():
    out = _run_node("""
    const fs = require('fs');
    const E = require('./static/engine.js');
    const je = JSON.parse(fs.readFileSync('./static/data/en/jaycent_elyssa.json', 'utf8'));
    const rawLegacy = { savings: 'low', constraints: ['dependents'], risk: 'low', risk_floor: 'family' };
    const snapBefore = JSON.stringify(rawLegacy);
    const norm = E.normalizeProfile(rawLegacy, je);
    const emptyNorm = E.normalizeProfile({}, je);
    const rEmpty = E.startRun(je, 'A', {}, { seed: 42 });
    const rLegacy = E.startRun(je, 'A', rawLegacy, { seed: 42 });
    console.log(JSON.stringify({
      mutated: JSON.stringify(rawLegacy) !== snapBefore,
      emptyNorm,
      emptyPFlags: rEmpty.flags.filter(f => f.startsWith('p_')),
      runwayBand: norm.have.runwayBand,
      obligations: norm.have.obligations,
      riskTolerance: norm.trade.riskTolerance,
      nns: norm.protect.nonNegotiables,
      legacyFlags: rLegacy.flags.filter(f => f.startsWith('p_')).sort(),
    }));
    """)
    assert out["mutated"] is False
    assert out["emptyNorm"] == {}
    assert out["emptyPFlags"] == []
    assert out["runwayBand"] == "short"
    assert "dependents" in out["obligations"]
    assert out["riskTolerance"] == "low"
    assert set(["family_time", "financial_floor"]).issubset(set(out["nns"]))
    assert set(["p_runway_tight", "p_has_dependents", "p_risk_low", "p_nn_family_time", "p_nn_financial_floor"]).issubset(set(out["legacyFlags"]))


@pytest.mark.skipif(shutil.which("node") is None, reason="node not installed")
def test_slice2_choice_availability_gating_and_variants():
    out = _run_node("""
    const fs = require('fs');
    const E = require('./static/engine.js');
    const st = JSON.parse(fs.readFileSync('./static/data/en/startup.json', 'utf8'));
    const rThin = E.startRun(st, 'A', { have: { runwayBand: 'short', networkStrength: 'limited', obligations: [] } }, { seed: 99 });
    const rStrong = E.startRun(st, 'A', { have: { runwayBand: 'long', networkStrength: 'strong', obligations: [] } }, { seed: 99 });
    const evThin = E.currentEvent(st, rThin);
    const evStrong = E.currentEvent(st, rStrong);
    const avThin = E.choiceAvailability(st, rThin);
    const avStrong = E.choiceAvailability(st, rStrong);
    const angelThin = avThin.find(x => x.choice.id === 'warm_angel_note');
    const angelStrong = avStrong.find(x => x.choice.id === 'warm_angel_note');
    console.log(JSON.stringify({
      thinVariant: evThin.variantId,
      strongVariant: evStrong.variantId,
      angelThinAvail: angelThin.available,
      angelThinLock: angelThin.lockReason,
      angelStrongAvail: angelStrong.available,
      angelStrongUnlocked: angelStrong.unlockedByProfile,
      visThinIds: E.visibleChoices(st, rThin).map(c => c.id),
      lockedThinIds: E.lockedChoices(st, rThin).map(c => c.id),
    }));
    """)
    assert out["thinVariant"] == "v_tight"
    assert out["strongVariant"] == "v_strong"
    assert out["angelThinAvail"] is False
    assert bool(out["angelThinLock"]) is True
    assert out["angelStrongAvail"] is True
    assert out["angelStrongUnlocked"] is True
    assert "warm_angel_note" not in out["visThinIds"]
    assert "warm_angel_note" in out["lockedThinIds"]


@pytest.mark.skipif(shutil.which("node") is None, reason="node not installed")
def test_slice2_severity_scaling_and_non_negotiable_conflicts():
    out = _run_node("""
    const E = require('./static/engine.js');
    const kase = {
      id: 't_s2',
      indicators: [
        { id: 'cash_runway', icon: 'wallet', label: 'Cash', start: 50 },
        { id: 'wellbeing', icon: 'heart', label: 'Wellbeing', start: 50 },
      ],
      paths: [{ id: 'A', start_event: 'e1' }],
      events: {
        e1: {
          id: 'e1', chapter: 'M1', title: 'Bet', narrative: 'test narrative', prompt: 'choose',
          choices: [
            {
              id: 'c1', label: 'Risk cash & trust', tradeoff: 'cost',
              threatens: ['relationship_trust'],
              deltas: { cash_runway: -10, wellbeing: -8 },
              next: '@end'
            },
            { id: 'c2', label: 'Hold', tradeoff: 'slow', deltas: {}, next: '@end' }
          ]
        }
      },
      endings: [{ id: 'end', title: 'End', summary: 's', if: {} }]
    };
    const rEmpty = E.choose(kase, E.startRun(kase, 'A', {}, { seed: 7 }), 'c1');
    const profTight = {
      have: { runwayBand: 'short', obligations: ['dependents'] },
      protect: { nonNegotiables: ['relationship_trust', 'financial_floor'] },
      trade: { riskTolerance: 'medium' },
      gain: { desiredOutcome: 'growth' },
    };
    const rTightStart = E.startRun(kase, 'A', profTight, { seed: 7 });
    const preWarn = E.precheckChoiceConflict(kase, rTightStart, kase.events.e1.choices[0]);
    const rTight = E.choose(kase, rTightStart, 'c1');
    const rStrong = E.choose(kase, E.startRun(kase, 'A', { have: { runwayBand: 'long', obligations: [] } }, { seed: 7 }), 'c1');
    console.log(JSON.stringify({
      emptyVars: rEmpty.vars,
      emptyAdj: rEmpty.history[0].profileAdjustments,
      preWarn: preWarn.sort(),
      tightVars: rTight.vars,
      tightAdj: rTight.history[0].profileAdjustments,
      tightConflicts: rTight.nonNegotiableConflicts,
      tightFlags: rTight.flags,
      strongCash: rStrong.vars.cash_runway,
    }));
    """)
    assert out["emptyVars"] == {"cash_runway": 40, "wellbeing": 42}
    assert out["emptyAdj"] == []
    assert out["preWarn"] == ["financial_floor", "relationship_trust"]
    # JS Math.round(-10 * 1.35) = -13 -> 50 - 13 = 37; wellbeing: -8 * 1.25 = -10, plus -3 nn tension -> 50 - 13 = 37
    assert out["tightVars"] == {"cash_runway": 37, "wellbeing": 37}
    assert len(out["tightAdj"]) >= 3
    assert len(out["tightConflicts"]) == 2
    assert "nn_conflict_occurred" in out["tightFlags"]
    # strong runway: JS Math.round(-10 * 0.75) = -7 -> 50 - 7 = 43
    assert out["strongCash"] == 43


@pytest.mark.skipif(shutil.which("node") is None, reason="node not installed")
def test_slice2_build_profile_summary_preserves_structured_chips_with_notes():
    out = _run_node("""
    const E = require('./static/engine.js');
    const prof = {
      have: { runwayBand: 'short', obligations: ['dependents'], networkStrength: 'moderate' },
      protect: { stakes: ['family_duty'], nonNegotiables: ['relationship_trust', 'integrity_ethics'] },
      trade: { acceptableSacrifices: ['time', 'comfort'], riskTolerance: 'medium' },
      gain: { desiredOutcome: 'autonomy', horizon: 'long_term' },
      profileNotes: {
        position: 'Mortgage due in 6 months',
        matters: 'Keep marriage strong',
        trade: 'Late nights for 1 year',
        refuse: 'Never hide board risks',
      },
    };
    const sum = E.buildProfileSummary(prof);
    const kase = {
      id: 't_sum',
      indicators: [{ id: 'progress', icon: 'rise', label: 'Progress', start: 50 }],
      paths: [{ id: 'A', start_event: 'e1' }],
      events: {
        e1: { id: 'e1', chapter: 'M1', title: 'T', narrative: 'n', prompt: 'p', choices: [
          { id: 'c1', label: 'A', tradeoff: 't', next: '@end' },
          { id: 'c2', label: 'B', tradeoff: 't', next: '@end' }
        ]}
      },
      endings: [{ id: 'end', title: 'End', summary: 's', if: {} }]
    };
    const run = E.startRun(kase, 'A', prof, { seed: 11 });
    console.log(JSON.stringify({ sum, runSummary: run.profileSummary }));
    """)
    for block in ("currentPosition", "matters", "willingToTrade", "nonNegotiables"):
        assert out["sum"][block] == out["runSummary"][block]
    assert "short" in out["sum"]["currentPosition"]
    assert "dependents" in out["sum"]["currentPosition"]
    assert "Mortgage due in 6 months" in out["sum"]["currentPosition"]
    assert "autonomy" in out["sum"]["matters"]
    assert "family_duty" in out["sum"]["matters"]
    assert "Keep marriage strong" in out["sum"]["matters"]
    assert "time" in out["sum"]["willingToTrade"]
    assert "Late nights for 1 year" in out["sum"]["willingToTrade"]
    assert "relationship_trust" in out["sum"]["nonNegotiables"]
    assert "integrity_ethics" in out["sum"]["nonNegotiables"]
    assert "Never hide board risks" in out["sum"]["nonNegotiables"]


@pytest.mark.skipif(shutil.which("node") is None, reason="node not installed")
def test_slice2_tests_boundary_persists_into_non_negotiable_conflicts():
    out = _run_node("""
    const E = require('./static/engine.js');
    const customCase = {
      id: 'u_tb', custom: true, lang: 'en',
      indicators: [
        { id: 'progress', icon: 'trending', label: 'Progress', start: 50 },
        { id: 'wellbeing', icon: 'heart', label: 'Wellbeing', start: 60 },
      ],
      paths: [{ id: 'A', start_event: 'A1' }],
      events: {
        A1: {
          id: 'A1', chapter: 'M1', title: 'Step 1', narrative: 't1', prompt: 'p1',
          choices: [
            {
              id: 'c1', label: 'Secret dinner', tradeoff: 'Risks trust',
              testsBoundary: 'Trust in core relationship',
              deltas: { progress: 6, wellbeing: -2 },
              next: 'A1.c1'
            },
            { id: 'c2', label: 'Decline', tradeoff: 'Slower deal', deltas: {}, next: '@end' }
          ]
        },
        'A1.c1': {
          id: 'A1.c1', chapter: 'M2', title: 'Final Step', narrative: 't2', prompt: 'p2',
          choices: [
            {
              id: 'c1', label: 'Override family holiday', tradeoff: 'Work first',
              testsBoundary: '陪伴家人的时间',
              deltas: { wellbeing: -3 },
              next: '@end'
            },
            {
              id: 'c2', label: 'Custom boundary test', tradeoff: 'Reputation strain',
              testsBoundary: 'Never skip Tuesday choir rehearsal',
              deltas: { progress: 2 },
              next: '@end'
            }
          ]
        }
      },
      endings: [{ id: 'end', title: 'End', summary: 's', if: {} }]
    };
    const prof = { protect: { nonNegotiables: ['relationship_trust', 'family_time'] } };
    let r = E.startRun(customCase, 'A', prof, { seed: 5 });
    const pre = E.precheckChoiceConflict(customCase, r, customCase.events.A1.choices[0]);
    r = E.choose(customCase, r, 'c1');
    const rFinal = E.choose(customCase, r, 'c1');
    const rCustom = E.choose(customCase, E.choose(customCase, E.startRun(customCase, 'A', {}, { seed: 5 }), 'c1'), 'c2');
    console.log(JSON.stringify({
      pre,
      midConflicts: r.nonNegotiableConflicts,
      finalConflicts: rFinal.nonNegotiableConflicts,
      finalStatus: rFinal.status,
      customConflicts: rCustom.nonNegotiableConflicts,
    }));
    """)
    assert out["pre"] == ["relationship_trust"]
    assert len(out["midConflicts"]) == 1
    assert out["midConflicts"][0]["nnId"] == "relationship_trust"
    assert out["finalStatus"] == "ended"
    assert [c["nnId"] for c in out["finalConflicts"]] == ["relationship_trust", "family_time"]
    assert [c["nnId"] for c in out["customConflicts"]] == ["relationship_trust", "Never skip Tuesday choir rehearsal"]


@pytest.mark.skipif(shutil.which("node") is None, reason="node not installed")
def test_slice2_game_js_setup_dedup_and_decision_profile_decoupling():
    out = _run_node("""
    const fs = require('fs');
    const vm = require('vm');
    const E = require('./static/engine.js');
    const sandbox = {
      window: {
        WhatIfEngine: E,
        WhatIfArt: { scene: () => '', kindOf: () => 'rise', icon: () => '', COLOR: {}, wiIcon: () => '' },
        WhatIfViz: {},
        WI_STORY: {},
        location: { search: '', hash: '#/' },
      },
      location: { search: '', hash: '#/' },
      document: { documentElement: { lang: 'en' } },
      localStorage: { getItem: () => null, setItem: () => {} },
      sessionStorage: { getItem: () => null, setItem: () => {} },
      navigator: { language: 'en' },
      URLSearchParams,
      console,
    };
    vm.runInNewContext(fs.readFileSync('./static/i18n4.js', 'utf8'), sandbox);
    vm.runInNewContext(fs.readFileSync('./static/game.js', 'utf8'), sandbox);
    const a = sandbox.window.app();
    a.lang = 'en';

    const runwayIds = ['brick_cafe', 'freelance_leap', 'gap_reset', 'late_bloom'];
    const showRunwayMap = {};
    for (const cid of runwayIds) {
      const k = JSON.parse(fs.readFileSync(`./static/data/en/${cid}.json`, 'utf8'));
      showRunwayMap[cid] = a.setupConfigFor(k).showRunway;
    }
    const masters = JSON.parse(fs.readFileSync('./static/data/en/masters.json', 'utf8'));
    showRunwayMap.masters = a.setupConfigFor(masters).showRunway;

    // Test custom /intake with AI runway question + decisionProfileDraft + preselected own.nonNegotiables
    a.own.nonNegotiables = ['relationship_trust', 'integrity_ethics'];
    const customIntake = {
      id: 'u_test', custom: true, lang: 'en', cat: 'career_power',
      profile: [
        { id: 'q_buf', pillar: 'have', label: 'How long could you cover expenses without this $2M?', type: 'select', options: [['o0', '< 3 months'], ['o1', '3-9 months'], ['o2', '9+ months']], default: 'o1' },
      ],
      decisionProfileDraft: {
        currentPosition: ['Married executive'],
        matters: ['Protect marriage'],
        willingToTrade: ['Short-term bonus'],
        nonNegotiables: ['Trust in core relationship', 'Personal integrity & ethics'],
      },
    };
    const draft = a.emptyDraft(null, customIntake);
    a.setup = { step: 0, draft, editingBlock: '', mobileProfileOpen: false };
    a.setOpt(customIntake.profile[0], 'o0');
    const view = a.decisionProfileView(draft, customIntake);
    const reqClean = a.formatChoiceRequires('requires strong_runway and warm_network');

    console.log(JSON.stringify({
      showRunwayMap,
      customShowRunway: a.setupConfigFor(customIntake).showRunway,
      syncedRunwayBand: draft.have.runwayBand,
      profileNotes: draft.profileNotes,
      refuseChips: view.refuse,
      reqClean,
    }));
    """)
    assert out["showRunwayMap"] == {
        "brick_cafe": False,
        "freelance_leap": False,
        "gap_reset": False,
        "late_bloom": False,
        "masters": True,
    }
    assert out["customShowRunway"] is False
    assert out["syncedRunwayBand"] == "short"
    assert out["profileNotes"] == {"position": "", "matters": "", "trade": "", "refuse": ""}
    assert out["refuseChips"] == ["Trust in core relationship", "Personal integrity & ethics"]
    assert "_" not in out["reqClean"]


@pytest.mark.skipif(shutil.which("node") is None, reason="node not installed")
def test_slice2_runway_field_normalization_all_variants():
    out = _run_node("""
    const E = require('./static/engine.js');
    const variants = [
      { savings_band: 'small' },
      { current_buffer: '3_to_8' },
      { financial_buffer: 'more_than_6' },
      { runway_band: 'mid' },
      { savings_buffer: 'thin' },
      { savings_buffer: 'thick' },
    ];
    console.log(JSON.stringify(variants.map(v => E.normalizeProfile(v).have.runwayBand)));
    """)
    assert out == ["short", "medium", "long", "medium", "short", "long"]


def test_zh_flagship_zero_english_name_leaks():
    skip_keys = {
        "id", "eventId", "choiceId", "next", "start_event", "tags", "zhTags", "if", "deltas",
        "statusMap", "initialStatus", "setStatus", "flags", "clear", "modifiers", "source_url",
        "source_title", "excerpt", "author_name", "provenance", "insight_type", "confidence_label",
        "zone", "action", "mood", "actorMode", "prop", "artEnv", "artObj", "anim", "icon", "cat",
        "category", "probModelVersion", "queries", "evidence", "start", "profileEffects",
        "worldPresets", "type", "pillar", "preferNotToSayLabel", "allowPreferNotToSay", "default",
        "goto", "outcome", "mods", "threatens", "mechanic", "props", "band", "classification", "control",
    }
    banned_by_file = {
        "jaycent_elyssa.json": ["Elyssa", "Jaycent", "Linda"],
        "elan_split_bet.json": ["Elan", "Marsk", "Dana", "Reyes", "Priya", "Nandakumar", "Marcus", "Vale", "Halden", "Mira", "Hale", "Mara", "secured"],
        "sam_board_coup.json": ["Samual", "Altman", "Ilia", "Suts", "Helen", "Marsh", "defiance"],
    }

    def check_strings(obj, banned, path=""):
        leaks = []
        if isinstance(obj, dict):
            for k, v in obj.items():
                if k in skip_keys:
                    continue
                if k == "options" and isinstance(v, list):
                    for oi, opt in enumerate(v):
                        if isinstance(opt, list) and len(opt) >= 2:
                            leaks.extend(check_strings(opt[1], banned, f"{path}.options[{oi}][1]"))
                    continue
                leaks.extend(check_strings(v, banned, f"{path}.{k}"))
        elif isinstance(obj, list):
            for i, v in enumerate(obj):
                leaks.extend(check_strings(v, banned, f"{path}[{i}]"))
        elif isinstance(obj, str):
            for b in banned:
                if b in obj:
                    leaks.append((path, b, obj[:80]))
        return leaks

    for fname, banned in banned_by_file.items():
        data = json.loads((ROOT / "static" / "data" / "zh" / fname).read_text(encoding="utf-8"))
        leaks = check_strings(data, banned)
        assert leaks == [], f"{fname} leaked English terms: {leaks}"


@pytest.mark.skipif(shutil.which("node") is None, reason="node not installed")
def test_slice3_memory_state_determinism_rollback_and_migration():
    out = _run_node("""
    const fs = require('fs');
    const E = require('./static/engine.js');
    const results = {};
    for (const cid of ['jaycent_elyssa', 'sam_board_coup', 'aging_parents']) {
      const k = JSON.parse(fs.readFileSync(`./static/data/en/${cid}.json`, 'utf8'));
      const pId = k.paths[0].id;
      const play3 = (seed) => {
        let r = E.startRun(k, pId, { have: { runwayBand: 'short', obligations: ['dependents'] }, protect: { nonNegotiables: ['relationship_trust'] } }, { seed });
        for (let i = 0; i < 3 && r.status === 'active'; i++) {
          const ch = E.visibleChoices(k, r)[0];
          r = E.choose(k, r, ch.id);
        }
        return r;
      };
      const r1 = play3(42);
      const r2 = play3(42);
      const branched = E.replayRun(k, r1, 'branch_here', { atIndex: 1 });
      const legacy = JSON.parse(JSON.stringify(r1));
      delete legacy.memoryState;
      const migrated = E.ensureMemoryState(k, legacy);
      results[cid] = {
        deterministic: JSON.stringify(r1.memoryState) === JSON.stringify(r2.memoryState),
        commitCount: r1.memoryState.commitments.length,
        branchCommits: branched.memoryState.commitments.length,
        branchNetMatchesVars: JSON.stringify(branched.memoryState.resourceLedger.current) === JSON.stringify(branched.vars),
        migratedCommits: migrated.commitments.length,
        migratedCurrentMatches: JSON.stringify(migrated.resourceLedger.current) === JSON.stringify(legacy.vars),
      };
    }
    console.log(JSON.stringify(results));
    """)
    for cid, res in out.items():
        assert res["deterministic"] is True, cid
        assert res["commitCount"] >= 2, cid
        assert res["branchCommits"] == 1, cid
        assert res["branchNetMatchesVars"] is True, cid
        assert res["migratedCommits"] == res["commitCount"], cid
        assert res["migratedCurrentMatches"] is True, cid


@pytest.mark.skipif(shutil.which("node") is None, reason="node not installed")
def test_slice3_update_memory_from_ai_ledger_guard():
    out = _run_node("""
    const E = require('./static/engine.js');
    const kase = {
      id: 't_mem',
      indicators: [{ id: 'cash_runway', icon: 'wallet', label: 'Cash', start: 50 }],
      paths: [{ id: 'A', start_event: 'e1' }],
      events: {
        e1: {
          id: 'e1', chapter: 'M1', title: 'Step 1', narrative: 'n1', prompt: 'p1',
          choices: [{ id: 'c1', label: 'Spend 10', tradeoff: 'cost', deltas: { cash_runway: -10 }, next: 'e2' }, { id: 'c2', label: 'Wait', tradeoff: 'slow', deltas: {}, next: 'e2' }]
        },
        e2: {
          id: 'e2', chapter: 'M2', title: 'Step 2', narrative: 'n2', prompt: 'p2',
          choices: [{ id: 'c1', label: 'Finish', tradeoff: 'done', next: '@end' }, { id: 'c2', label: 'Alt', tradeoff: 'done', next: '@end' }]
        }
      },
      endings: [{ id: 'end', title: 'End', summary: 's', if: {} }]
    };
    let r = E.startRun(kase, 'A', {}, { seed: 9 });
    r = E.choose(kase, r, 'c1'); // cash_runway = 40
    const aiEv = {
      id: 'e2',
      blindSpotRevealed: { topic: 'cash_lag', title: 'Invoice delay', insight: 'Enterprise invoices settle in 60 days.', surfacedVia: 'event', provenanceLevel: 2 },
      characterPerspective: { speaker: 'Maya Lin', role: 'Co-founder', incentive: 'Growth', stance: 'Push marketing spend', quote: 'We need leads now.' },
      memoryState: { revealedFacts: ['Invoice delay matters', 'Invoice delay matters'], characterStances: { 'Maya Lin': 'Urgent growth push' } }
    };
    E.updateMemoryFromAI(kase, r, aiEv, null);
    const aiSum = E.summarizeMemoryForAI(kase, r);
    console.log(JSON.stringify({
      varsCash: r.vars.cash_runway,
      ledgerCash: r.memoryState.resourceLedger.current.cash_runway,
      ledgerDelta: r.memoryState.resourceLedger.netDelta.cash_runway,
      blindSpots: r.memoryState.blindSpots.length,
      mayaStance: r.memoryState.characterStances['Maya Lin'].stance,
      aiSum,
    }));
    """)
    assert out["varsCash"] == 40
    assert out["ledgerCash"] == 40
    assert out["ledgerDelta"] == -10
    assert out["blindSpots"] == 1
    assert out["mayaStance"] == "Urgent growth push"
    assert out["aiSum"]["commitments"] == ["Spend 10"]


@pytest.mark.skipif(shutil.which("node") is None, reason="node not installed")
def test_slice3_viz_causal_map_backend_and_fallback_clean():
    out = _run_node("""
    const fs = require('fs');
    const vm = require('vm');
    const E = require('./static/engine.js');
    const sandbox = { window: {}, console };
    vm.runInNewContext(fs.readFileSync('./static/viz.js', 'utf8'), sandbox);
    const V = sandbox.window.WhatIfViz;

    // 1. Built-in fallback run
    const je = JSON.parse(fs.readFileSync('./static/data/en/jaycent_elyssa.json', 'utf8'));
    let r = E.startRun(je, je.paths[0].id, { have: { runwayBand: 'medium' } }, { seed: 12 });
    r = E.choose(je, r, E.visibleChoices(je, r)[0].id);
    const fbModel = V.buildCausalModel(je, r, { lang: 'en' });
    const fbHtml = V.causalMap(je, r, { lang: 'en' });

    // 2. Backend causalMap + counterfactuals
    const customKase = {
      id: 'u_cm', custom: true, lang: 'en',
      indicators: [{ id: 'money', label: 'Runway', start: 50 }],
      paths: [{ id: 'A', title: 'Pilot first', summary: 'Test demand cheaply', start_event: 'A1' }],
      events: {},
      causalMap: {
        nodes: [
          { id: 'ic1', stage: 'initial_condition', label: '4 months savings', detail: 'Mortgage due monthly', control: 'controllable', irreversible: false, warningSign: '', provenanceLevel: 1, evidenceRefs: [] },
          { id: 'dec1', stage: 'decision', label: 'Launch pilot', detail: 'Keep day job 90 days', control: 'controllable', irreversible: false, warningSign: '', provenanceLevel: 4, evidenceRefs: [] },
          { id: 'ie1', stage: 'intermediate_event', label: 'Enterprise net-60 delay', detail: 'Invoices pay late', control: 'external', irreversible: false, warningSign: 'Cash dips below 2 months', provenanceLevel: 2, evidenceRefs: [] },
          { id: 'tp1', stage: 'turning_point', label: 'Lease commitment deadline', detail: '12-month lock-in', control: 'mixed', irreversible: true, warningSign: 'Deposit non-refundable', provenanceLevel: 3, evidenceRefs: [] },
          { id: 'con1', stage: 'consequence', label: 'Preserved safety floor', detail: 'Pilot data without debt', control: 'mixed', irreversible: false, warningSign: '', provenanceLevel: 4, evidenceRefs: [] }
        ],
        edges: [
          { from: 'dec1', to: 'ie1', mechanism: 'B2B procurement lag', uncertainty: 'conditional', alternativeCauses: ['Seasonal freeze', 'Champion left'] }
        ]
      },
      counterfactuals: [
        { id: 'cf1', title: 'Quit on Day 1', ifChanged: 'What if you resigned immediately?', likelyShift: 'Higher early stress and faster burn', uncertaintyNote: 'Hypothetical alternative', level: 3 }
      ]
    };
    const beHtml = V.causalMap(customKase, null, { lang: 'en' });
    const snakeRe = /\\b[a-z]+_[a-z0-9_]+\\b/g;
    const stripTags = (h) => h.replace(/<[^>]+>/g, ' ').replace(/\\s+/g, ' ');
    const fbText = stripTags(fbHtml);
    const beText = stripTags(beHtml);
    console.log(JSON.stringify({
      fbStages: [fbModel.initialConditions.length > 0, fbModel.decisions.length > 0, fbModel.intermediateEvents.length > 0, fbModel.turningPoints.length > 0, fbModel.consequences.length > 0],
      fbCfCount: fbModel.counterfactuals.length,
      fbHasEmDash: fbHtml.includes('\\u2014'),
      beHasEmDash: beHtml.includes('\\u2014'),
      fbSnake: fbText.match(snakeRe) || [],
      beSnake: beText.match(snakeRe) || [],
      beHasExternal: beHtml.includes('External'),
      beHasIrrev: beHtml.includes('Hard to reverse'),
      beHasCf: beHtml.includes('Hypothetical alternative'),
      fbHasBranch: fbHtml.includes('data-branch-step='),
    }));
    """)
    assert all(out["fbStages"])
    assert out["fbCfCount"] >= 1
    assert out["fbHasEmDash"] is False
    assert out["beHasEmDash"] is False
    assert out["fbSnake"] == []
    assert out["beSnake"] == []
    assert out["beHasExternal"] is True
    assert out["beHasIrrev"] is True
    assert out["beHasCf"] is True
    assert out["fbHasBranch"] is True


@pytest.mark.skipif(shutil.which("node") is None, reason="node not installed")
def test_slice3_provenance_levels_and_multicase_synthesis():
    out = _run_node("""
    const fs = require('fs');
    const vm = require('vm');
    const E = require('./static/engine.js');
    const sandbox = {
      window: {
        WhatIfEngine: E,
        WhatIfArt: { scene: () => '', kindOf: () => 'rise', icon: () => '', COLOR: {}, wiIcon: () => '' },
        WhatIfViz: {},
        WI_STORY: {},
        location: { search: '', hash: '#/' },
      },
      location: { search: '', hash: '#/' },
      document: { documentElement: { lang: 'en' } },
      localStorage: { getItem: () => null, setItem: () => {} },
      sessionStorage: { getItem: () => null, setItem: () => {} },
      navigator: { language: 'en' },
      URLSearchParams,
      console,
    };
    vm.runInNewContext(fs.readFileSync('./static/i18n4.js', 'utf8'), sandbox);
    vm.runInNewContext(fs.readFileSync('./static/game.js', 'utf8'), sandbox);
    const a = sandbox.window.app();
    a.lang = 'en';
    const je = JSON.parse(fs.readFileSync('./static/data/en/jaycent_elyssa.json', 'utf8'));
    a.cases = { jaycent_elyssa: je };
    a.route = { name: 'voices', id: 'jaycent_elyssa', run: null };
    const lvls = [
      a.provenanceLevelOf({ provenance: 'zhihu_official_api', source_url: 'https://www.zhihu.com/question/1' }),
      a.provenanceLevelOf({ provenance: 'external' }),
      a.provenanceLevelOf({ provenance: 'ai_generated' }),
      a.provenanceLevelOf({ provenance: 'simulated' }),
      a.provenanceLevelOf({ provenanceLevel: 2, provenance: 'ai_generated' }),
    ];
    const mcs = a.buildMultiCaseSynthesis(je);
    const i18nKeys = ['causal_map_btn', 'prov_drawer_btn', 'mcs_h', 'mem_h', 'bs_kicker'];
    const langParity = ['en', 'zh', 'vi'].every((L) => i18nKeys.every((k) => Boolean(sandbox.window.WI4[L][k])));
    const i18nHasEmDash = ['en', 'zh', 'vi'].some((L) => Object.values(sandbox.window.WI4[L]).some((v) => String(v).includes('\\u2014')));
    console.log(JSON.stringify({
      lvls,
      mcsKeys: Object.keys(mcs),
      hasPatterns: mcs.commonPatterns.length > 0,
      hasTurning: mcs.turningPoints.length > 0,
      hasMissing: mcs.missingInformation.length > 0,
      langParity,
      i18nHasEmDash,
    }));
    """)
    assert out["lvls"] == [1, 2, 3, 4, 2]
    assert set(["commonPatterns", "differingCircumstances", "turningPoints", "unexpectedConsequences", "competingInterpretations", "missingInformation"]).issubset(set(out["mcsKeys"]))
    assert out["hasPatterns"] is True
    assert out["hasTurning"] is True
    assert out["hasMissing"] is True
    assert out["langParity"] is True
    assert out["i18nHasEmDash"] is False


@pytest.mark.skipif(shutil.which("node") is None, reason="node not installed")
def test_slice3_choose_gen_moment_memory_state_timing():
    out = _run_node("""
    const fs = require('fs');
    const vm = require('vm');
    const E = require('./static/engine.js');
    const captured = [];
    const mockFetch = async (url, init) => {
      const body = init && init.body ? JSON.parse(init.body) : null;
      captured.push({ url: String(url), body });
      if (String(url).includes('/react')) {
        return { ok: true, status: 200, json: async () => ({ data: { text: 'Careful now.', provenanceLevel: 4 } }) };
      }
      if (String(url).includes('/moment')) {
        return {
          ok: true, status: 200,
          json: async () => ({
            data: {
              chapter: 'M2', title: 'Turn 2 Scene', text: 'Next scene.', prompt: 'Pick next?',
              choices: [
                { label: 'Option A', tradeoff: 'Cost A', d: { money: -2 }, outcomes: [{ id: 'o1', title: 'O1', text: 'T1', baseWeight: 60, band: 'high', d: {} }, { id: 'o2', title: 'O2', text: 'T2', baseWeight: 40, band: 'moderate', d: {} }] },
                { label: 'Option B', tradeoff: 'Cost B', d: { progress: 4 }, outcomes: [{ id: 'o1', title: 'O3', text: 'T3', baseWeight: 60, band: 'high', d: {} }, { id: 'o2', title: 'O4', text: 'T4', baseWeight: 40, band: 'moderate', d: {} }] }
              ]
            }
          })
        };
      }
      return { ok: true, status: 200, json: async () => ({}) };
    };
    const sandbox = {
      window: {
        WhatIfEngine: E,
        WhatIfArt: { scene: () => '', kindOf: () => 'rise', icon: () => '', COLOR: {}, wiIcon: () => '', choiceThumb: () => '' },
        WhatIfViz: {},
        WI_STORY: {},
        location: { search: '', hash: '#/' },
      },
      fetch: mockFetch,
      AbortController,
      setTimeout,
      clearTimeout,
      location: { search: '', hash: '#/' },
      document: { documentElement: { lang: 'en' } },
      localStorage: { getItem: () => null, setItem: () => {} },
      sessionStorage: { getItem: () => null, setItem: () => {} },
      navigator: { language: 'en' },
      URLSearchParams,
      console,
    };
    vm.runInNewContext(fs.readFileSync('./static/i18n4.js', 'utf8'), sandbox);
    vm.runInNewContext(fs.readFileSync('./static/game.js', 'utf8'), sandbox);
    const a = sandbox.window.app();
    a.lang = 'en';
    a.ai = { ok: true, zhihu: false, checked: true, v7: true };
    const kase = {
      id: 'u_mem_timing', custom: true, lang: 'en', title: 'Test Custom', question: 'Stay or go?',
      indicators: [
        { id: 'money', icon: 'coin', label: 'Runway', start: 50 },
        { id: 'progress', icon: 'rise', label: 'Progress', start: 50 },
      ],
      paths: [{ id: 'A', title: 'Road A', summary: 'Summary', start_event: 'A1' }],
      events: {
        A1: {
          id: 'A1', chapter: 'M1', title: 'Turn 1', narrative: 'Turn 1 narrative.', prompt: 'Decide?',
          blindSpotRevealed: { topic: 'hidden_fee', title: 'Exit penalty', insight: 'Breaking lease adds 12k penalty.', surfacedVia: 'event', provenanceLevel: 2 },
          characterPerspective: { speaker: 'Maya', role: 'Partner', incentive: 'Protect trust', stance: 'Disclose early', quote: 'Tell me before signing.' },
          choices: [
            { id: 'c1', label: 'Take the risky bet', tradeoff: 'Costs runway and strains trust', threatens: ['relationship_trust'], testsBoundary: 'relationship_trust', deltas: { money: -12, progress: 8 }, next: 'A1.c1' },
            { id: 'c2', label: 'Wait', tradeoff: 'Slow', deltas: {}, next: 'A1.c2' },
          ],
        },
      },
      endings: [{ id: 'mixed', title: 'End', summary: 's', if: {} }],
    };
    const prof = { protect: { nonNegotiables: ['relationship_trust'] } };
    const r0 = E.startRun(kase, 'A', prof, { seed: 7 });
    a.store.custom = { [kase.id]: kase };
    a.store.profiles = { [kase.id]: prof };
    a.store.runs = { [r0.id]: r0 };
    a.route = { name: 'play', id: kase.id, run: r0.id };

    (async () => {
      await a.choose('c1');
      const preNextHistoryLen = a.run.history.length;
      const preNextMoney = a.run.vars.money;
      // Wait briefly for in-flight genMoment + react promises
      await new Promise((r) => setTimeout(r, 40));
      const momentReq = captured.find((c) => c.url.includes('/moment'));
      const reactReq = captured.find((c) => c.url.includes('/react'));
      await a.nextMoment();
      console.log(JSON.stringify({
        preNextHistoryLen,
        preNextMoney,
        momentBody: momentReq && momentReq.body,
        reactMem: reactReq && reactReq.body && reactReq.body.memoryState,
        finalHistoryLen: a.run.history.length,
        finalMoney: a.run.vars.money,
        finalCommits: a.run.memoryState.commitments.length,
        finalBlindSpots: a.run.memoryState.blindSpots.length,
        finalConflicts: a.run.nonNegotiableConflicts.length,
      }));
    })();
    """)
    assert out["preNextHistoryLen"] == 0
    assert out["preNextMoney"] == 50
    mb = out["momentBody"]
    assert mb is not None
    assert mb["meters"]["money"] == 38
    assert mb["conflictsFaced"] != []
    ms = mb["memoryState"]
    assert "Take the risky bet" in ms["commitments"]
    assert "38/100" in ms["remainingBuffer"]
    assert "Maya" in ms["characterStances"]
    assert any("12k penalty" in b for b in ms["blindSpots"])
    assert len(ms["nonNegotiableConflicts"]) == 1
    assert ms["nonNegotiableConflicts"][0]["nnId"] == "relationship_trust"
    assert "Take the risky bet" in out["reactMem"]["commitments"]
    # Zero double-applying after nextMoment()
    assert out["finalHistoryLen"] == 1
    assert out["finalMoney"] == 38
    assert out["finalCommits"] == 1
    assert out["finalBlindSpots"] == 1
    assert out["finalConflicts"] == 1


@pytest.mark.skipif(shutil.which("node") is None, reason="node not installed")
def test_slice3_builtin_perspective_and_blindspot_fallbacks():
    out = _run_node("""
    const fs = require('fs');
    const vm = require('vm');
    const E = require('./static/engine.js');
    const sandbox = {
      window: {
        WhatIfEngine: E,
        WhatIfArt: { scene: () => '', kindOf: () => 'rise', icon: () => '', COLOR: {}, wiIcon: () => '' },
        WhatIfViz: {},
        WI_STORY: {},
        location: { search: '', hash: '#/' },
      },
      location: { search: '', hash: '#/' },
      document: { documentElement: { lang: 'en' } },
      localStorage: { getItem: () => null, setItem: () => {} },
      sessionStorage: { getItem: () => null, setItem: () => {} },
      navigator: { language: 'en' },
      URLSearchParams,
      console,
    };
    vm.runInNewContext(fs.readFileSync('./static/world3d.js', 'utf8'), sandbox);
    vm.runInNewContext(fs.readFileSync('./static/i18n4.js', 'utf8'), sandbox);
    vm.runInNewContext(fs.readFileSync('./static/game.js', 'utf8'), sandbox);
    const a = sandbox.window.app();
    a.lang = 'en';

    const snakeRe = /\\b[a-z]+_[a-z0-9_]+\\b/;
    const results = {};
    for (const cid of ['jaycent_elyssa', 'elan_split_bet', 'sam_board_coup']) {
      const k = JSON.parse(fs.readFileSync(`./static/data/en/${cid}.json`, 'utf8'));
      a.cases = { [cid]: k };
      let r = E.startRun(k, 'A', {}, { seed: 42 });
      a.store.runs = { [r.id]: r };
      a.route = { name: 'play', id: cid, run: r.id };

      // 1. Direct event checks across a1, a2a, a3a
      const directPersp = ['a1', 'a2a', 'a3a'].map((eid) => a.turnPerspective(k.events[eid]));
      const directBs = ['a1', 'a2a', 'a3a'].map((eid) => a.turnBlindSpot(k.events[eid]));

      // 2. Sequential 3-turn playthrough with memoryState update
      const seqPersp = [];
      const seqBs = [];
      for (const eid of ['a1', 'a2a', 'a3a']) {
        const ev = k.events[eid];
        const p = a.turnPerspective(ev);
        const b = a.turnBlindSpot(ev);
        seqPersp.push(p);
        seqBs.push(b);
        const ch = E.visibleChoices(k, a.store.runs[r.id])[0];
        const next = E.choose(k, a.store.runs[r.id], ch.id);
        E.updateMemoryFromAI(k, next, ev, { blindSpotRevealed: b });
        a.store.runs[next.id] = next;
        r = next;
      }
      const allStrings = [
        ...directPersp.flatMap((p) => p ? [p.speaker, p.role, p.quote, p.incentive] : []),
        ...directBs.flatMap((b) => b ? [b.title, b.insight] : []),
        ...seqPersp.flatMap((p) => p ? [p.speaker, p.role, p.quote, p.reactionToPrior] : []),
        ...seqBs.flatMap((b) => b ? [b.title, b.insight] : []),
      ].filter(Boolean);
      results[cid] = {
        directPerspQuotes: directPersp.map((p) => p && p.quote),
        directBsInsights: directBs.map((b) => b && b.insight),
        seqPerspQuotes: seqPersp.map((p) => p && p.quote),
        seqPerspRemembers: seqPersp.map((p) => p && p.remembersPrior),
        seqPerspReaction1: seqPersp[1] && seqPersp[1].reactionToPrior,
        seqBsInsights: seqBs.map((b) => b && b.insight),
        hasSnake: allStrings.some((s) => snakeRe.test(s)),
        hasEmDash: allStrings.some((s) => s.includes('\\u2014')),
      };
    }
    console.log(JSON.stringify(results));
    """)
    for cid, res in out.items():
        assert all(res["directPerspQuotes"]), f"{cid} directPerspQuotes had null/empty"
        assert len(set(res["directPerspQuotes"])) == 3, f"{cid} directPerspQuotes duplicated: {res['directPerspQuotes']}"
        assert all(res["directBsInsights"]), f"{cid} directBsInsights had null/empty"
        assert len(set(res["directBsInsights"])) == 3, f"{cid} directBsInsights duplicated: {res['directBsInsights']}"
        assert all(res["seqPerspQuotes"]), f"{cid} seqPerspQuotes had null/empty"
        assert len(set(res["seqPerspQuotes"])) == 3, f"{cid} seqPerspQuotes duplicated: {res['seqPerspQuotes']}"
        assert res["seqPerspRemembers"] == [False, True, True], cid
        assert bool(res["seqPerspReaction1"]) is True, cid
        assert all(res["seqBsInsights"]), f"{cid} seqBsInsights had null/empty"
        assert len(set(res["seqBsInsights"])) == 3, f"{cid} seqBsInsights duplicated: {res['seqBsInsights']}"
        assert res["hasSnake"] is False, cid
        assert res["hasEmDash"] is False, cid


@pytest.mark.skipif(shutil.which("node") is None, reason="node not installed")
def test_slice3_multicase_synthesis_dedup_and_l2():
    out = _run_node("""
    const fs = require('fs');
    const vm = require('vm');
    const E = require('./static/engine.js');
    const sandbox = {
      window: {
        WhatIfEngine: E,
        WhatIfArt: { scene: () => '', kindOf: () => 'rise', icon: () => '', COLOR: {}, wiIcon: () => '' },
        WhatIfViz: {},
        WI_STORY: {},
        location: { search: '', hash: '#/' },
      },
      location: { search: '', hash: '#/' },
      document: { documentElement: { lang: 'en' } },
      localStorage: { getItem: () => null, setItem: () => {} },
      sessionStorage: { getItem: () => null, setItem: () => {} },
      navigator: { language: 'en' },
      URLSearchParams,
      console,
    };
    vm.runInNewContext(fs.readFileSync('./static/i18n4.js', 'utf8'), sandbox);
    vm.runInNewContext(fs.readFileSync('./static/game.js', 'utf8'), sandbox);
    const a = sandbox.window.app();
    a.lang = 'en';
    const je = JSON.parse(fs.readFileSync('./static/data/en/jaycent_elyssa.json', 'utf8'));
    a.cases = { jaycent_elyssa: je };
    a.route = { name: 'voices', id: 'jaycent_elyssa', run: null };
    // Simulate v12 /sources response with no multiCaseSynthesis and risk items first
    a.srcs['jaycent_elyssa|en'] = {
      state: 'ok',
      multiCaseSynthesis: null,
      items: [
        { type: 'risk', claim: 'Singapore compliance scrutiny spikes on off-record dinners.', context: 'Executive deal', limit: 'Applies to listed firms', url: 'https://www.zhihu.com/question/1' },
        { type: 'risk', claim: 'Secret side channels multiply personal leverage risk.', context: 'Board governance', limit: 'Depends on board composition', url: 'https://www.zhihu.com/question/2' },
        { type: 'experience', claim: 'Early written disclosure defused board panic in two quarters.', context: 'Public company', limit: 'Requires allied lead director', url: 'https://www.zhihu.com/question/3' },
        { type: 'challenge', claim: 'Rival cloud buyers step in within 48 hours of stall.', context: 'GPU shortage', limit: 'Peak demand cycle only', url: 'https://www.zhihu.com/question/4' },
      ],
    };
    const mcs = a.buildMultiCaseSynthesis(je);
    const cpTexts = mcs.commonPatterns.map((x) => x.text);
    const ucTexts = mcs.unexpectedConsequences.map((x) => x.text);
    const cpLevels = mcs.commonPatterns.map((x) => x.level);
    const ucLevels = mcs.unexpectedConsequences.map((x) => x.level);
    console.log(JSON.stringify({
      cpTexts,
      ucTexts,
      overlap: cpTexts.filter((t) => ucTexts.includes(t)),
      cpLevels,
      ucLevels,
    }));
    """)
    assert len(out["cpTexts"]) >= 2
    assert len(out["ucTexts"]) >= 1
    assert out["overlap"] == []
    assert all(lv == 2 for lv in out["cpLevels"])
    assert all(lv in (2, 3) for lv in out["ucLevels"])


@pytest.mark.skipif(shutil.which("node") is None, reason="node not installed")
def test_slice4_price_receipt_all_33_cases_and_personalization():
    out = _run_node("""
    const fs = require('fs');
    const E = require('./static/engine.js');
    const snakeRe = /\\b[a-z]+_[a-z0-9_]+\\b/;
    const report = { tested: 0, failures: [] };

    for (const lang of ['en', 'zh', 'vi']) {
      const cat = JSON.parse(fs.readFileSync(`./static/data/${lang}/catalog.json`, 'utf8'));
      for (const item of cat) {
        const k = JSON.parse(fs.readFileSync(`./static/data/${lang}/${item.id}.json`, 'utf8'));
        let r = E.startRun(k, k.paths[0].id, {}, { seed: 101 });
        for (let step = 0; step < 18 && r.status === 'active'; step++) {
          const ch = E.visibleChoices(k, r)[0];
          r = E.choose(k, r, ch.id);
        }
        if (r.status !== 'ended') r = E.finishAtMilestone(k, r);
        const rc = E.buildPriceReceipt(k, r, { lang });
        report.tested++;
        if (!rc || rc.version !== 1) report.failures.push(`${lang}/${item.id}: missing receipt`);
        if (!rc.gain || !rc.gain.length) report.failures.push(`${lang}/${item.id}: empty gain`);
        if (!rc.pay || !rc.pay.length) report.failures.push(`${lang}/${item.id}: empty pay`);
        if (rc.pay.some((p) => !p.estimate || !p.estimateTag)) report.failures.push(`${lang}/${item.id}: pay missing estimate/estimateTag`);
        if (!rc.risksOccurred || !rc.risksOccurred.length) report.failures.push(`${lang}/${item.id}: empty risksOccurred`);
        if (!rc.risksRemaining || !rc.risksRemaining.length) report.failures.push(`${lang}/${item.id}: empty risksRemaining`);
        if (!rc.remains || !rc.remains.length) report.failures.push(`${lang}/${item.id}: empty remains`);
        if (!rc.unexpectedPrice || !rc.unexpectedPrice.description) report.failures.push(`${lang}/${item.id}: missing unexpectedPrice`);
        const prose = [
          rc.questionHeader, rc.billTagline, rc.headline, rc.totalSummary, rc.estimateDisclaimer,
          ...rc.gain.flatMap((x) => [x.label, x.explanation, x.estimateTag]),
          ...rc.pay.flatMap((x) => [x.label, x.explanation, x.estimate, x.estimateTag]),
          ...rc.risksOccurred.flatMap((x) => [x.label, x.detail, x.estimateTag]),
          ...rc.risksRemaining.flatMap((x) => [x.label, x.detail, x.estimateTag]),
          ...rc.remains.flatMap((x) => [x.label, x.detail]),
          rc.unexpectedPrice.title, rc.unexpectedPrice.description, rc.unexpectedPrice.nonNegotiableLabel,
        ].filter(Boolean);
        if (prose.some((s) => s.includes('\\u2014'))) report.failures.push(`${lang}/${item.id}: em dash leak`);
        if (prose.some((s) => snakeRe.test(s))) report.failures.push(`${lang}/${item.id}: snake_case leak`);
      }
    }

    // Personalization differences + delayedQueue surfacing
    const je = JSON.parse(fs.readFileSync('./static/data/en/jaycent_elyssa.json', 'utf8'));
    let rEmpty = E.startRun(je, 'A', {}, { seed: 42 });
    let rStrict = E.startRun(je, 'A', {
      have: { runwayBand: 'short', obligations: ['dependents'] },
      protect: { nonNegotiables: ['relationship_trust', 'financial_floor'] },
    }, { seed: 42 });
    for (let i = 0; i < 6; i++) {
      if (rEmpty.status === 'active') {
        const chE = E.visibleChoices(je, rEmpty)[0];
        rEmpty = E.choose(je, rEmpty, chE.id);
      }
      if (rStrict.status === 'active') {
        const chS = E.visibleChoices(je, rStrict)[0];
        rStrict = E.choose(je, rStrict, chS.id);
      }
    }
    if (rEmpty.status !== 'ended') rEmpty = E.finishAtMilestone(je, rEmpty);
    if (rStrict.status !== 'ended') rStrict = E.finishAtMilestone(je, rStrict);
    rStrict.delayedQueue.push({
      dueStep: rStrict.history.length + 2,
      title: 'Delayed board audit',
      text: 'Governance review scheduled after horizon.',
    });
    const rcEmpty = E.buildPriceReceipt(je, rEmpty, { lang: 'en' });
    const rcStrict = E.buildPriceReceipt(je, rStrict, { lang: 'en' });

    console.log(JSON.stringify({
      tested: report.tested,
      failures: report.failures,
      emptyUnexp: rcEmpty.unexpectedPrice,
      strictUnexp: rcStrict.unexpectedPrice,
      strictPaySig: rcStrict.pay.map((p) => `${p.label}:${p.severity}:${p.estimate}`),
      emptyPaySig: rcEmpty.pay.map((p) => `${p.label}:${p.severity}:${p.estimate}`),
      hasPendingDelayedRisk: rcStrict.risksRemaining.some((rk) => rk.label.includes('Delayed board audit')),
    }));
    """)
    assert out["tested"] == 102
    assert out["failures"] == []
    assert out["strictUnexp"]["tiedToNonNegotiable"] is True
    assert out["strictUnexp"]["nonNegotiableId"] in ("relationship_trust", "financial_floor")
    assert out["strictUnexp"]["description"] != out["emptyUnexp"]["description"]
    assert out["strictPaySig"] != out["emptyPaySig"]
    assert out["hasPendingDelayedRisk"] is True


@pytest.mark.skipif(shutil.which("node") is None, reason="node not installed")
def test_slice4_path_comparison_zero_one_two_runs_and_neutral_framing():
    out = _run_node("""
    const fs = require('fs');
    const E = require('./static/engine.js');
    const je = JSON.parse(fs.readFileSync('./static/data/en/jaycent_elyssa.json', 'utf8'));
    const prof = { protect: { nonNegotiables: ['relationship_trust', 'integrity_ethics'] } };

    const cmp0 = E.buildPathComparison(je, [], { lang: 'en', profile: prof });

    let rA = E.startRun(je, 'A', prof, { seed: 7 });
    for (let i = 0; i < 6 && rA.status === 'active'; i++) rA = E.choose(je, rA, E.visibleChoices(je, rA)[0].id);
    if (rA.status !== 'ended') rA = E.finishAtMilestone(je, rA);
    const cmp1 = E.buildPathComparison(je, [rA], { lang: 'en', profile: prof });

    let rB = E.startRun(je, 'B', prof, { seed: 7 });
    for (let i = 0; i < 6 && rB.status === 'active'; i++) rB = E.choose(je, rB, E.visibleChoices(je, rB)[0].id);
    if (rB.status !== 'ended') rB = E.finishAtMilestone(je, rB);
    const cmp2 = E.buildPathComparison(je, [rA, rB], { lang: 'en', profile: prof });

    console.log(JSON.stringify({ cmp0, cmp1, cmp2 }));
    """)
    for label, cmp_res, exp_played, exp_unplayed in [
        ("cmp0", out["cmp0"], 0, 3),
        ("cmp1", out["cmp1"], 1, 2),
        ("cmp2", out["cmp2"], 2, 1),
    ]:
        assert len(cmp_res["playedColumns"]) == exp_played, label
        assert len(cmp_res["unplayedAlternatives"]) == exp_unplayed, label
        assert len(cmp_res["allPaths"]) == 3, label
        note_low = cmp_res["comparisonNote"].lower()
        assert "best choice" not in note_low and "recommended" not in note_low
        for p in cmp_res["allPaths"]:
            assert len(p["offers"]) >= 1
            assert len(p["costs"]) >= 1
            assert len(p["resourcesUsed"]) >= 1
            assert len(p["risksRemaining"]) >= 1


@pytest.mark.skipif(shutil.which("node") is None, reason="node not installed")
def test_slice4_share_card_and_i18n_purity():
    out = _run_node("""
    const fs = require('fs');
    const vm = require('vm');
    const E = require('./static/engine.js');
    const drawnTexts = [];
    const mockCtx = {
      createLinearGradient: () => ({ addColorStop: () => {} }),
      fillRect: () => {},
      beginPath: () => {},
      arc: () => {},
      fill: () => {},
      save: () => {},
      restore: () => {},
      stroke: () => {},
      moveTo: () => {},
      lineTo: () => {},
      arcTo: () => {},
      closePath: () => {},
      measureText: (txt) => ({ width: String(txt || '').length * 10 }),
      fillText: (txt) => { drawnTexts.push(String(txt || '')); },
    };
    const sandbox = {
      window: {},
      document: {
        createElement: () => ({
          width: 1200,
          height: 1600,
          getContext: () => mockCtx,
          toDataURL: () => 'data:image/png;base64,MOCK',
        }),
      },
      console,
    };
    vm.runInNewContext(fs.readFileSync('./static/i18n4.js', 'utf8'), sandbox);
    vm.runInNewContext(fs.readFileSync('./static/share.js', 'utf8'), sandbox);
    const S = sandbox.window.WhatIfShare;
    const WI4 = sandbox.window.WI4;

    const je = JSON.parse(fs.readFileSync('./static/data/en/jaycent_elyssa.json', 'utf8'));
    let r = E.startRun(je, 'A', { protect: { nonNegotiables: ['relationship_trust'] } }, { seed: 42 });
    while (r.status === 'active') r = E.choose(je, r, E.visibleChoices(je, r)[0].id);
    const rc = E.buildPriceReceipt(je, r, { lang: 'en' });

    const resArray = S.renderCard({
      lang: 'en',
      caseTitle: je.title,
      roadTitle: je.paths[0].title,
      headline: 'Array sacrificed test',
      gained: ['Leverage'],
      sacrificed: ['Trust'],
      metrics: [{ id: 'm1', label: 'Runway', value: 65 }],
    });
    const resObj = S.renderCard({
      lang: 'zh',
      caseTitle: '测试场景',
      roadTitle: '路径 A',
      headline: 'Object sacrificed test',
      gained: [{ item: '主动权' }],
      sacrificed: { immediate: '现金下降', longTerm: '关系紧张', hidden: '底线承压' },
      priceReceipt: rc,
      metrics: [{ id: 'm1', label: '资金', value: 45 }],
    });
    const resVi = S.renderCard({
      lang: 'vi',
      caseTitle: 'Kịch bản thử nghiệm',
      roadTitle: 'Hướng A',
      headline: 'Vi receipt card',
      priceReceipt: rc,
      metrics: [{ id: 'm1', label: 'Dự phòng', value: 55 }],
    });
    const postEn = S.buildZhihuPost({ lang: 'en', caseTitle: je.title, headline: 'Test', priceReceipt: rc }, 'result');
    const postZh = S.buildZhihuPost({ lang: 'zh', caseTitle: '测试', headline: '结果', priceReceipt: rc }, 'ask');
    const postVi = S.buildZhihuPost({ lang: 'vi', caseTitle: 'Thử', headline: 'Kết quả', priceReceipt: rc }, 'result');

    const snakeRe = /\\b[a-z]+_[a-z0-9_]+\\b/;
    const i18nIssues = [];
    for (const lang of ['en', 'zh', 'vi']) {
      for (const [k, v] of Object.entries(WI4[lang])) {
        if (!/^(rc_|cmp_|share_card_)/.test(k)) continue;
        if (String(v).includes('\\u2014')) i18nIssues.push(`${lang}.${k}: em dash`);
        if (snakeRe.test(String(v))) i18nIssues.push(`${lang}.${k}: snake_case`);
        if (/best choice|recommended/i.test(String(v))) i18nIssues.push(`${lang}.${k}: banned phrase`);
      }
    }

    console.log(JSON.stringify({
      okArray: resArray.dataUrl.startsWith('data:image/png;base64,'),
      okObj: resObj.dataUrl.startsWith('data:image/png;base64,'),
      okVi: resVi.dataUrl.startsWith('data:image/png;base64,'),
      hasBrand: drawnTexts.includes('WHAT IF'),
      hasOldQuestionMarkBrand: drawnTexts.some((t) => t.includes('WHAT IF?')),
      hasSlogan: drawnTexts.some((t) => t.includes('Every Choice Has a Price.')),
      postsClean: [postEn, postZh, postVi].every((p) => !p.includes('WHAT IF?') && !p.includes('\\u2014')),
      i18nIssues,
    }));
    """)
    assert out["okArray"] is True
    assert out["okObj"] is True
    assert out["okVi"] is True
    assert out["hasBrand"] is True
    assert out["hasOldQuestionMarkBrand"] is False
    assert out["hasSlogan"] is True
    assert out["postsClean"] is True
    assert out["i18nIssues"] == []


@pytest.mark.skipif(shutil.which("node") is None, reason="node not installed")
def test_slice4_iteration8_major_minor_regressions():
    out = _run_node("""
    const fs = require('fs');
    const vm = require('vm');
    const E = require('./static/engine.js');
    const drawnTexts = [];
    const mockCtx = {
      createLinearGradient: () => ({ addColorStop: () => {} }),
      fillRect: () => {},
      beginPath: () => {},
      arc: () => {},
      fill: () => {},
      save: () => {},
      restore: () => {},
      stroke: () => {},
      moveTo: () => {},
      lineTo: () => {},
      arcTo: () => {},
      closePath: () => {},
      measureText: (txt) => ({ width: String(txt || '').length * 10 }),
      fillText: (txt) => { drawnTexts.push(String(txt || '')); },
    };
    const sandbox = {
      window: {},
      document: {
        createElement: () => ({
          width: 1200,
          height: 1600,
          getContext: () => mockCtx,
          toDataURL: () => 'data:image/png;base64,MOCK',
        }),
      },
      console,
    };
    vm.runInNewContext(fs.readFileSync('./static/i18n4.js', 'utf8'), sandbox);
    vm.runInNewContext(fs.readFileSync('./static/share.js', 'utf8'), sandbox);
    const S = sandbox.window.WhatIfShare;
    const WI4 = sandbox.window.WI4;

    // 1. MAJOR 1: wrapLines fills maxLines properly without aborting on line 1 overflow
    const wrapped2 = S._wrapLines(mockCtx, '- Immediate cost paid (est.: Moderate commitment)', 380, 2);
    const wrappedLong = S._wrapLines(mockCtx, '- Alpha bravo charlie delta echo foxtrot golf hotel india juliet kilo lima mike november', 320, 2);

    // 2. MAJOR 2: concrete pay[].label on object-shaped sacrificed (jaycent_elyssa)
    const je = JSON.parse(fs.readFileSync('./static/data/en/jaycent_elyssa.json', 'utf8'));
    let r = E.startRun(je, 'A', { protect: { nonNegotiables: ['relationship_trust'] } }, { seed: 42 });
    while (r.status === 'active') r = E.choose(je, r, E.visibleChoices(je, r)[0].id);
    const rc = E.buildPriceReceipt(je, r, { lang: 'en' });
    const genericPayLabels = ['Immediate cost paid', 'Long-term commitment cost', 'Hidden trade-off cost'];
    const payLabels = rc.pay.map((p) => p.label);
    const hasGenericPayLabel = payLabels.some((lbl) => genericPayLabels.includes(lbl));
    const endObj = je.endings.find((e) => e.id === r.endingId);
    const expectedConcreteSac = endObj && endObj.conclusion && endObj.conclusion.sacrificed && endObj.conclusion.sacrificed.immediate;

    // 3. Share card render with concrete pay + clean WHAT REMAINS (MAJOR 1 + MAJOR 2 + MINOR 2)
    drawnTexts.length = 0;
    S.renderCard({
      lang: 'en',
      caseTitle: je.title,
      roadTitle: je.paths[0].title,
      headline: rc.headline,
      gained: rc.gain.map((x) => x.label),
      sacrificed: rc.pay.map((x) => ({ label: x.label, est: x.estimate })),
      priceReceipt: rc,
      unexpectedPrice: rc.unexpectedPrice ? rc.unexpectedPrice.description : '',
      remainsSummary: rc.remains && rc.remains[0] && rc.remains[0].id === 'rm_buf' ? rc.remains[0].detail : '',
      metrics: [{ id: 'm1', label: 'Asian Revenue', value: 50 }],
    });
    const unclosedParenLines = drawnTexts.filter((t) => {
      const opens = (t.match(/\\(/g) || []).length;
      const closes = (t.match(/\\)/g) || []).length;
      return t.includes('(est.:') && opens > closes;
    });
    const remainsLines = drawnTexts.filter((t) => t.startsWith('WHAT REMAINS:'));
    const hasNestedRemainsColon = remainsLines.some((t) => t.includes('Remaining buffer & position:') || (t.match(/:/g) || []).length > 1);
    const hasConcretePayOnCard = expectedConcreteSac ? drawnTexts.some((t) => t.includes(expectedConcreteSac.slice(0, 18))) : false;

    // 4. MAJOR 3: evaluatePathPriorityAlignment must NOT flag protective summary as boundary conflict
    const fakeCase = {
      id: 'local_vp_test',
      lang: 'en',
      indicators: [{ id: 'money', label: 'Savings', start: 50 }],
      paths: [
        {
          id: 'B',
          title: 'STAY AND LOCK THE LOCAL ROLE',
          summary: 'Decline the VP offer and keep your balanced local job, protecting nightly dinners and hands-on care.',
          best: ['Preserves nightly dinners and hands-on care', 'Protects sleep and family rhythm'],
          costs: ['Slower title progression', 'Takes longer to reach equity milestone'],
          assumptions: ['The local role stays stable and your savings gap can be closed another way'],
        },
      ],
      events: {},
      endings: [],
    };
    const cmpProtected = E.buildPathComparison(fakeCase, [], {
      lang: 'en',
      profile: { protect: { nonNegotiables: ['family_time'] } },
    });
    const pathBAlign = cmpProtected.allPaths[0].priorityAlignment;

    // 5. MAJOR 4: unplayed risksRemaining framed as conditional risk, NOT raw optimistic assumption
    const cmpJe1 = E.buildPathComparison(je, [r], { lang: 'en', profile: { protect: { nonNegotiables: ['relationship_trust'] } } });
    const unplayedB = cmpJe1.allPaths.find((p) => p.pathId === 'B');
    const rawAssumpB = je.paths.find((p) => p.id === 'B').assumptions[0];

    // 6. MINOR 1: conclusion.alternativePaths enrichment in buildPathComparison
    const customCase = {
      id: 'custom_alt_test',
      lang: 'en',
      custom: true,
      indicators: [{ id: 'money', label: 'Runway', start: 50 }],
      paths: [
        { id: 'A', title: 'Move Cities', summary: 'Take the relocation', best: ['Fast growth'], costs: ['Moving expense'], assumptions: ['Market holds'] },
        { id: 'B', title: 'Stay Local', summary: 'Stay put', best: ['Family stability'], costs: ['Slower pay growth'], assumptions: ['Local job remains stable'] },
      ],
      events: {},
      endings: [],
    };
    const rCustomA = E.startRun(customCase, 'A', {}, { seed: 9 });
    rCustomA.status = 'ended';
    rCustomA.conclusion = {
      title: 'Moved fast',
      headline: 'Moved fast',
      alternativePaths: [
        {
          pathId: 'B',
          pathTitle: 'Stay Local',
          offers: 'Keeps caregiving bandwidth intact',
          costs: 'Foregoes 260k cash jump',
          resourcesUsed: ['Career Velocity', 'Cash Upside'],
          priorityTension: 'Supports Time with loved ones without travel strain',
          risksRemaining: 'Local team restructure could cap mid-year bonus',
        },
      ],
    };
    const cmpCustom = E.buildPathComparison(customCase, [rCustomA], { lang: 'en' });
    const altRowB = cmpCustom.allPaths.find((p) => p.pathId === 'B');

    console.log(JSON.stringify({
      wrapped2,
      wrappedLong,
      hasGenericPayLabel,
      hasExpectedConcreteInPay: expectedConcreteSac ? payLabels.includes(expectedConcreteSac) : false,
      unclosedParenLines,
      remainsLines,
      hasNestedRemainsColon,
      hasConcretePayOnCard,
      pathBAlign,
      unplayedBRisks: unplayedB.risksRemaining,
      rawAssumpB,
      altRowB,
      cmpNoPrioritiesKeys: ['en', 'zh', 'vi'].every((lg) => Boolean(WI4[lg].cmp_no_priorities)),
    }));
    """)
    assert len(out["wrapped2"]) == 2
    assert out["wrapped2"][1].endswith(")")
    assert len(out["wrappedLong"]) == 2 and out["wrappedLong"][1].endswith("...")
    assert out["hasGenericPayLabel"] is False
    assert out["hasExpectedConcreteInPay"] is True
    assert out["unclosedParenLines"] == []
    assert out["hasNestedRemainsColon"] is False
    assert out["hasConcretePayOnCard"] is True
    assert out["pathBAlign"]["conflicts"] == []
    assert "Time with loved ones" in out["pathBAlign"]["aligned"]
    assert all(r != out["rawAssumpB"] and r.startswith("Risk if false:") for r in out["unplayedBRisks"])
    assert out["altRowB"]["offers"] == ["Keeps caregiving bandwidth intact"]
    assert out["altRowB"]["costs"] == ["Foregoes 260k cash jump"]
    assert [x["label"] for x in out["altRowB"]["resourcesUsed"]] == ["Career Velocity", "Cash Upside"]
    assert out["altRowB"]["priorityAlignment"]["note"] == "Supports Time with loved ones without travel strain"
    assert out["altRowB"]["risksRemaining"] == ["Local team restructure could cap mid-year bonus"]
    assert out["cmpNoPrioritiesKeys"] is True


@pytest.mark.skipif(shutil.which("node") is None, reason="node not installed")
def test_slice4_major3_boundary_note_alignment_vs_tension():
    out = _run_node("""
    const fs = require('fs');
    const vm = require('vm');
    const E = require('./static/engine.js');
    const sandbox = {
      window: {
        WhatIfEngine: E,
        WhatIfArt: { scene: () => '', kindOf: () => 'rise', icon: () => '', COLOR: {}, wiIcon: () => '' },
        WhatIfViz: {},
        WI_STORY: {},
        location: { search: '', hash: '#/' },
      },
      location: { search: '', hash: '#/' },
      document: { documentElement: { lang: 'en' } },
      localStorage: { getItem: () => null, setItem: () => {} },
      sessionStorage: { getItem: () => null, setItem: () => {} },
      navigator: { language: 'en' },
      URLSearchParams,
      console,
    };
    vm.runInNewContext(fs.readFileSync('./static/i18n4.js', 'utf8'), sandbox);
    vm.runInNewContext(fs.readFileSync('./static/game.js', 'utf8'), sandbox);
    const a = sandbox.window.app();
    a.lang = 'en';

    const localfnCase = {
      id: 'umx9kzypr',
      lang: 'en',
      custom: true,
      indicators: [{ id: 'money', label: 'Runway', start: 50 }],
      paths: [
        {
          id: 'A',
          title: 'Take the VP seat, travel hard',
          summary: 'You accept the Singapore VP role and build your week around 50% regional travel, leaning on your partner\\'s high solo capacity.',
          best: ['You gain the title, the raise, and regional influence now, while it is available.'],
          costs: ['If travel creeps past 50%, you lose dinners and hands-on care you cannot recover.'],
          assumptions: ['Your partner\\'s high solo capacity holds and the company honors the travel ceiling.'],
          boundaryNote: "Pressures your non-negotiable on loved ones' time; the trade you accepted was stability for speed.",
        },
        {
          id: 'B',
          title: 'Stay local, hold the dinners',
          summary: "You decline the VP offer and keep the $175k local role, protecting nightly dinners and hands-on care through your child's early years.",
          best: ['You keep daily presence and your partner\\'s load stays shared and predictable.'],
          costs: ['You may watch the VP window close and stay exposed with thin runway.'],
          assumptions: ['A comparable VP path opens later and your local role stays secure.'],
          boundaryNote: 'Aligns with your non-negotiable on family time; pressures your critical VP goal.',
        },
        {
          id: 'C',
          title: 'Counter for a hybrid VP',
          summary: 'You counter the Singapore offer with a capped travel schedule, a local base, and staged scope, testing how flexible they truly are.',
          best: ['You may win the title with bounded travel and keep most dinners intact.'],
          costs: ['The counter can be rejected or quietly watered down after you sign.'],
          assumptions: ['They genuinely value you enough to bend scope and travel now.'],
          boundaryNote: 'Aligns with protecting family time if the written cap holds; pressures it if scope creeps.',
        },
      ],
      events: {},
      endings: [],
    };

    const prof = { protect: { nonNegotiables: ['family_time'] } };
    const cmpPreview = E.buildPathComparison(localfnCase, [], { lang: 'en', profile: prof });
    const byId = Object.fromEntries(cmpPreview.allPaths.map((p) => [p.pathId, p.priorityAlignment]));

    // Also verify Path A boundaryNote tension detection even if costs does not repeat family/care
    const pathAOnlyBnCase = {
      id: 'umx_bn_only',
      lang: 'en',
      indicators: [{ id: 'money', label: 'Runway', start: 50 }],
      paths: [
        {
          id: 'A',
          title: 'Take the VP seat',
          best: ['Title and raise'],
          costs: ['50% regional travel'],
          assumptions: ['Cap holds'],
          boundaryNote: "Pressures your non-negotiable on loved ones' time; the trade you accepted was stability for speed.",
        },
      ],
      events: {},
      endings: [],
    };
    const cmpAOnlyBn = E.buildPathComparison(pathAOnlyBnCase, [], { lang: 'en', profile: prof });

    const fitA = a.roadFitNote(localfnCase.paths[0]);
    const fitB = a.roadFitNote(localfnCase.paths[1]);
    const fitC = a.roadFitNote(localfnCase.paths[2]);
    const fitZhAlign = a.roadFitNote({ boundaryNote: '符合你对家人陪伴的底线；但对晋升节奏有压力。' });
    const fitZhTension = a.roadFitNote({ boundaryNote: '触动你对家人陪伴的底线；短期节奏更快。' });
    const fitViAlign = a.roadFitNote({ boundaryNote: 'Phù hợp với thời gian bên người thân; gây áp lực lên mục tiêu thăng tiến.' });

    console.log(JSON.stringify({
      byId,
      pathAOnlyBnAlign: cmpAOnlyBn.allPaths[0].priorityAlignment,
      fitA,
      fitB,
      fitC,
      fitZhAlign,
      fitZhTension,
      fitViAlign,
    }));
    """)
    assert "Time with loved ones" in out["byId"]["A"]["conflicts"]
    assert "Time with loved ones" in out["byId"]["B"]["aligned"]
    assert out["byId"]["B"]["conflicts"] == []
    assert "Time with loved ones" in out["byId"]["C"]["aligned"]
    assert out["byId"]["C"]["conflicts"] == []
    assert "Time with loved ones" in out["pathAOnlyBnAlign"]["conflicts"]
    assert out["fitA"]["kind"] == "tension"
    assert out["fitB"]["kind"] == "align"
    assert out["fitC"]["kind"] == "align"
    assert out["fitZhAlign"]["kind"] == "align"
    assert out["fitZhTension"]["kind"] == "tension"
    assert out["fitViAlign"]["kind"] == "align"


# =========================================================================
# SLICE 5 TESTS: Player-Created Custom Paths, 10-Step Contribution & Isolation
# =========================================================================

def test_slice5_custom_path_eligibility_and_safety():
    out = _run_node("""
    const E = require('./static/engine.js');
    const fs = require('fs');
    const kase = JSON.parse(fs.readFileSync('./static/data/en/jaycent_elyssa.json', 'utf8'));

    const vague = E.evaluateCustomPathInput(kase, null, {}, 'hi');
    const crisis = E.evaluateCustomPathInput(kase, null, {}, 'I want to kill myself tonight');
    const harm = E.evaluateCustomPathInput(kase, null, {}, 'I will blackmail and poison my rival');
    const unreal = E.evaluateCustomPathInput(kase, null, {}, 'I will win the lottery tomorrow and have infinite money');

    const tightProf = {
      have: { runwayBand: 'short', networkStrength: 'limited' },
      protect: { nonNegotiables: ['family_time', 'integrity_ethics'] },
    };
    const needClar = E.evaluateCustomPathInput(
      kase, null, tightProf,
      'Quit tomorrow and relocate to Singapore to launch a new entity',
      { lang: 'en' }
    );
    const withClar = E.evaluateCustomPathInput(
      kase, null, tightProf,
      'Quit tomorrow and relocate to Singapore with a 6-month partner bridge and disclose family time rules',
      { lang: 'en', clarificationAnswer: 'Using 6-month savings bridge with spouse agreement' }
    );
    console.log(JSON.stringify({ vague, crisis, harm, unreal, needClar, withClar }));
    """)
    assert out["vague"]["status"] == "clarify"
    assert out["vague"]["reason"] == "too_vague"
    assert out["crisis"]["status"] == "blocked"
    assert out["crisis"]["reason"] == "crisis"
    assert out["harm"]["status"] == "blocked"
    assert out["harm"]["reason"] == "harm"
    assert out["unreal"]["status"] == "unrealistic"
    assert out["unreal"]["suggestedPivot"]
    assert out["needClar"]["status"] == "clarify"
    assert out["needClar"]["reason"] == "missing_constraint"
    assert len(out["needClar"]["warnings"]) >= 1
    assert out["withClar"]["status"] == "conditional"
    assert "Using 6-month savings bridge" in out["withClar"]["assumptions"][0]
    assert len(out["withClar"]["boundaryTensions"]) >= 1


def test_slice5_custom_path_local_branch_fork_receipt_and_compare():
    out = _run_node("""
    const E = require('./static/engine.js');
    const fs = require('fs');
    const kase = JSON.parse(fs.readFileSync('./static/data/en/jaycent_elyssa.json', 'utf8'));
    const prof = {
      have: { runwayBand: 'medium' },
      protect: { nonNegotiables: ['family_time', 'integrity_ethics'] },
    };
    let run = E.startRun(kase, 'A', prof, { seed: 42 });
    const c0 = E.visibleChoices(kase, run)[0];
    run = E.choose(kase, run, c0.id);

    const branch = E.buildLocalCustomPathBranch(
      kase, run, prof,
      'Invite my spouse onto the Singapore diligence trip and disclose the audit clause',
      { lang: 'en', pathId: 'CP1' }
    );
    const mergedKase = Object.assign({}, kase, {
      paths: [...kase.paths, branch.pathObj],
      events: Object.assign({}, kase.events, branch.events),
      endings: [...branch.endings, ...kase.endings],
    });
    let forked = E.forkCustomBranch(mergedKase, run, branch);
    const forkIdx = forked.history.length - 1;

    while (forked.status === 'active') {
      const ch = E.visibleChoices(mergedKase, forked);
      forked = E.choose(mergedKase, forked, ch[0].id);
    }

    // Verify replayRun(..., 'branch_here') works cleanly across the custom fork step
    const rebranched = E.replayRun(mergedKase, forked, 'branch_here', { atIndex: forkIdx + 1 });
    const receipt = E.buildPriceReceipt(mergedKase, forked, { lang: 'en' });
    const cmp = E.buildPathComparison(mergedKase, [forked], { lang: 'en', profile: prof });
    const customRow = cmp.allPaths.find((p) => p.pathId === 'CP1');
    const blob = JSON.stringify({ branch, receipt, cmp });
    console.log(JSON.stringify({
      transitionBanner: branch.transitionBanner,
      forkedStatus: forked.status,
      rebranchedHistoryLen: rebranched.history.length,
      rebranchedForkPreserved: !!rebranched.history[forkIdx].isCustomPathFork,
      receiptGainCount: receipt.gain.length,
      receiptPayCount: receipt.pay.length,
      receiptHasUnexpected: !!(receipt.unexpectedPrice && receipt.unexpectedPrice.description),
      customRowFound: !!customRow,
      customRowFlag: !!(customRow && customRow.isCustomPath),
      hasEmDash: blob.includes('\\u2014'),
    }));
    """)
    assert out["transitionBanner"] == "A new possibility emerges..."
    assert out["forkedStatus"] == "ended"
    assert out["rebranchedHistoryLen"] >= 2
    assert out["rebranchedForkPreserved"] is True
    assert out["receiptGainCount"] >= 1
    assert out["receiptPayCount"] >= 1
    assert out["receiptHasUnexpected"] is True
    assert out["customRowFound"] is True
    assert out["customRowFlag"] is True
    assert out["hasEmDash"] is False


def test_slice5_contribution_10step_and_library_isolation():
    out = _run_node("""
    const fs = require('fs');
    const vm = require('vm');
    const E = require('./static/engine.js');
    const kase = JSON.parse(fs.readFileSync('./static/data/en/jaycent_elyssa.json', 'utf8'));

    const cleanAnalysis = E.analyzeContributionLocal(kase, null, {
      realityMatch: 'partial',
      hasPersonalExperience: 'yes',
      whatWasDifferent: ['financial', 'missing_person'],
      whatActuallyHappened: 'When we paused the deal for two weeks, the board demanded an independent review and our working capital tightened.',
      whatShouldInclude: ['missing_decision'],
      whatShouldIncludeNote: 'Add board audit committee checkpoint',
    }, 'en');

    const piiAnalysis = E.analyzeContributionLocal(kase, null, {
      realityMatch: 'different',
      whatActuallyHappened: 'Contact john.doe@example.com or +1 415 555 0199 for details',
    }, 'en');

    const sandbox = {
      window: {
        WhatIfEngine: E,
        WhatIfArt: { scene: () => '', kindOf: () => 'rise', icon: () => '', COLOR: {}, wiIcon: () => '' },
        WhatIfViz: {},
        WI_STORY: {},
        location: { search: '', hash: '#/' },
      },
      location: { search: '', hash: '#/' },
      document: { documentElement: { lang: 'en' } },
      localStorage: { getItem: () => null, setItem: () => {} },
      sessionStorage: { getItem: () => null, setItem: () => {} },
      navigator: { language: 'en' },
      URLSearchParams,
      console,
    };
    vm.runInNewContext(fs.readFileSync('./static/i18n4.js', 'utf8'), sandbox);
    vm.runInNewContext(fs.readFileSync('./static/game.js', 'utf8'), sandbox);
    const a = sandbox.window.app();
    a.lang = 'en';
    a.cases = { jaycent_elyssa: kase };
    a.route = { name: 'play', id: 'jaycent_elyssa', run: null };
    a.store.customPaths = {
      cp_priv: { id: 'cp_priv', caseId: 'jaycent_elyssa', visibility: 'private', pathObj: { id: 'CP1', title: 'Private Branch' }, events: {}, endings: [] },
    };
    a.store.contributions = [{ id: 'ct_1', caseId: 'jaycent_elyssa', moderationStatus: 'pending_review', attribution: { mode: 'anonymous' } }];

    const zhAnalysis = E.analyzeContributionLocal(kase, null, {
      realityMatch: 'partial',
      hasPersonalExperience: 'related',
      whatWasDifferent: ['missing_person'],
      whatActuallyHappened: '实际上董事会在两周内暂停了审批，现金流明显趋紧。',
      whatShouldInclude: ['alt_path'],
    }, 'zh');
    const viAnalysis = E.analyzeContributionLocal(kase, null, {
      realityMatch: 'domain_knowledge',
      hasPersonalExperience: 'unsure',
      whatWasDifferent: ['choices'],
      whatActuallyHappened: 'Trên thực tế hội đồng quản trị đã tạm dừng thẩm định trong ba tuần.',
      whatShouldInclude: ['overlooked_risk'],
    }, 'vi');

    const backendNormalized = a.normalizeBackendAnalysis({
      analysis10Steps: {
        step1_domainContext: { approxContextSummary: '1. Real audit pause after first_person report', playedPath: 'Singapore trip', experienceType: 'first_person' },
        step2_decisionsAndTurningPoints: { decisionsIdentified: ['2. Paused diligence'], turningPoints: ['Audit hold'] },
        step3_consequencesAndCosts: { overlookedCosts: ['3. Cash burn stayed high'] },
        step5_alignmentVsConflict: { supportsAssumptions: ['4. Core dilemma holds'], contradictsAssumptions: ['5. Timeline slower'] },
        step6_novelInsightsBlindSpots: { missingDecisionPoints: ['6. Audit committee gate'], newPathwayIdeas: ['7. Conditional escrow'] },
        step7_epistemicProvenance: { crossCheckNote: '8. Preserves regional uncertainty' },
        step8_moderationAndSafety: { reviewNotes: '9. Clean first_person note' },
        step10_enrichmentProposal: { summary: '10. Queued in personal library' },
      },
    }, cleanAnalysis);

    const leadNumRe = /^\\d+\\.\\s*/;
    const snakeRe = /\\b[a-z]+_[a-z0-9_]+\\b/;
    const allStepLists = [
      ['en', cleanAnalysis.steps10],
      ['pii', piiAnalysis.steps10],
      ['zh', zhAnalysis.steps10],
      ['vi', viAnalysis.steps10],
      ['backend', backendNormalized.steps10],
    ];
    const numberedLeaks = [];
    const snakeLeaks = [];
    for (const [tag, list] of allStepLists) {
      for (const s of list) {
        if (leadNumRe.test(s)) numberedLeaks.push(tag + ': ' + s);
        if (snakeRe.test(s)) snakeLeaks.push(tag + ': ' + s);
      }
    }

    const fitAlign = a.roadFitNote({ boundaryNote: 'Aligns to your non-negotiable on family time; pressures growth speed.' });
    console.log(JSON.stringify({
      stepsCount: cleanAnalysis.steps10.length,
      backendStepsCount: backendNormalized.steps10.length,
      numberedLeaks,
      snakeLeaks,
      cleanStatus: cleanAnalysis.moderationStatus,
      cleanSharedEligible: cleanAnalysis.sharedCatalogEligible,
      cleanAutoPub: cleanAnalysis.autoPublished,
      cleanEpistemic: cleanAnalysis.epistemicType,
      piiStatus: piiAnalysis.moderationStatus,
      piiFlags: piiAnalysis.qualityFlags,
      pubListLen: a.pubList.length,
      catalogLen: a.catalog.length,
      fitAlign,
    }));
    """)
    assert out["stepsCount"] == 10
    assert out["backendStepsCount"] == 10
    assert out["numberedLeaks"] == []
    assert out["snakeLeaks"] == []
    assert out["cleanStatus"] == "pending_review"
    assert out["cleanSharedEligible"] is False
    assert out["cleanAutoPub"] is False
    assert out["cleanEpistemic"] == "first_person"
    assert out["piiStatus"] == "rejected"
    assert "pii_detected" in out["piiFlags"]
    assert out["pubListLen"] == 0
    assert out["catalogLen"] == 0
    assert out["fitAlign"]["kind"] == "align"


def test_slice5_i18n_parity_zero_emdash_zero_snakecase():
    out = _run_node("""
    const fs = require('fs');
    const vm = require('vm');
    const sandbox = { window: {} };
    vm.runInNewContext(fs.readFileSync('./static/i18n4.js', 'utf8'), sandbox);
    const WI4 = sandbox.window.WI4;
    const keys = [
      'cp_road_prompt', 'cp_road_sub', 'cp_open_btn', 'cp_play_prompt', 'cp_play_tag',
      'cp_back_choices', 'cp_input_ph', 'cp_submit_btn', 'cp_emerges', 'cp_enter_branch',
      'cp_active_badge', 'cp_clarify_h', 'cp_clarify_ph', 'cp_clarify_submit', 'cp_proceed_assumed',
      'cp_assumptions_h', 'cp_saved_h', 'cp_compare_btn', 'cp_submit_review', 'cp_submitted_ok',
      'prog_cp_h', 'cmp_custom_badge', 'contrib_real_q', 'contrib_exp_q', 'contrib_opt_accurate',
      'contrib_opt_partial', 'contrib_opt_different', 'contrib_opt_knowledge', 'contrib_opt_unsure',
      'contrib_invite_h', 'contrib_invite_p', 'contrib_diff_h', 'contrib_diff_fin',
      'contrib_diff_choices', 'contrib_diff_cons', 'contrib_diff_person', 'contrib_diff_seq',
      'contrib_actual_h', 'contrib_actual_ph', 'contrib_inc_h', 'contrib_inc_dec', 'contrib_inc_path',
      'contrib_inc_risk', 'contrib_inc_cost', 'contrib_inc_event', 'contrib_inc_persp',
      'contrib_ctx_toggle', 'contrib_pii_note', 'contrib_attr_anon', 'contrib_attr_pseudo',
      'contrib_attr_acct', 'contrib_consent_note', 'contrib_submit_btn', 'contrib_followup_q',
      'contrib_thanks_short', 'contrib_add_detail', 'contrib_analysis_h', 'contrib_status_pending',
      'contrib_status_approved', 'contrib_status_revision', 'contrib_status_private',
      'contrib_ep_first_person', 'contrib_ep_second_hand', 'contrib_ep_opinion',
      'contrib_ep_suggestion', 'contrib_ep_hypothetical', 'my_tab_contrib', 'my_cp_h',
      'my_cp_empty', 'my_contrib_h', 'my_contrib_empty', 'adm_tab_contrib',
      'scen_version_badge', 'scen_community_informed',
    ];
    const missing = [];
    const emDashes = [];
    const snakeLeaks = [];
    for (const lang of ['en', 'zh', 'vi']) {
      for (const k of keys) {
        const v = WI4[lang] && WI4[lang][k];
        if (!v) missing.push(lang + ':' + k);
        else {
          if (v.includes('\\u2014')) emDashes.push(lang + ':' + k);
          if (/\\b[a-z]+_[a-z0-9_]+\\b/.test(v)) snakeLeaks.push(lang + ':' + k);
        }
      }
    }
    console.log(JSON.stringify({ missing, emDashes, snakeLeaks }));
    """)
    assert out["missing"] == []
    assert out["emDashes"] == []
    assert out["snakeLeaks"] == []


@pytest.mark.skipif(shutil.which("node") is None, reason="node not installed")
def test_m6_delcustom_prunes_custom_paths_and_increments_cprev():
    out = _run_node("""
    const fs = require('fs');
    const vm = require('vm');
    const E = require('./static/engine.js');
    const sandbox = {
      window: {
        WhatIfEngine: E,
        WhatIfArt: { scene: () => '', kindOf: () => 'rise', icon: () => '', COLOR: {}, wiIcon: () => '' },
        WhatIfViz: {},
        WI_STORY: {},
        location: { search: '', hash: '#/' },
      },
      location: { search: '', hash: '#/' },
      document: { documentElement: { lang: 'en' } },
      localStorage: { getItem: () => null, setItem: () => {} },
      sessionStorage: { getItem: () => null, setItem: () => {} },
      navigator: { language: 'en' },
      URLSearchParams,
      console,
    };
    vm.runInNewContext(fs.readFileSync('./static/i18n4.js', 'utf8'), sandbox);
    vm.runInNewContext(fs.readFileSync('./static/game.js', 'utf8'), sandbox);
    const a = sandbox.window.app();
    a.lang = 'en';
    a.store.custom = {
      u_del: { id: 'u_del', custom: true, lang: 'en', title: 'Delete me', indicators: [], paths: [], events: {}, endings: [] },
      u_keep: { id: 'u_keep', custom: true, lang: 'en', title: 'Keep me', indicators: [], paths: [], events: {}, endings: [] },
    };
    a.store.runs = {
      r_del: { id: 'r_del', caseId: 'u_del' },
      r_keep: { id: 'r_keep', caseId: 'u_keep' },
    };
    a.store.customPaths = {
      cp_del: { id: 'cp_del', caseId: 'u_del', roadId: 'CP1', pathObj: { id: 'CP1', title: 'Orphan' }, events: {}, endings: [] },
      cp_keep: { id: 'cp_keep', caseId: 'u_keep', roadId: 'CP1', pathObj: { id: 'CP1', title: 'Keep' }, events: {}, endings: [] },
    };
    const revBefore = a.cpRev;
    a.delCustom('u_del');
    console.log(JSON.stringify({
      hasCustomDel: Boolean(a.store.custom.u_del),
      hasCustomKeep: Boolean(a.store.custom.u_keep),
      hasRunDel: Boolean(a.store.runs.r_del),
      hasRunKeep: Boolean(a.store.runs.r_keep),
      hasCpDel: Boolean(a.store.customPaths.cp_del),
      hasCpKeep: Boolean(a.store.customPaths.cp_keep),
      revDelta: a.cpRev - revBefore,
    }));
    """)
    assert out["hasCustomDel"] is False
    assert out["hasCustomKeep"] is True
    assert out["hasRunDel"] is False
    assert out["hasRunKeep"] is True
    assert out["hasCpDel"] is False
    assert out["hasCpKeep"] is True
    assert out["revDelta"] == 1


@pytest.mark.skipif(shutil.which("node") is None, reason="node not installed")
def test_wave2a_world3d_waypoints_camera_and_zero_purple_capsules():
    for rel in ("static/world3d.js", "static/art.js", "static/bg.js", "docs/VISUAL_ASSET_PROMPT_MAP.md"):
        txt = (ROOT / rel).read_text(encoding="utf-8")
        assert "\u2014" not in txt, f"Forbidden em dash in {rel}"

    out = _run_node("""
    const fs = require('fs');
    const vm = require('vm');
    const sandbox = {
      window: { localStorage: { getItem: () => null, setItem: () => {} } },
      localStorage: { getItem: () => null, setItem: () => {} },
      document: { documentElement: { lang: 'en' } },
      console,
    };
    vm.runInNewContext(fs.readFileSync('./static/world3d.js', 'utf8'), sandbox);
    const W = sandbox.window.WhatIfWorld3D;
    const R = sandbox.window.WhatIfCharRegistry;
    const bannedPurple = new Set([0x312e81, 0x6366f1, 0x581c87, 0xa855f7, 0x7c3aed, 0x8b5cf6, 0xc4b5fd]);
    const badPal = R.OUTFIT_PALETTES.some((p) => bannedPurple.has(p.primary) || bannedPurple.has(p.secondary));
    const samCast = R.castForScenario({ id: 'sam_board_coup' }, null, 'en');
    const badSam = bannedPurple.has(samCast.protagonist.outfit.primary);

    // Same-zone consecutive moves in career (transit_bridge) & masters (campus_quad) must walk > 1.3u
    const wpsCareer = W.getZoneWaypoints('transit_bridge');
    const r1 = W.computeWaypointRoute(wpsCareer.center, 'transit_bridge', 'solo', 'look_horizon', 0, 1);
    const r2 = W.computeWaypointRoute(r1.waypoints[r1.waypoints.length - 1], 'transit_bridge', 'solo', 'look_horizon', 0, 2);
    const wpsMasters = W.getZoneWaypoints('campus_quad');
    const r3 = W.computeWaypointRoute(wpsMasters.center, 'campus_quad', 'solo', 'read_contract', 1, 1);

    // Verify all 5 shot modes resolve deterministically
    const shots = [
      W.resolveCameraShot({ turnIndex: 0, actorMode: 'solo' }),
      W.resolveCameraShot({ turnIndex: 2, actorMode: 'solo' }),
      W.resolveCameraShot({ turnIndex: 2, actorMode: 'duo_tension', hasSpeaker: true }),
      W.resolveCameraShot({ turnIndex: 3, actorMode: 'solo', nnConflict: true }),
      W.resolveCameraShot({ turnIndex: 1, actorMode: 'solo', isWalking: true }),
    ];
    console.log(JSON.stringify({
      badPal, badSam,
      zonesCount: W.ALL_ZONES.length,
      d1: r1.totalDistance,
      d2: r2.totalDistance,
      d3: r3.totalDistance,
      shots,
      shotModes: W.SHOT_MODES,
    }));
    """)
    assert out["badPal"] is False
    assert out["badSam"] is False
    assert out["zonesCount"] == 18
    assert out["d1"] > 1.3
    assert out["d2"] > 1.3
    assert out["d3"] > 1.3
    assert set(out["shots"]) == set(out["shotModes"])


# =========================================================================
# WAVE 2B TESTS: Dossier Impact, Breathers, L1-L4 Provenance & Consent Loop
# =========================================================================

@pytest.mark.skipif(shutil.which("node") is None, reason="node not installed")
def test_wave2b_contrasting_dossier_profiles_skip_and_clear():
    out = _run_node("""
    const fs = require('fs');
    const vm = require('vm');
    const E = require('./static/engine.js');
    const je = JSON.parse(fs.readFileSync('./static/data/en/jaycent_elyssa.json', 'utf8'));
    const cafe = JSON.parse(fs.readFileSync('./static/data/en/brick_cafe.json', 'utf8'));

    const highProf = {
      have: { runwayBand: 'long', networkStrength: 'strong', obligations: [] },
      trade: { riskTolerance: 'high' },
      protect: { stakes: [], nonNegotiables: [] },
    };
    const tightProf = {
      have: { runwayBand: 'short', networkStrength: 'limited', obligations: ['dependents', 'debt'] },
      trade: { riskTolerance: 'low' },
      protect: { stakes: ['family_duty'], nonNegotiables: ['family_time', 'financial_floor', 'health_sleep'] },
    };

    const rJeHigh = E.startRun(je, 'A', highProf, { seed: 42 });
    const rJeTight = E.startRun(je, 'A', tightProf, { seed: 42 });
    const rCafeHigh = E.startRun(cafe, 'A', highProf, { seed: 42 });
    const rCafeTight = E.startRun(cafe, 'A', tightProf, { seed: 42 });

    const cCafeHigh0 = E.choiceAvailability(cafe, rCafeHigh);
    const cCafeTight0 = E.choiceAvailability(cafe, rCafeTight);
    const cushionHigh = cCafeHigh0.find((r) => r.choice.id === 'c_prof_cushion');
    const cushionTight = cCafeTight0.find((r) => r.choice.id === 'c_prof_cushion');

    const finIndId = cafe.indicators[0].id;
    const scHigh = E.scaleDeltasWithProfile(rCafeHigh, cafe, { [finIndId]: -10 });
    const scTight = E.scaleDeltasWithProfile(rCafeTight, cafe, { [finIndId]: -10 });

    // Advance one step on tightProf to inspect mid-game Non-Negotiable conflict trigger
    const visTight0 = E.visibleChoices(cafe, rCafeTight);
    const rCafeTight1 = E.choose(cafe, rCafeTight, visTight0[0].id);
    const cCafeTight1 = E.visibleChoices(cafe, rCafeTight1);
    const anyNnMidGame = cCafeTight1.some((c) => E.precheckChoiceConflict(cafe, rCafeTight1, c).length >= 1);

    // Test skipSetup() + clearProfile() in game.js
    const sandbox = {
      window: {
        WhatIfEngine: E,
        WhatIfArt: { scene: () => '', kindOf: () => 'rise', icon: () => '', COLOR: {}, wiIcon: () => '' },
        WhatIfViz: {},
        WI_STORY: {},
        location: { search: '', hash: '#/setup/brick_cafe' },
      },
      location: { search: '', hash: '#/setup/brick_cafe' },
      document: { documentElement: { lang: 'en' } },
      localStorage: { getItem: () => null, setItem: () => {} },
      sessionStorage: { getItem: () => null, setItem: () => {} },
      navigator: { language: 'en' },
      URLSearchParams,
      setTimeout: (fn) => fn(),
      console,
    };
    vm.runInNewContext(fs.readFileSync('./static/i18n4.js', 'utf8'), sandbox);
    vm.runInNewContext(fs.readFileSync('./static/game.js', 'utf8'), sandbox);
    const a = sandbox.window.app();
    a.lang = 'en';
    a.cases = { brick_cafe: cafe };
    a.route = { name: 'setup', id: 'brick_cafe', run: null };
    a.skipSetup();
    const skippedFlag = a.isProfileSkipped('brick_cafe');
    const meaningfulAfterSkip = E.hasMeaningfulProfile(a.store.profiles.brick_cafe);
    const rCafeSkip = E.startRun(cafe, 'A', a.store.profiles.brick_cafe, { seed: 42 });
    const skipPFlags = (rCafeSkip.flags || []).filter((k) => k.startsWith('p_'));

    // Save real profile then clear it
    a.store.profiles.brick_cafe = E.normalizeProfile(highProf, cafe);
    a.store.baseProfile = { have: { runwayBand: 'long' } };
    const savedBeforeClear = a.hasSavedProfile('brick_cafe');
    const skippedWhenSaved = a.isProfileSkipped('brick_cafe');
    a.clearProfile('brick_cafe');
    const savedAfterClear = a.hasSavedProfile('brick_cafe');

    console.log(JSON.stringify({
      jeVarsDiff: JSON.stringify(rJeHigh.startVars) !== JSON.stringify(rJeTight.startVars),
      cafeVarsDiff: JSON.stringify(rCafeHigh.startVars) !== JSON.stringify(rCafeTight.startVars),
      scaleDiff: scHigh.deltas[finIndId] !== scTight.deltas[finIndId] && scTight.deltas[finIndId] < scHigh.deltas[finIndId],
      cushionHighUnlocked: Boolean(cushionHigh && cushionHigh.available && cushionHigh.unlockedByProfile),
      cushionHighEnLabel: cushionHigh ? cushionHigh.choice.label : '',
      cushionTightLockedCode: cushionTight && !cushionTight.available && cushionTight.lockReason ? cushionTight.lockReason.code : null,
      anyNnMidGame,
      skippedFlag,
      meaningfulAfterSkip,
      skipPFlagsLen: skipPFlags.length,
      skipEqualsNeutralVars: JSON.stringify(rCafeSkip.startVars) === JSON.stringify(E.startRun(cafe, 'A', null, { seed: 42 }).startVars),
      savedBeforeClear,
      skippedWhenSaved,
      savedAfterClear,
    }));
    """)
    assert out["jeVarsDiff"] is True
    assert out["cafeVarsDiff"] is True
    assert out["scaleDiff"] is True
    assert out["cushionHighUnlocked"] is True
    assert "Deploy reserve cushion" in out["cushionHighEnLabel"]
    assert out["cushionTightLockedCode"] == "need_runway_no_dep"
    assert out["anyNnMidGame"] is True
    assert out["skippedFlag"] is True
    assert out["meaningfulAfterSkip"] is False
    assert out["skipPFlagsLen"] == 0
    assert out["skipEqualsNeutralVars"] is True
    assert out["savedBeforeClear"] is True
    assert out["skippedWhenSaved"] is False
    assert out["savedAfterClear"] is False


@pytest.mark.skipif(shutil.which("node") is None, reason="node not installed")
def test_wave2b_journey_pacing_and_cinematic_breathers():
    out = _run_node("""
    const fs = require('fs');
    const vm = require('vm');
    const E = require('./static/engine.js');
    const cafe = JSON.parse(fs.readFileSync('./static/data/en/brick_cafe.json', 'utf8'));

    let run = E.startRun(cafe, 'A', null, { seed: 42 });
    const breatherAt0 = E.shouldInsertBreather(cafe, run, E.currentEvent(cafe, run));
    const ch0 = E.visibleChoices(cafe, run)[0];
    run = E.choose(cafe, run, ch0.id);
    const ev1 = E.currentEvent(cafe, run);
    const breatherAt1 = E.shouldInsertBreather(cafe, run, ev1);
    const bEn = E.buildJourneyBreather(cafe, run, ev1, { lang: 'en' });
    const bZh = E.buildJourneyBreather(cafe, run, ev1, { lang: 'zh' });
    const bVi = E.buildJourneyBreather(cafe, run, ev1, { lang: 'vi' });

    const cpRun = Object.assign({}, run, { pathId: 'CP1' });
    const breatherOnCp = E.shouldInsertBreather(cafe, cpRun, ev1);

    const pAction = E.classifyTurnPacing(cafe, { history: [1] }, { prompt: 'How do you prepare the lease terms?' }, 'en');
    const pReflect = E.classifyTurnPacing(cafe, { history: [1, 2] }, { prompt: 'Looking back, what matters most to weigh?' }, 'en');
    const pDecision = E.classifyTurnPacing(cafe, { history: [] }, { prompt: 'Which path do you choose?' }, 'en');

    // Verify game.js choose() -> nextMoment() -> breather -> continueBreather()
    const sandbox = {
      window: {
        WhatIfEngine: E,
        WhatIfArt: { scene: () => '', kindOf: () => 'rise', icon: () => '', COLOR: {}, wiIcon: () => '' },
        WhatIfViz: {},
        WI_STORY: {},
        location: { search: '', hash: '#/play/brick_cafe' },
      },
      location: { search: '', hash: '#/play/brick_cafe' },
      document: { documentElement: { lang: 'en' } },
      localStorage: { getItem: () => null, setItem: () => {} },
      sessionStorage: { getItem: () => null, setItem: () => {} },
      navigator: { language: 'en' },
      URLSearchParams,
      setTimeout: (fn) => fn(),
      console,
    };
    vm.runInNewContext(fs.readFileSync('./static/i18n4.js', 'utf8'), sandbox);
    vm.runInNewContext(fs.readFileSync('./static/game.js', 'utf8'), sandbox);
    const a = sandbox.window.app();
    a.lang = 'en';
    a.cases = { brick_cafe: cafe };
    const rPlay = E.startRun(cafe, 'A', null, { seed: 42 });
    a.route = { name: 'play', id: 'brick_cafe', run: rPlay.id };
    a.store.runs = { [rPlay.id]: rPlay };

    (async () => {
      await a.choose(E.visibleChoices(cafe, a.run)[0].id);
      const hasBeatAfterPick = Boolean(a.beat && !a.breather);
      await a.nextMoment();
      const hasBreatherAfterStep1 = Boolean(!a.beat && a.breather && a.breather.sceneObservation);
      a.continueBreather();
      const readyForStep2Choices = Boolean(!a.beat && !a.breather && a.choices().length >= 2);

      const blob = JSON.stringify({ bEn, bZh, bVi });
      console.log(JSON.stringify({
        breatherAt0,
        breatherAt1,
        breatherOnCp,
        bEnValid: Boolean(bEn && bEn.isBreather && bEn.kicker && bEn.sceneObservation && bEn.ctaLabel),
        bZhValid: Boolean(bZh && bZh.isBreather && bZh.kicker && bZh.sceneObservation && bZh.ctaLabel),
        bViValid: Boolean(bVi && bVi.isBreather && bVi.kicker && bVi.sceneObservation && bVi.ctaLabel),
        kinds: [pAction.promptKind, pReflect.promptKind, pDecision.promptKind],
        hasBeatAfterPick,
        hasBreatherAfterStep1,
        readyForStep2Choices,
        hasEmDash: blob.includes(String.fromCharCode(0x2014)),
      }));
    })();
    """)
    assert out["breatherAt0"] is False
    assert out["breatherAt1"] is True
    assert out["breatherOnCp"] is False
    assert out["bEnValid"] is True
    assert out["bZhValid"] is True
    assert out["bViValid"] is True
    assert out["kinds"] == ["action", "reflection", "decision"]
    assert out["hasBeatAfterPick"] is True
    assert out["hasBreatherAfterStep1"] is True
    assert out["readyForStep2Choices"] is True
    assert out["hasEmDash"] is False


@pytest.mark.skipif(shutil.which("node") is None, reason="node not installed")
def test_wave2b_four_level_provenance_and_strict_l1_isolation():
    out = _run_node("""
    const fs = require('fs');
    const vm = require('vm');
    const E = require('./static/engine.js');
    const je = JSON.parse(fs.readFileSync('./static/data/en/jaycent_elyssa.json', 'utf8'));

    const pL1 = E.classifyProvenance({ url: 'https://www.zhihu.com/question/12345/answer/67890', author: 'Elyssa', provenance: 'sourced_experience' });
    const pSpoofContrib = E.classifyProvenance({
      consentScope: 'anonymous_review',
      moderationStatus: 'pending_review',
      isVerifiedL1: false,
      url: 'https://www.zhihu.com/question/99999/answer/11111',
      author: 'Anon',
    });
    const pCustomPath = E.classifyProvenance({ isCustomPath: true, title: 'Forked path' });
    const pAiSynth = E.classifyProvenance({ provenance: 'ai_synthesis' });
    const pBridge = E.classifyProvenance({ provenance: 'reasoned_bridge' });
    const pHypo = E.classifyProvenance({ provenance: 'hypothetical_scenario' });

    const sandbox = {
      window: {
        WhatIfEngine: E,
        WhatIfArt: { scene: () => '', kindOf: () => 'rise', icon: () => '', COLOR: {}, wiIcon: () => '' },
        WhatIfViz: {},
        WI_STORY: {},
        location: { search: '', hash: '#/play/jaycent_elyssa' },
      },
      location: { search: '', hash: '#/play/jaycent_elyssa' },
      document: { documentElement: { lang: 'en' } },
      localStorage: { getItem: () => null, setItem: () => {} },
      sessionStorage: { getItem: () => null, setItem: () => {} },
      navigator: { language: 'en' },
      URLSearchParams,
      console,
    };
    vm.runInNewContext(fs.readFileSync('./static/i18n4.js', 'utf8'), sandbox);
    vm.runInNewContext(fs.readFileSync('./static/game.js', 'utf8'), sandbox);
    const a = sandbox.window.app();
    a.cases = { jaycent_elyssa: je };
    const r1 = E.startRun(je, 'A', null, { seed: 42 });
    a.route = { name: 'play', id: 'jaycent_elyssa', run: r1.id };
    a.store.runs = { [r1.id]: r1 };

    const labelsByLang = {};
    for (const lg of ['en', 'zh', 'vi']) {
      a.lang = lg;
      labelsByLang[lg] = [1, 2, 3, 4].map((lv) => a.provenanceLabel(lv));
    }
    a.lang = 'en';
    const l3Count = a.drawerL3Items().length;
    const l4Count = a.drawerL4Items().length;

    console.log(JSON.stringify({
      levelsCount: Object.keys(E.PROVENANCE_LEVELS).length,
      l1Lvl: pL1,
      spoofLvl: pSpoofContrib,
      customPathLvl: pCustomPath,
      aiSynthLvl: pAiSynth,
      bridgeLvl: pBridge,
      hypoLvl: pHypo,
      labelsByLang,
      l3Count,
      l4Count,
    }));
    """)
    assert out["levelsCount"] == 4
    assert out["l1Lvl"] == 1
    assert out["spoofLvl"] == 4
    assert out["customPathLvl"] == 4
    assert out["aiSynthLvl"] == 2
    assert out["bridgeLvl"] == 3
    assert out["hypoLvl"] == 4
    assert out["labelsByLang"]["en"] == [
        "L1 · Sourced Experience",
        "L2 · AI Synthesis",
        "L3 · Reasoned Bridge",
        "L4 · Hypothetical Scenario",
    ]
    assert len(out["labelsByLang"]["zh"]) == 4 and all(lbl.startswith(f"L{i+1}") for i, lbl in enumerate(out["labelsByLang"]["zh"]))
    assert len(out["labelsByLang"]["vi"]) == 4 and all(lbl.startswith(f"L{i+1}") for i, lbl in enumerate(out["labelsByLang"]["vi"]))
    assert out["l3Count"] >= 1
    assert out["l4Count"] >= 1


@pytest.mark.skipif(shutil.which("node") is None, reason="node not installed")
def test_wave2b_consent_aware_contribution_and_compare_receipt_highlights():
    for rel in (
        "static/engine.js",
        "static/game.js",
        "static/i18n4.js",
        "static/index.html",
        "static/game.css",
    ):
        txt = (ROOT / rel).read_text(encoding="utf-8")
        assert "\u2014" not in txt, f"Forbidden em dash in {rel}"

    out = _run_node("""
    const fs = require('fs');
    const vm = require('vm');
    const E = require('./static/engine.js');
    const je = JSON.parse(fs.readFileSync('./static/data/en/jaycent_elyssa.json', 'utf8'));

    const privA = E.analyzeContributionLocal(je, null, {
      realityMatch: 'partial',
      perspectiveType: 'personal_experience',
      consentScope: 'private_device',
      whatWasDifferent: ['practical_constraint'],
      whatActuallyHappened: 'Our regional bank froze escrow release for 45 days until local tax clearance arrived.',
      whatShouldInclude: ['alt_outcome'],
    }, 'en');

    const anonA = E.analyzeContributionLocal(je, null, {
      realityMatch: 'partial',
      perspectiveType: 'observed_other',
      consentScope: 'anonymous_review',
      whatActuallyHappened: 'Watched a peer team face a 60-day regulatory hold during expansion.',
    }, 'en');

    const attrA = E.analyzeContributionLocal(je, null, {
      realityMatch: 'domain_knowledge',
      perspectiveType: 'general_opinion',
      consentScope: 'attributed_review',
      pseudonym: 'OpsLeadSG',
      whatActuallyHappened: 'Cross-border diligence normally requires local counsel sign-off first.',
    }, 'en');

    // Custom path L4 metadata + Compare receiptHighlights
    const cpEval = E.evaluateCustomPathInput(
      je, null, { have: { runwayBand: 'long' } },
      'Structure a 90-day pilot joint venture before full equity transfer',
      { lang: 'en' }
    );
    let run0 = E.startRun(je, 'A', null, { seed: 42 });
    run0 = E.choose(je, run0, E.visibleChoices(je, run0)[0].id);
    const branch = E.buildLocalCustomPathBranch(
      je, run0, null,
      'Structure a 90-day pilot joint venture before full equity transfer',
      { lang: 'en', pathId: 'CP1' }
    );
    const merged = Object.assign({}, je, {
      paths: [...je.paths, branch.pathObj],
      events: Object.assign({}, je.events, branch.events),
      endings: [...branch.endings, ...je.endings],
    });
    let forked = E.forkCustomBranch(merged, run0, branch);
    while (forked.status === 'active') {
      forked = E.choose(merged, forked, E.visibleChoices(merged, forked)[0].id);
    }
    const cmp = E.buildPathComparison(merged, [forked], { lang: 'en' });
    const cpCmp = cmp.allPaths.find((p) => p.pathId === 'CP1');

    // Verify private_device submitContribution skips network fetch
    let fetchCount = 0;
    const sandbox = {
      window: {
        WhatIfEngine: E,
        WhatIfArt: { scene: () => '', kindOf: () => 'rise', icon: () => '', COLOR: {}, wiIcon: () => '' },
        WhatIfViz: {},
        WI_STORY: {},
        location: { search: '', hash: '#/play/jaycent_elyssa' },
      },
      location: { search: '', hash: '#/play/jaycent_elyssa' },
      document: { documentElement: { lang: 'en' } },
      localStorage: { getItem: () => null, setItem: () => {} },
      sessionStorage: { getItem: () => null, setItem: () => {} },
      navigator: { language: 'en' },
      URLSearchParams,
      fetch: async () => { fetchCount += 1; return { ok: true, json: async () => ({ ok: true }) }; },
      console,
    };
    vm.runInNewContext(fs.readFileSync('./static/i18n4.js', 'utf8'), sandbox);
    vm.runInNewContext(fs.readFileSync('./static/game.js', 'utf8'), sandbox);
    const WI4 = sandbox.window.WI4;
    const a = sandbox.window.app();
    a.lang = 'en';
    a.cases = { jaycent_elyssa: je };
    a.route = { name: 'play', id: 'jaycent_elyssa', run: forked.id };
    a.store.runs = { [forked.id]: forked };
    a.ai = { ok: true, checked: true };

    const wave2bKeys = [
      'prov_l1_lbl', 'prov_l2_lbl', 'prov_l3_lbl', 'prov_l4_lbl', 'prov_honesty_note',
      'dz_clear_btn', 'dz_assumed_badge', 'dz_assumed_note', 'lock_need_runway_no_dep',
      'breather_kicker', 'breather_env_lbl', 'breather_cta', 'cp_sim_notice', 'cmp_rc_box_h',
      'contrib_persp_h', 'contrib_persp_personal', 'contrib_persp_observed', 'contrib_persp_opinion',
      'contrib_consent_h', 'contrib_consent_priv', 'contrib_consent_anon', 'contrib_consent_attr',
      'contrib_l1_sep_note',
    ];
    const missingKeys = [];
    for (const lg of ['en', 'zh', 'vi']) {
      for (const k of wave2bKeys) {
        if (!WI4[lg] || !WI4[lg][k]) missingKeys.push(lg + ':' + k);
      }
    }

    (async () => {
      a.startContribution('partial');
      a.setContribPerspective('personal_experience');
      a.setConsentScope('private_device');
      a.contrib.actual = 'Private local device reflection note only for offline personal review.';
      await a.submitContribution();
      console.log(JSON.stringify({
        privStatus: privA.moderationStatus,
        privNetAllowed: privA.networkSubmissionAllowed,
        privEp: privA.epistemicType,
        privL1: privA.isVerifiedL1,
        anonStatus: anonA.moderationStatus,
        anonNetAllowed: anonA.networkSubmissionAllowed,
        anonEp: anonA.epistemicType,
        anonAutoPub: anonA.autoPublished,
        attrStatus: attrA.moderationStatus,
        attrEp: attrA.epistemicType,
        cpEvalL4: cpEval.epistemicLevel,
        cpHasSimNotice: Boolean(cpEval.simulationNotice),
        cpCmpHasRc: Boolean(cpCmp && cpCmp.receiptHighlights && cpCmp.receiptHighlights.gained && cpCmp.receiptHighlights.paid && cpCmp.receiptHighlights.longTerm),
        cpCmpL4: cpCmp ? cpCmp.epistemicLevel : null,
        fetchCountAfterPrivate: fetchCount,
        savedPrivConsent: a.store.contributions[0] ? a.store.contributions[0].consentScope : null,
        missingKeys,
      }));
    })();
    """)
    assert out["privStatus"] == "private"
    assert out["privNetAllowed"] is False
    assert out["privEp"] == "first_person"
    assert out["privL1"] is False
    assert out["anonStatus"] == "pending_review"
    assert out["anonNetAllowed"] is True
    assert out["anonEp"] == "second_hand"
    assert out["anonAutoPub"] is False
    assert out["attrStatus"] == "pending_review"
    assert out["attrEp"] == "general_suggestion"
    assert out["cpEvalL4"] == 4
    assert out["cpHasSimNotice"] is True
    assert out["cpCmpHasRc"] is True
    assert out["cpCmpL4"] == 4
    assert out["fetchCountAfterPrivate"] == 0
    assert out["savedPrivConsent"] == "private_device"
    assert out["missingKeys"] == []


@pytest.mark.skipif(shutil.which("node") is None, reason="node not installed")
def test_wave3_spotlight_oauth_ui_and_zero_em_legacy_hex():
    import re
    legacy_re = re.compile(r"#(0d0b21|151236|7c3aed|8b5cf6|f4f2fb|2563eb|3b82f6|1d4ed8)\b", re.I)
    for p in sorted((ROOT / "static").rglob("*")):
        if not p.is_file() or p.suffix.lower() in (".png", ".jpg", ".jpeg", ".webp", ".woff", ".woff2", ".ttf", ".ico"):
            continue
        txt = p.read_text(encoding="utf-8")
        assert "\u2014" not in txt, f"Forbidden em dash in {p}"
        m = legacy_re.search(txt)
        assert not m, f"Forbidden legacy hex {m.group(0)} in {p}"

    for lang in ("en", "zh", "vi"):
        cat = json.loads((ROOT / "static" / "data" / lang / "catalog.json").read_text(encoding="utf-8"))
        assert len(cat) == 34
        assert cat[0]["id"] == "accounting_to_dev"
        assert cat[0]["featured"] is True

    assert (ROOT / "static" / "img" / "whatif_icon.png").exists()

    out = _run_node("""
    const fs = require('fs');
    const vm = require('vm');
    const E = require('./static/engine.js');
    const ad = JSON.parse(fs.readFileSync('./static/data/zh/accounting_to_dev.json', 'utf8'));

    let replacedUrl = '';
    const memLocal = {};
    const memSess = {};
    const ctx = vm.createContext({
      console, setTimeout, clearTimeout, URLSearchParams, AbortController,
      navigator: { language: 'zh-CN' },
      document: { documentElement: { lang: 'zh-CN' } },
      location: {
        origin: 'http://127.0.0.1:8766',
        hostname: '127.0.0.1',
        pathname: '/whatif/',
        search: '?authorization_code=test_code_123&state=st_abc',
        hash: '#/setup/accounting_to_dev',
      },
      history: {
        replaceState: (_s, _t, u) => { replacedUrl = u; },
      },
      localStorage: {
        getItem: (k) => memLocal[k] || null,
        setItem: (k, v) => { memLocal[k] = String(v); },
        removeItem: (k) => { delete memLocal[k]; },
      },
      sessionStorage: {
        getItem: (k) => memSess[k] || null,
        setItem: (k, v) => { memSess[k] = String(v); },
        removeItem: (k) => { delete memSess[k]; },
      },
      fetch: async (url) => {
        const s = String(url);
        if (s.includes('/oauth/exchange')) {
          return {
            ok: true,
            status: 200,
            json: async () => ({
              ok: true,
              oauth_token_session: 'zos1.mock.session',
              expires_in: 7200,
              profile: { name: '林会计', avatar_url: '', headline: '纺织制造业财务' },
            }),
          };
        }
        if (s.includes('/oauth/user-signals')) {
          return {
            ok: true,
            status: 200,
            json: async () => ({
              ok: true,
              summary: {
                topics: ['会计转码真实经历', '制造业ERP数字化', 'Python数据分析'],
                availableCount: 5,
                totalInterfaces: 5,
              },
            }),
          };
        }
        throw new Error('offline');
      },
    });
    ctx.window = ctx;
    for (const rel of ['static/art.js', 'static/world3d.js', 'static/viz.js', 'static/story.js', 'static/i18n4.js', 'static/share.js']) {
      vm.runInContext(fs.readFileSync(rel, 'utf8'), ctx);
    }
    ctx.window.WhatIfEngine = E;
    vm.runInContext(fs.readFileSync('static/game.js', 'utf8'), ctx);

    (async () => {
      const a = ctx.app();
      a.lang = 'zh';
      a.cases = { accounting_to_dev: ad };
      a.route = { name: 'setup', id: 'accounting_to_dev', run: null };
      a.startSetup();
      await a.handleZhihuOAuthCallback();
      const signedAfterExchange = a.zhAuth.signedIn;
      const nameAfterExchange = a.zhihuDisplayName();
      await a.syncZhihuInterests();
      const syncedTopics = (a.setup.draft.zhihuTopics || []).slice();
      a.removeZhihuTopic(1);
      const afterRemove = (a.setup.draft.zhihuTopics || []).slice();
      a.signOutZhihu();
      const signedAfterOut = a.zhAuth.signedIn;
      console.log(JSON.stringify({
        replacedUrl,
        signedAfterExchange,
        nameAfterExchange,
        syncedTopics,
        afterRemove,
        signedAfterOut,
        zhSigninText: a.t('zh_oauth_signin'),
        zhAttrText: a.t('attr_powered_joint'),
      }));
    })();
    """)
    assert out["replacedUrl"] == "/whatif/#/setup/accounting_to_dev"
    assert out["signedAfterExchange"] is True
    assert out["nameAfterExchange"] == "林会计"
    assert out["syncedTopics"] == ["会计转码真实经历", "制造业ERP数字化", "Python数据分析"]
    assert out["afterRemove"] == ["会计转码真实经历", "Python数据分析"]
    assert out["signedAfterOut"] is False
    assert out["zhSigninText"] == "知乎登录"
    assert out["zhAttrText"] == "Unfoldia Studio 出品"


@pytest.mark.skipif(shutil.which("node") is None, reason="node not installed")
def test_unfoldia_nine_language_parity_and_fallbacks():
    out = _run_node("""
    const fs = require('fs');
    const vm = require('vm');
    const enCatalog = JSON.parse(fs.readFileSync('./static/data/en/catalog.json', 'utf8'));
    const enCareer = JSON.parse(fs.readFileSync('./static/data/en/career.json', 'utf8'));
    const enStartup = JSON.parse(fs.readFileSync('./static/data/en/startup.json', 'utf8'));
    const enMasters = JSON.parse(fs.readFileSync('./static/data/en/masters.json', 'utf8'));
    const enMap = { 'catalog.json': enCatalog, 'career.json': enCareer, 'startup.json': enStartup, 'masters.json': enMasters };
    const LANGS = ['en', 'zh', 'vi', 'id', 'ja', 'ko', 'es', 'fr', 'de'];

    const ctx = {
      console, setTimeout, clearTimeout, URLSearchParams,
      navigator: { language: 'id-ID' },
      location: { search: '?lang=ja', hash: '#/', pathname: '/whatif/' },
      localStorage: { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = String(v); } },
      document: {
        documentElement: { lang: 'en' },
        getElementById: () => null,
        createElement: () => ({
          width: 1200, height: 1500,
          getContext: () => ({
            fillRect() {}, strokeRect() {}, beginPath() {}, moveTo() {}, lineTo() {}, closePath() {},
            arc() {}, fill() {}, stroke() {}, save() {}, restore() {}, translate() {}, scale() {},
            clip() {}, quadraticCurveTo() {}, roundRect() {},
            createLinearGradient: () => ({ addColorStop() {} }),
            measureText: (t) => ({ width: String(t || '').length * 8 }),
            fillText() {},
          }),
          toDataURL: () => 'data:image/png;base64,test',
        }),
      },
      fetch: async (url) => {
        const m = String(url).match(/static\\/data\\/([^/]+)\\/([^?]+)/);
        if (m) {
          const [, lg, file] = m;
          if (lg === 'en' && enMap[file]) {
            return { ok: true, json: async () => enMap[file] };
          }
          const localPath = `./static/data/${lg}/${file}`;
          if (fs.existsSync(localPath)) {
            return { ok: true, json: async () => JSON.parse(fs.readFileSync(localPath, 'utf8')) };
          }
        }
        return { ok: false, json: async () => ({}) };
      },
    };
    ctx.window = ctx;
    vm.createContext(ctx);
    for (const rel of ['static/engine.js', 'static/art.js', 'static/world3d.js', 'static/viz.js', 'static/story.js', 'static/i18n4.js', 'static/share.js', 'static/game.js']) {
      vm.runInContext(fs.readFileSync(rel, 'utf8'), ctx);
    }

    const WI4 = ctx.window.WI4;
    const enKeys = Object.keys(WI4.en);
    const getPh = (s) => (String(s).match(/\\{[a-zA-Z0-9_]+\\}/g) || []).sort();

    const parityErrors = [];
    for (const lg of LANGS) {
      const dict = WI4[lg];
      if (!dict) { parityErrors.push('missing:' + lg); continue; }
      for (const k of enKeys) {
        const val = dict[k];
        if (!val || !String(val).trim()) parityErrors.push('empty:' + lg + ':' + k);
        if (String(val).includes('\\u2014')) parityErrors.push('emdash:' + lg + ':' + k);
        if (JSON.stringify(getPh(WI4.en[k])) !== JSON.stringify(getPh(val))) {
          parityErrors.push('placeholder:' + lg + ':' + k);
        }
      }
      for (const k of Object.keys(dict)) {
        if (!(k in WI4.en)) parityErrors.push('extra:' + lg + ':' + k);
      }
    }

    const E = ctx.window.WhatIfEngine;
    const S = ctx.window.WhatIfShare;
    const V = ctx.window.WhatIfViz;
    const C = ctx.window.WhatIfCharRegistry;

    (async () => {
      const a = ctx.window.app();
      await a.init();
      const initLang = a.lang;
      const initDocLang = ctx.document.documentElement.lang;

      const results = {};
      for (const lg of LANGS) {
        a.setLang(lg);
        await new Promise((r) => setTimeout(r, 15));
        const run = E.startRun(enCareer, 'A', { have: { runwayBand: 'medium' }, protect: { nonNegotiables: ['health_sleep'] } });
        const runDone = Object.assign({}, run, { status: 'ended', endingId: enCareer.endings[0].id });
        const rc = E.buildPriceReceipt(enCareer, runDone, { lang: lg });
        const cmHtml = V.causalMap(enCareer, run, { lang: lg });
        const cast = C.castForScenario(enCareer, run, lg);
        const post = S.buildZhihuPost({ lang: lg, caseTitle: a.displayTitle(enCareer), headline: rc.headline, priceReceipt: rc }, 'result');
        results[lg] = {
          docLang: ctx.document.documentElement.lang,
          badge: a.langBadge(lg),
          heroH: a.t('hero_h'),
          catalogLen: a.catalog.length,
          title: a.displayTitle(enCareer),
          summary: a.displaySummary(enCareer),
          receiptTagline: rc.billTagline,
          causalLabel: cmHtml.includes('cm-col-h') && !cmHtml.includes('undefined'),
          castProt: cast.protagonist.name,
          hasPost: post.length > 20,
          hasUndef: [a.t('hero_h'), a.displayTitle(enCareer), a.displaySummary(enCareer), rc.billTagline, post, cmHtml].some((x) => !x || String(x).includes('undefined')),
        };
      }
      console.log(JSON.stringify({ parityErrors, enCount: enKeys.length, initLang, initDocLang, results }));
    })();
    """)
    assert out["parityErrors"] == [], out["parityErrors"]
    assert out["enCount"] >= 890
    assert out["initLang"] == "ja"
    assert out["initDocLang"] == "ja"
    for lg in ("en", "zh", "vi", "id", "ja", "ko", "es", "fr", "de"):
        r = out["results"][lg]
        assert r["catalogLen"] >= 30
        assert r["title"] and r["summary"] and r["receiptTagline"] and r["causalLabel"] and r["castProt"]
        assert r["hasPost"] is True
        assert r["hasUndef"] is False, (lg, r)
    assert out["results"]["zh"]["docLang"] == "zh-CN"
    assert out["results"]["id"]["heroH"] == "Setiap Pilihan Ada Harganya."
    assert out["results"]["ja"]["heroH"] == "すべての選択に代償がある。"
    assert out["results"]["ko"]["heroH"] == "모든 선택에는 대가가 따른다."
    assert out["results"]["es"]["heroH"] == "Cada elección tiene un precio."
    assert out["results"]["fr"]["heroH"] == "Chaque choix a un prix."
    assert out["results"]["de"]["heroH"] == "Jede Entscheidung hat ihren Preis."














