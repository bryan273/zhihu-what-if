# WHAT IF? Scenario Architecture & Branching Graph (v5)

This document defines the rebuilt multi-path scenario architecture for all three authored cases (`career`, `startup`, `masters`) and the 12 reusable shared event families.

## 1. Global Structural Targets

- **Independent path lifecycles:** Each case has 3 distinct initial paths (`A`, `B`, `C`) that never teleport into unrelated lifecycles. Cross-path transitions occur only when explicitly earned by decisions, state thresholds, and hard prerequisites.
- **Node & chapter density:**
  - Case 01 (`career`): **30 authored nodes**, **9 chapters**, **8 endings**
  - Case 02 (`startup`): **32 authored nodes**, **10 chapters**, **8 endings**
  - Case 03 (`masters`): **36 authored nodes**, **11 chapters**, **9 endings**
- **Probabilistic outcome pools:** Every major decision point resolves through a 2 to 4 outcome conditional pool (normalized to 100%) rather than a single fixed transition.
- **Recovery routes:** Adverse outcomes (visa delay, rejection, funding gap, customer churn, hiring freeze, co-founder split) always unlock concrete recovery or pivot nodes rather than dead-ending abruptly.

---

## 2. Case 01: Career Abroad vs Staying (`career`)

Core question: *Should I move abroad, stay and build locally, or run a time-boxed dual-market search?*

### Path A: Move Abroad (`ca_a1` .. `ca_a10` + recovery)
1. `ca_a1` (Month 0 · Opportunity Signal): Recruiter outreach, alumni referral, or cold target shortlist.
2. `ca_a2` (Month 1 · Eligibility & Sponsorship Check): Work authorization, language threshold, credential recognition, relocation reserve.
3. `ca_a3` (Month 2 · Recruitment Funnel): Screening & technical/behavioral rounds; outcomes vary by readiness, referral, and market climate.
4. `ca_a4` (Month 3 · Pipeline Recovery / Waitlist): Triggered on rejection, freeze, or waitlist; choose targeted upskill, wider country list, or pivot local.
5. `ca_a5` (Month 4 · Offer Quality Audit): Strong offer, lowball/unclear probation, or offer pulled; evaluate written terms before committing.
6. `ca_a6` (Month 5 · Relocation & Visa Gate): Hard constraint gate on sponsorship + relocation cash buffer; outcomes cover clean clearance, administrative delay, or cost shock.
7. `ca_a7` (Month 6 · Visa Delay & Contingency): Recovery route when paperwork stalls or costs spike (remote start, defer date, or step back).
8. `ca_a8` (Month 9 · First 90 Days Abroad): Onboarding, live-meeting language friction, supportive vs unclear management.
9. `ca_a9` (Month 12 · Family & Isolation Crossroad): Long-distance obligations, cultural fatigue, or deepening local roots.
10. `ca_a10` (Month 18 · International Review): Promotion, internal switch, third-country move, or planned return home.

### Path B: Stay and Build Locally (`ca_b1` .. `ca_b9`)
1. `ca_b1` (Month 0 · Local Career Audit): Map internal ceiling vs external local demand.
2. `ca_b2` (Month 2 · Positioning & Skill Gap): Close technical/domain gap or leverage existing network.
3. `ca_b3` (Month 4 · Local Hiring & Internal Pitch): Compete for senior scope or external local offer under current market climate.
4. `ca_b4` (Month 5 · Local Offer & Negotiation): Evaluate title, cash comp, manager track record, or hiring freeze recovery.
5. `ca_b5` (Month 8 · First 90 Days in New Scope): Deliver visible results, handle restructuring, or navigate poor leadership.
6. `ca_b6` (Month 11 · Financial & Asset Compounding): Savings growth, housing/family stability, or salary plateau.
7. `ca_b7` (Month 14 · Career Inflection): Unexpected mentor, reorg shock, or stretch leadership mandate.
8. `ca_b8` (Month 16 · International Door Reopens): Conditional on readiness/network/savings: internal transfer, overseas recruiter, or staying grounded.
9. `ca_b9` (Month 18 · Local Horizon Review): Deepen local track, take cross-border transfer, or launch fresh abroad search with stronger leverage.

### Path C: Dual-Market Search (`ca_c1` .. `ca_c8`)
1. `ca_c1` (Week 0 · Dual Search Architecture): Set weekly capacity cap, confidentiality boundary, and hard decision date.
2. `ca_c2` (Week 3 · Parallel Applications & Fatigue): Manage simultaneous interviews across time zones without burning out current job performance.
3. `ca_c3` (Week 6 · Asymmetric Market Response): One market replies first, both reply, or neither replies (with overload recovery).
4. `ca_c4` (Week 8 · Deadline Collision): Early exploding offer clashes with slower overseas final round.
5. `ca_c5` (Week 10 · Offer Comparison & Leverage): Compare real net purchasing power, visa risk, and role scope.
6. `ca_c6` (Week 11 · Dual Recovery & Reset): Triggered if an offer is withdrawn or deadlines collapse; preserve current role or refocus one market.
7. `ca_c7` (Week 12 · Commitment Gate): Earned transition into Abroad Relocation (`ca_a6` if overseas offer + eligibility hold), Local Execution (`ca_b5` if local offer holds), or structured deferral.
8. `ca_c8` (Month 6 · Post-Decision Reflection): Audit whether keeping options open improved terms or cost momentum.

### Shared / World Events (Case 01)
- `ca_sh_freeze` (Market hiring freeze), `ca_sh_mentor` (Unexpected industry mentor), `ca_sh_family` (Urgent family obligation).

---

## 3. Case 02: Quit Job vs Startup (`startup`)

Core question: *Should I quit and go all-in, build on the side first, or validate and align a co-founder before resigning?*

### Path A: Quit and Go All-In (`st_a1` .. `st_a11`)
1. `st_a1` (Month 0 · The Leap & Runway Baseline): Lock personal burn rate, notice period, and emergency floor.
2. `st_a2` (Month 1 · Customer Discovery): Structured problem interviews vs building in isolation; outcomes distinguish pain+budget, polite praise, or no demand.
3. `st_a3` (Month 2 · Problem Validation Gate): Narrow segment vs pivot problem vs keep broad vision.
4. `st_a4` (Month 3 · Narrow MVP vs Scope Creep): Ship lean prototype vs over-engineer; technical delay and competitor outcomes.
5. `st_a5` (Month 4 · First Launch & Acquisition): Early adopters, low conversion, or distribution silence.
6. `st_a6` (Month 6 · Revenue Reality Check): First paying users vs one-off sales vs refunds; revenue does not automatically equal PMF.
7. `st_a7` (Month 8 · Retention & PMF Signals): Repeat usage, high churn, or workflow friction requiring product surgery.
8. `st_a8` (Month 9 · Team & Co-founder Dynamics): Alignment under pressure, execution bottleneck, or key contributor exit.
9. `st_a9` (Month 10 · Investor & Funding Discussions): Term sheet with harsh control clauses, polite pass, or delayed diligence.
10. `st_a10` (Month 11 · Runway Crisis & Bridge): Cut burn, sell consulting bridge, pivot, or plan orderly wind-down.
11. `st_a11` (Month 12 · Strategic Review): Scale niche business, raise, pivot, or transition back to employment with reputation intact.

### Path B: Build on the Side (`st_b1` .. `st_b9`)
1. `st_b1` (Month 0 · Time Budget & Employer IP Audit): Check employment contract, moonlighting rules, and weekly hour ceiling.
2. `st_b2` (Month 2 · Micro-Experiments While Employed): Landing page, manual concierge test, or customer interviews after work.
3. `st_b3` (Month 4 · Employer & Energy Friction): Peak work quarter collides with side-project bugs; protect primary income or push through.
4. `st_b4` (Month 6 · Side MVP & First Paid Pilot): Convert real users on weekends without violating employer boundaries.
5. `st_b5` (Month 8 · Traction vs Capacity Ceiling): Demand grows faster than spare hours; narrow scope, hire contractor, or negotiate part-time.
6. `st_b6` (Month 9 · Side-Project Stall Recovery): Triggered when weekend progress stalls; diagnose distribution or pause cleanly.
7. `st_b7` (Month 10 · Employer Conflict / Compliance Check): Manager notices fatigue or adjacent overlap; resolve transparently or sunset project.
8. `st_b8` (Month 11 · Go / No-Go Resignation Gate): Hard evidence + runway threshold check; never auto-converts to full-time without runway/validation.
9. `st_b9` (Month 12 · Side Horizon Outcome): Sustainable indie revenue, disciplined full-time transition, or clean return to career focus.

### Path C: Validate & Co-founder First (`st_c1` .. `st_c9`)
1. `st_c1` (Month 0 · Founder Readiness Audit): Identify skill gaps, financial floor, and non-negotiable values.
2. `st_c2` (Month 2 · Co-founder Search): Network referrals, hackathon/community collaborators, or no strong match yet.
3. `st_c3` (Month 4 · Compatibility Trial Sprint): Run a 4-week joint build/sales test before signing anything.
4. `st_c4` (Month 6 · Joint Customer Paid Pilot): Test willingness to pay together; verbal enthusiasm vs signed pilot.
5. `st_c5` (Month 7 · Partnership Friction Recovery): Resolve misaligned ambition, pace mismatch, or partner drop-out.
6. `st_c6` (Month 8 · Roles, Equity & Vesting): Draft vesting cliff, IP ownership, and decision deadlock rules (verify legal counsel).
7. `st_c7` (Month 10 · Pre-Commitment Reality Check): Compare validated traction and runway against current job stability.
8. `st_c8` (Month 11 · Commitment Decision): Commit full-time together, extend side validation, or dissolve partnership amicably.
9. `st_c9` (Month 12 · Post-Alignment Review): First operational quarter or disciplined decision to remain employed.

### Shared / World Events (Case 02)
- `st_sh_churn` (Key early customer churns), `st_sh_comp` (Well-funded competitor launches), `st_sh_cost` (Personal unexpected expense shock).

---

## 4. Case 03: Master's Abroad vs Work First (`masters`)

Core question: *Should I pursue a Master's abroad first, work before studying, or combine employment with academic preparation?*

### Path A: Study First (`ma_a1` .. `ma_a14`)
1. `ma_a1` (Month 0 · Degree Strategy & Necessity): Clarify career vs research purpose, target country, and whether work experience would beat a degree.
2. `ma_a2` (Month 1 · Eligibility & Profile Audit): GPA, prerequisites, language score, references, and shortlist realism.
3. `ma_a3` (Month 3 · Application Preparation): Statements, recommenders (may agree or delay), language exam retake, application fee budget.
4. `ma_a4` (Month 5 · Submission Window): Early submission, deadline rush, narrowed shortlist, or missed deadline recovery.
5. `ma_a5` (Month 7 · Admission Results Pool): Admitted, conditional admission, waitlisted, or rejected (never guaranteed).
6. `ma_a6` (Month 8 · Rejection / Waitlist Recovery): Reassess goal, work 1 year, appeal/hold waitlist, or switch lower-barrier intake.
7. `ma_a7` (Month 8 · Scholarship Competition Pool): Separate from admission; wanting funding never guarantees winning (full, partial, none, waitlist).
8. `ma_a8` (Month 9 · Mandatory Funding Gap Gate): Full cost tally (tuition, living, insurance, deposit, visa, reserve); hard constraint prevents enrollment without viable funding.
9. `ma_a9` (Month 10 · Visa & Pre-Departure Gate): Financial proof, administrative processing delay, or refusal scenario (verify official immigration rules).
10. `ma_a10` (Month 12 · First Semester Reality): Coursework intensity, language friction in seminars, supervisor/cohort fit, unexpected living costs.
11. `ma_a11` (Month 16 · Academic & Thesis Progress): Strong research lead, tough core course, thesis delay, or scholarship GPA renewal risk.
12. `ma_a12` (Month 20 · Internship & Work Authorization): Career fair, portfolio/networking, employer sponsorship constraints.
13. `ma_a13` (Month 23 · Visa & Job Crunch Recovery): Fallback plan if local offers stall before post-study window closes.
14. `ma_a14` (Month 24 · Graduation Transition): Overseas offer, PhD/research continuation, planned return home, or adjacent role pivot.

### Path B: Work First (`ma_b1` .. `ma_b10`, Strictly Isolated from First Semester)
1. `ma_b1` (Month 0 · Target Role & Skill Gap): Map entry requirements vs current portfolio without enrolling in school.
2. `ma_b2` (Month 2 · Job Search Strategy): Strategic referrals, portfolio upgrade, or broad applications under current hiring climate.
3. `ma_b3` (Month 4 · Recruitment & Interviews): Assessments, interviews, rejection/silence, or unexpected referral.
4. `ma_b4` (Month 5 · Offer Quality & Negotiation): Strong fit, low pay, unstable contract, or extended search recovery.
5. `ma_b5` (Month 8 · First 90 Days at Work): Onboarding, manager quality, probation expectations, workload reality.
6. `ma_b6` (Month 12 · 6 to 18 Month Career & Savings): Real income compounding, skill acceleration, promotion, or restructuring/stagnation.
7. `ma_b7` (Month 15 · Financial & Goal Reassessment): Compare actual savings, family obligations, and whether a Master's still adds leverage.
8. `ma_b8` (Month 17 · Employer Support or Re-Entry Fork): Employer tuition sponsorship, promotion making degree unnecessary, or decision to apply for Master's.
9. `ma_b9` (Month 20 · Master's Re-Entry Gate): If user chooses to apply later, faces real admission + funding + opportunity-cost check (no guaranteed admission).
10. `ma_b10` (Month 24 · Work-First Crossroads): Advance career without Master's, resign with savings to study, defer, or pursue part-time/local credential.

### Path C: Work + Prepare / Defer (`ma_c1` .. `ma_c9`, Preserves Employment & Savings)
1. `ma_c1` (Month 0 · Dual-Track Capacity Plan): Set weekly study hours, language exam timeline, and monthly savings target alongside full-time work.
2. `ma_c2` (Month 3 · Language & Profile Sprint): Balance exam prep and academic portfolio while keeping job performance solid.
3. `ma_c3` (Month 6 · Workload & Personal Collision): Overtime season or family demand clashes with exam/application deadlines.
4. `ma_c4` (Month 8 · Savings & Scholarship Hunt): Audit accumulated savings and check scholarship eligibility rules (some restrict age/work gaps).
5. `ma_c5` (Month 10 · Dual-Track Application Submission): Apply selectively while employed, or defer one more cycle if readiness is low.
6. `ma_c6` (Month 12 · Admission & Funding Outcomes): Probabilistic draw preserving accumulated `cash_runway` and `experience`.
7. `ma_c7` (Month 13 · Recovery on Missed Target): Handle rejection, missed language score, or unviable funding without losing job security.
8. `ma_c8` (Month 14 · Accept, Defer, or Stay Employed): Weigh confirmed funding gap against current salary and promotion trajectory.
9. `ma_c9` (Month 18 · Transition Review): Enter study with verified reserve, remain on strengthened work track, or pivot destination.

### Shared / World Events (Case 03)
- `ma_sh_fx` (Tuition / FX cost spike), `ma_sh_ref` (Unexpected mentor / alumni referral), `ma_sh_policy` (Visa / post-study rule tightening).

---

## 5. Twelve Shared Event Families (Contextualized, Never Duplicated Blindly)

| # | Family | Case 01 (`career`) | Case 02 (`startup`) | Case 03 (`masters`) |
|---|---|---|---|---|
| 1 | Deadline collision | `ca_c4` (Dual offer clocks) | `st_b3` (Day job vs launch) | `ma_c3` (Overtime vs exam) |
| 2 | Financial shock | `ca_a6` (Relocation cost spike) | `st_sh_cost` (Personal expense shock) | `ma_sh_fx` (FX / tuition jump) |
| 3 | Unexpected mentor | `ca_sh_mentor` (Industry sponsor) | `st_c2` (Seasoned operator) | `ma_sh_ref` (Alumni advisor) |
| 4 | Market shift | `ca_sh_freeze` (Hiring freeze) | `st_sh_comp` (Competitor launch) | `ma_b3` (Grad market cools) |
| 5 | Policy change | `ca_a6` (Sponsorship rule tighten) | `st_b7` (IP/compliance review) | `ma_sh_policy` (Post-study visa change) |
| 6 | Workload conflict | `ca_c2` (Timezone interview drain) | `st_b5` (Traction vs spare hours) | `ma_c3` (Work peak vs SOP prep) |
| 7 | Family obligation | `ca_sh_family` (Care need at home) | `st_a10` (Household cash floor) | `ma_b7` (Family support shift) |
| 8 | Unexpected opportunity | `ca_b8` (Internal transfer) | `st_a9` (Strategic pilot lead) | `ma_b8` (Employer tuition aid) |
| 9 | Network referral | `ca_a1` (Alumni intro) | `st_c2` (Warm co-founder intro) | `ma_b3` (Colleague job referral) |
| 10 | Loss of opportunity | `ca_c6` (Offer withdrawn) | `st_sh_churn` (Anchor client leaves) | `ma_a5` (Waitlist closes) |
| 11 | Delayed decision | `ca_a7` (Visa admin hold) | `st_a9` (Slow investor diligence) | `ma_a5` (Delayed admission review) |
| 12 | Capacity constraint | `ca_a8` (Language meeting fatigue) | `st_a8` (Founder burnout) | `ma_a10` (First-term overload) |
