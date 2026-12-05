# Research & Scenario Design Report: Should I Quit Accounting and Become a Programmer?

> **Scenario ID**: `accounting_to_dev` (`en`, `zh`, `vi`)  
> **Protagonist Baseline**: Accounting intern at a textile manufacturing factory in China, weighing a career transition into software development while worried about survivorship bias on Zhihu.  
> **Research Date**: 2026-12-06  
> **Epistemic Standard**: All Zhihu accounts (`L1`), employer/JD observations (`L1/D`), official/industry reports (`L1/E`), and practitioner syntheses (`L2/F`) are separated strictly from scenario inferences (`L3`) and simulated player consequences (`L4`). Zero probabilities of success, failure rates, or fake testimonials are fabricated.

---

## 1. Research Findings & Source Inventory (Type A to Type H Classification)

Evidence was gathered via the **Official Zhihu Search API** across five targeted query buckets (36 clean non-promo results in `success_accounting_dev`, 53 in `failed_abandoned_return`, 23 in `mixed_regretted`, 23 in `market_reality`, and 35 in `textile_erp_hybrid` after automated and manual filtering of bootcamp/training agency advertisements) supplemented by web research into China MIIT software industry reports, MyCOS employment tracking, recruitment benchmarks, and textile manufacturing digitalization practices.

### Evidence Classification Legend
- **Type A (First-hand success experience)**: Person directly reports transitioning from accounting/finance or non-CS background into software development or hybrid data/ERP roles.
- **Type B (First-hand unsuccessful experience)**: Person directly reports failing to learn, failing interviews/probation, running out of runway, abandoning the switch, or returning to their prior field.
- **Type C (First-hand mixed or regretted experience)**: Person entered tech or an adjacent IT role, but encountered low pay, outsourcing instability, 996/PUA burnout, heavy travel, or regret.
- **Type D (Employer & recruitment evidence)**: Actual job descriptions (JDs), hiring filters, and recruitment platform pricing vs realized salaries.
- **Type E (Official industry evidence)**: MIIT software sector statistics, MyCOS Graduate Employment tracking, and national manufacturing digitalization policy.
- **Type F (Expert & practitioner interpretation)**: Practitioners explaining learning bottlenecks ("tutorial trap") or factory ERP/MES integration failures.
- **Type G (AI / design inference, `L3`)**: Analytical bridge synthesizing multiple sources (never labeled as a real individual).
- **Type H (Hypothetical simulation, `L4`)**: Interactive scenario event/consequence designed to test user trade-offs.

### Curated Primary Evidence Inventory (24 Verified Real Sources)

| ID | Type | Author / Source | Date | Title & Verified URL | Core Evidence & Limitations |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `e_a1` | Type A | `合十遇到知行合一` (76 votes) | 2021-09-04 | [一个28岁的会计男转行程序猿的心路历程](https://zhuanlan.zhihu.com/p/261083131) | Audit/factory accounting for 3+ years, alienated by factory reconciliation friction; took third-party study loan for 5-month Java bootcamp at 28, got dev role; daily reality is requirements, code, and fixing bugs. Single pre-2022 boom-era account; carries debt pressure. |
| `e_a2` | Type A | `布欧` (104 votes) | 2024-01-09 | [有没有工作了很多年之后,跨领域转型成功的,可以分享一下心路历程么?](https://www.zhihu.com/question/638706900/answer/3356068193) | Over age 35, years of finance/audit experience; leveraged English docs and enterprise business-process knowledge to self-study Java/Spring Boot/Vue and deploy a mini-program on a rented server. Relied on strong self-study discipline and English reading. |
| `e_a3` | Type A | `Jonna轩姐` (3 votes) | 2023-12-20 | [我转行啦](https://zhuanlan.zhihu.com/p/673330155) | Parallel transition while working full-time: spent ~2 years (6+ months exploring Python/Django, 1+ year prep) studying early mornings, lunch breaks, and weekends with zero leisure time; overcame family pushback. Long 2-year grind, tech-adjacent HR exposure helped. |
| `e_a4` | Type A | `溜溜笔记说` (11 votes) | 2022-05-26 | [说说我两周从会计转行数据分析的历程](https://zhuanlan.zhihu.com/p/520230233) | Non-985 accounting grad earning 4,500 RMB in Shanghai Lujiazui; felt stuck with CPA prep and low pay, naked-resigned to pivot into data analysis. Had accounting undergrad + CMA/internship credentials and 2022 market timing. |
| `e_a5` | Type A | `Mmr` (16 votes) | 2022-08-26 | [从财务转行成为实施顾问的经历](https://zhuanlan.zhihu.com/p/557635651) | Medical-device accountant -> listed company financial shared service center (repetitive GL work) -> ERP implementation consultant via former colleague referral; handles testing, ops, and client communication. Required referral and operational overlap. |
| `e_b1` | Type B | `悠米职场达人说` (1 vote) | 2025-10-02 | [很迷茫,32岁能转行做程序员吗?](https://www.zhihu.com/question/605833329/answer/1957049659924149061) | Former accountant who switched to dev via bootcamp: failed probation alongside many classmates even with agency resume polishing; notes failures return quietly to old jobs and bootcamps exclude probation dismissals from placement claims. Direct counter-example to survivorship bias. |
| `e_b2` | Type B | `散步的中年人` (31 votes) | 2025-02-15 | [网上到处转码编程成功的,现实中真的容易吗?](https://www.zhihu.com/question/503266644/answer/2371712843) | Attended 5-month Beijing Java bootcamp, failed technical written exams and interviews at 100+ companies, could not break in; returned to graphic design where salary eventually reached 11k+ RMB. Shows bootcamp completion does not equal technical readiness. |
| `e_b3` | Type B | `JOKER Ye` (120 votes) | 2024-08-22 | [28岁文科生转码之路(更新)](https://zhuanlan.zhihu.com/p/551030046) | 28-year-old non-CS switcher whose internet/tech applications were completely wiped out; pivoted into Big 4 consulting and international education offers fitting personal strengths. Demonstrates dignified pivot after tech rejection. |
| `e_b4` | Type B | `人间总有一两风` (2,670 votes) | 2024-03-12 | [为什么那么多自学 WEB 前端的人后来都放弃了?](https://www.zhihu.com/question/391474781/answer/1825774973) | Observed a 100+ member self-study frontend group where only a handful actually succeeded; blames lack of coherent roadmap, passive note-taking instead of coding practice, and months of stagnation destroying morale. |
| `e_b5` | Type B | `NULL` (15 votes) | 2026-07-31 | [IT 培训班出来的人,就业情况到底怎么样?](https://www.zhihu.com/question/2001614617785439776/answer/2065179983237191360) | Non-CS undergrad trained 1.5 years in Java, entered outsourcing in 2019 using agency-fabricated 4-year experience when background checks were lax; laid off in 2025 and leaving tech, noting today's market blocks entry without real credentials. |
| `e_b6` | Type B | `搜狐新闻` (4 votes) | 2023-04-24 | [二本文科女生月薪三千转行学编程,至今没找到工作...](https://www.zhihu.com/question/597471648/answer/2998714850) | Second-tier arts graduate earning 3,000 RMB paid 20,000+ RMB for bootcamp chasing "10k+ monthly"; struggled acutely with JavaScript debugging, graduated into joblessness alongside CS grads who also lacked practical project depth. |
| `e_b7` | Type B | `95后做财务的牛马` (2 votes) | 2026-03-11 | [之前当会计,想转行怎么转?](https://www.zhihu.com/question/1945229905223714111/answer/2015022372495835800) | 3-year accountant repeatedly considered quitting due to 800 RMB start, zero mentorship, and solo tax stress, then realized switching employers solved the burnout; also saw a peer move smoothly into financial software implementation. |
| `e_b8` | Type B / F | `Ryan` (1 vote) | 2026-08-24 | [零基础自学编程有什么建议?](https://www.zhihu.com/question/3253247536/answer/2075223313769678540) | Identifies the "tutorial trap": beginners understand syntax explanations yet freeze when closing the tutorial, or copy code that runs without knowing how to modify or debug it ("tutorials hand you bricks, not how to build a wall"). |
| `e_c1` | Type C | `薛定谔没有猫` (58 votes) | 2025-05-11 | [2025年,还值得转码吗?](https://www.zhihu.com/question/11571551632/answer/1904895834946015867) | 2020 non-CS master who switched after 4-month self-study; first job was 13k on-site auto outsourcing that ended when project closed; urges people in 2025+ to learn coding as a tool to empower their primary domain rather than pure CRUD switching. |
| `e_c2` | Type C | `至顶AI实验室` (55 votes) | 2022-04-18 | [可以说说你们转码(CS)和退坑的经历吗?](https://www.zhihu.com/question/310059488/answer/2444988244) | Case of Xu Fei: hit logic wall in month 2 of bootcamp, denied refund (offered 10k upsell instead), finished with 15,000 RMB credit-card debt, took 6,000 RMB "tech support" role that turned out to be phone customer service before shifting to bug-triage support. |
| `e_c3` | Type C | `温暖传递者` (2 votes) | 2025-06-21 | [非科班转码的真实困境:月薪三四千,加班成常态](https://zhuanlan.zhihu.com/p/1919779723313127743) | Non-CS switcher rejected for both frontend and QA roles; ended up in low-code development earning 3,000-4,000 RMB/month with client overtime and Saturday meetings; notes non-CS resumes are filtered within a second. |
| `e_c4` | Type C | `金鱼井啊` (1 vote) | 2025-04-22 | [年薪30万+程序员 在996间隙 猛刷粉笔...](https://zhuanlan.zhihu.com/p/1898112221101396723) | Mechanical master who succeeded in getting a 21k/mo (300k+/yr) C++ dev offer in a tier-2 city, then encountered mandatory Saturday shifts, PUA management, and 2 a.m. debugging; quit coding to pass provincial civil service exam. Proves landing a high offer != sustainable fit. |
| `e_c5` | Type C | `依然范德彪` (4 votes) | 2026-04-08 | [普通后端程序员对加班和 AI 的思考](https://zhuanlan.zhihu.com/p/2024632054629822576) | Non-CS backend developer 14 months into work: rarely leaves before 7-9pm due to daytime meetings and evening coding, faces frequent single-day weekends and relentless pressure from rapidly shifting AI engineering workflows. |
| `e_c6` | Type C | `财技实战` (69 votes) | 2020-03-31 | [有会计转SAP FICO顾问的小伙伴分享下成功经验吗?](https://www.zhihu.com/question/383682749/answer/1117828188) | 7-year corporate accountant -> 15-year SAP FICO consultant: confirms higher mid-career pay than routine accounting, but warns of lower ceiling than CFO, high project instability, and chronic long-distance business travel separating family. |
| `e_c7` | Type C | `你好再见又遇见` (60 votes) | 2024-09-19 | [跟跟风记录下ERP实施顾问一天。](https://zhuanlan.zhihu.com/p/149173602) | ERP financial implementation consultant diary: daily grind, zero pay raise in year 1 at SaaS cloud firm, left heavy travel roles after starting a relationship, warns against tiny vendors. |
| `e_d1` | Type D / E | `悦奏` (10 votes, citing MyCOS 2026 & Zhilian Q3 2026) | 2026-11-23 | [2026年,为什么计算机学生们都不承认寒冬呢?](https://www.zhihu.com/question/2051697067098215408/answer/2108220395157508853) | MyCOS 2026 Undergraduate Employment Report (2025 cohort): CS grads averaged 6,897 RMB/mo (flat for 5 cohorts, overtaken by engineering at 7,033 RMB); share working as "computer programmers" halved from 1.9% (2021) to 1.0% (2025). Contrast with Zhilian Q3 2026 advertised averages (AI 17,775 RMB, software 14,169 RMB, data 10,882 RMB) inflated 1.5x-2.5x by Tier-1 AI roles. |
| `e_d2` | Type D / F | `一梦浮生` (2 votes, citing dev surveys & IZA 2026) | 2026-11-01 | [程序开发的未来会怎样?](https://www.zhihu.com/question/2093357614411338435/answer/2100188915739248542) | Reports 84% AI tool adoption/intent and 66% developer frustration with "almost right" AI outputs; cites IZA June 2026 study showing 14%-15% relative decline in junior vs senior postings as entry-level CRUD tasks shrink, raising expectations on debugging and communication. |
| `e_d3` | Type D | `花花上岸指南` (0 votes, JD compilation) | 2026-09-17 | [2026年财务分析岗位JD常见要求有哪些?](https://zhuanlan.zhihu.com/p/2083865297149228204) | Real 2026 JDs (e.g., Dida/Daolv Travel, CUHK-Shenzhen Finance BP): Excel Pivot/VLOOKUP is baseline, SQL is the dividing line, and Power BI / Python / ERP internship plus AI workflow validation are key differentiators. |
| `e_d4` | Type D | `可可说证事` (0 votes, JD compilation) | 2026-09-25 | [2026秋招财务数字化应届生岗位要求有哪些?](https://zhuanlan.zhihu.com/p/2086913184817063753) | 2026 autumn JDs (China Mobile financial digitalization, Xiaohongshu financial specialist, Chia Tai): prioritize Excel + accounting standards + Kingdee/Yonyou ERP + SQL/Python/Power BI data reconciliation between business orders and financial ledgers. |
| `e_f1` | Type F | `zhiLSQuwm` (1 vote) | 2026-11-08 | [做了五年纺织企业数字化,我发现90%的老板都被这三个"对不上"坑过](https://zhuanlan.zhihu.com/p/2102800904307093614) | 5-year textile digitalization specialist details three factory mismatches: (1) dual units (ton/kg vs meter/roll), (2) sales vs finance Excel ledgers, (3) blended average costing hiding per-order yarn differences. Cites an 80M RMB Nantong home-textile mill (60 looms) cutting closing from 5-7 days to <2 days and saving >300k RMB/yr on outsourcing loss. |
| `e_f2` | Type F | `金蝶-升升` (1 vote) | 2026-09-15 | [很多工厂同时上了 ERP 和 MES,依旧逃不开 Excel 台账,数字化到底错在哪?](https://www.zhihu.com/question/2067576649042892310/answer/2083240596899116324) | Explains why factories with both ERP and MES still export Excel for monthly closing: separate vendors, unaligned BOM/material master data, paper-to-Excel re-entry, and missing cost-object feedback from shop floor to accounting. |

### Official Industry Macro Sources (Type E via Web Search)
- **MIIT 2025-2026 Software Industry Data**: China's software and IT services revenue reached **15.48 trillion RMB (+13.2% YoY)** in 2025 and **13.23 trillion RMB (+8.1% YoY)** in Jan-Oct 2026, with industrial software reaching 333 billion RMB (+9.7%). **Critical distinction**: Strong aggregate software revenue growth (driven by cloud, industrial software, and senior/AI infra) coexists with a shrinking share of fresh undergrads entering routine programming (halved from 1.9% to 1.0% per MyCOS 2026).
- **MIIT Textile Digitalization Action Plans**: National manufacturing and textile digitalization policies prioritize connecting ERP (planning/finance) with MES (shop-floor yarn/loom/dyeing execution) and barcode/IoT lot traceability.

---

## 2. Successful Transition Case Studies (Nuanced, Not Motivational)

1. **Full-Time Bootcamp Debt Switch (`e_a1`, `合十遇到知行合一`)**: 28-year-old auditor/factory accountant alienated by factory reconciliation politics borrowed ~20,000+ RMB via third-party tuition loan to study Java for 5 months; entered industry right before hiring tightened, yet emphasizes that daily reality is unglamorous bug-fixing and deadline pressure.
2. **Veteran Finance Self-Study with Domain Edge (`e_a2`, `布欧`)**: Over 35, leveraged English technical reading and corporate workflow understanding over months of structured Bilibili/official-doc study (Java, Spring Boot, Vue, deployment), shipping a live rented-server project to prove competence without a CS degree.
3. **Two-Year Nights-and-Weekends Parallel Switch (`e_a3`, `Jonna轩姐`)**: Kept full-time income while dedicating mornings, lunch breaks, and every weekend for nearly two years to Python/Django projects, sacrificing leisure and social life before resigning.
4. **Hybrid Accounting-to-ERP Consultant (`e_a5`, `Mmr`)**: Moved from medical-device general accounting to a financial shared service center, then pivoted via a peer referral into ERP financial implementation, where accounting literacy became a core asset rather than sunk cost.

---

## 3. Failed, Incomplete, and Mixed Transition Case Studies (5 Failure Mechanisms)

### Mechanism A: Learning Failure (Tutorial Trap & Cognitive Wall)
- **`e_b8` (`Ryan`) & `e_b4` (`人间总有一两风`)**: Beginners follow syntax videos ("understand every line"), then freeze when facing a blank editor because tutorials provide "bricks without teaching how to build a wall." In a 100+ person self-study group, only a handful reached employment; passive note-taking and multi-month stalls broke consistency.
- **`e_c2` (`至顶AI实验室` / Xu Fei)**: Hit logic overload in month 2 of a paid bootcamp; crowded evening Q&A made asking repeated questions intimidating; refund was refused unless paying extra for 1-on-1 classes.

### Mechanism B: Job-Search Failure (ATS Filters, No Projects, Probation Drops)
- **`e_b2` (`散步的中年人`)**: Completed a 5-month Beijing Java bootcamp, failed written tests and technical interviews at 100+ firms; returned to original design field where wages eventually recovered to 11k+ RMB.
- **`e_b1` (`悠米职场达人说`)**: Accountant-turned-coder failed probation along with many bootcamp peers even after agency resume packaging, then returned quietly to accounting.
- **`e_b5` (`NULL`)**: Notes that fabricating 4 years of fake experience to enter outsourcing worked in 2019 when background checks were lax, but fails modern background checks and higher entry bars.

### Mechanism C: Financial Failure (Early Resignation, Tuition Loans, Runway Depletion)
- **`e_b6` (`搜狐新闻`) & `e_c2` (`至顶AI实验室`)**: Workers earning ~3,000 RMB/mo spent 20,000+ RMB or took credit-card loans (15,000 RMB) chasing "10k+ monthly" ads, graduating into zero offers or a 6,000 RMB phone-support job below prior income.

### Mechanism D: Career Mismatch (Post-Offer Regret & Attrition)
- **`e_c4` (`金鱼井啊` / Tuohai)**: Landed a 21k RMB/mo (300k+/yr) tier-2 C++ offer, then burned out under mandatory Saturday work, management PUA, blood-pressure meds, and 2 a.m. bug fixes; studied civil-service exams in overtime gaps and exited coding completely.
- **`e_c3` (`温暖传递者`)**: Failed frontend and QA interviews, settled for 3,000-4,000 RMB low-code work with Saturday client calls.
- **`e_c5` (`依然范德彪`)**: 14 months into non-CS backend work, routinely works until 7-10pm and spends personal time chasing AI tooling churn.

### Mechanism E: Structural Failure (Junior Contraction, AI Compression & City Gap)
- **`e_d1` (`悦奏`) & `e_d2` (`一梦浮生`)**: Entry-level programming share among Chinese undergraduates fell from 1.9% to 1.0%; AI coding tools handle routine CRUD, shrinking junior onboarding seats while raising expectations on debugging, SQL, and architecture. Outside Tier-1/new-Tier-1 tech hubs, pure junior dev vacancies are scarce, whereas local manufacturing hubs hire ERP, financial ops, and data support roles.

### Survivorship-Bias Blind Spots (Why Zhihu Looks Skewed)
1. **Silent Probation Exits (`e_b1`)**: Bootcamps count initial offers (or outsourcing placements) as success, never tracking candidates dismissed during probation who quietly return to accounting.
2. **Shame & Sunk-Cost Silence**: Learners who spend savings/loans and fail 50-100 interviews rarely write viral Zhihu retrospectives; winners get upvotes and followers.
3. **Vintage Distortion (`e_b5`, `e_c1`)**: 2016-2021 success posts reflect expansion-era hiring without strict background checks or AI productivity compression; copying 2018 tactics in 2026 creates severe structural mismatch.
4. **Advertised Pay Anchor (`e_d1`)**: Job-board averages (~14k-17k RMB) are pulled up by Tier-1 AI roles, masking realized undergraduate CS pay (~6,897-7,428 RMB/mo) and lower-tier city salaries.

---

## 4. Current Chinese Developer & Adjacent Recruitment Reality

| Dimension | Software Dev (Pure Junior Java / Frontend) | Financial / BI Data Analyst | ERP Financial / Implementation Consultant |
| :--- | :--- | :--- | :--- |
| **Core Stack Required** | Java (Spring Boot, MySQL, Redis) or React/Vue/TS + independent deployed project + debugging | Advanced Excel (Pivot/Power Query), SQL (JOIN/window functions), Power BI / Tableau, Python (Pandas) | Financial accounting workflows (GL, AR/AP, costing), Kingdee/Yonyou/SAP FI-CO, SQL data checking |
| **Education / Exp Filter** | Strong preference for CS/STEM bachelor's + internship; self-taught non-CS heavily filtered | Finance/accounting bachelor's welcomed if paired with SQL + BI/Python portfolio | Accounting/finance bachelor's or junior college with 1-3 yrs practical costing/ERP exposure |
| **Accounting + Textile Edge** | Near zero for consumer web/app roles; slight edge in enterprise SaaS | High edge: understands gross margin, variance, WIP, inventory turnover | Very high edge: directly solves dual-unit costing, BOM variance, and month-end closing |
| **Typical Entry Pay (CN)** | Tier-1 ~10k-15k if placed, many non-CS stuck at 4k-8k outsourcing or no offers | ~7k-13k junior; 15k-25k mid-level FP&A / BI | ~6k-10k junior; 10k-18k mid-level (plus travel subsidy) |
| **Primary Structural Risk** | AI/CRUD compression, 100+ resume rejections, 996/outsourcing trap | May remain stuck doing repetitive reporting unless paired with SQL/Python | Chronic business travel, client pressure, lower top-end ceiling vs CFO |

---

## 5. Textile Manufacturing Accounting & Digitalization Context

Possible workflows encountered by an accounting intern in a Chinese textile mill (spinning, weaving, dyeing, finishing, or garment trade):
- **Core Workflows**: Raw cotton/yarn procurement & batch allocation (`配棉`/`配纱`), supplier reconciliation, inventory accounting across incompatible units (gross weight, net weight, conditioned moisture weight, bales, rolls, meters, kilograms), work-in-progress (WIP) valuation across spinning/weaving stages, piece-rate labor & high utility/electricity allocation, sales orders, AR/AP, tax invoices, and monthly closing.
- **Digital Systems & Real Bottlenecks (`e_f1`, `e_f2`, web findings)**: Factories frequently suffer from the "Three Mismatches": dual-unit stock drift, sales vs finance Excel disconnection, and average costing that hides unprofitable custom orders. Even mills that purchase ERP (Kingdee, Yonyou, SAP) and MES often fall back onto manual Excel sheets unless someone understands *both* textile costing logic and SQL/Python/BI data reconciliation.
- **Confirmed Case Study (`e_f1`)**: An 80M RMB revenue Nantong home-textile mill (60 looms) integrated sales, warehouse, outsourcing, and finance ledgers, lifting inventory accuracy from ~95% to >99%, cutting outsourcing loss by 0.8 percentage points (>300k RMB/yr), and compressing month-end closing from 5-7 working days to under 2 days.

---

## 6. Alternative Career Pathway Comparison (Bridge Matrix)

1. **Pure Junior Backend/Frontend Developer**: Longest ramp without CS degree (6-14 months full-time or 18-24 months part-time), highest ATS rejection risk, zero accounting leverage, exposes player to probation/outsourcing traps; high upside if deeply suited to software engineering.
2. **Financial Data Analyst / Manufacturing BI**: 3-6 months targeted learning (SQL + Power BI + Pandas); turns textile costing and Excel mastery into immediate differentiation without discarding accounting years.
3. **ERP Implementation / Financial Systems Specialist**: 3-6 months learning Kingdee/Yonyou/SAP configuration + SQL troubleshooting; very accessible to factory accountants, trades coding depth for heavy client travel and project deadlines.
4. **Python / RPA Financial Automation Specialist**: Shortest immediate ROI inside current factory (2-8 weeks to automate reconciliation/closing reports); proves practical aptitude before risking resignation.
5. **Software QA / Test Automation**: Lower initial coding barrier than backend engineering, though manual QA is shrinking toward test automation (Python/Selenium/API testing).

---

## 7. Evidence Quality & Confidence Assessment

- **High Confidence (Directional)**: Pure non-CS bootcamp transitions face much steeper screening in 2025-2026 than in 2016-2021; AI tools compress routine CRUD roles while boosting demand for debugging/system rigor; hybrid accounting+SQL/BI/ERP paths directly leverage domain experience.
- **Medium Confidence (Context-Dependent)**: Exact salary gains vary wildly by city tier (Shanghai/Shenzhen vs Nantong/Shaoxing vs county towns), degree tier, and individual resilience.
- **Unestablished / Never Fabricated**: Exact national failure percentages of self-learners or bootcamp graduates, exact interview pass rates, or guaranteed payback timelines. Simulation uses conditional modifiers and scenario outcomes rather than invented probability claims.

---

## 8. Personalized Onboarding Questions (`profile` + `profileEffects`)

Structured as a character dossier across the 4 pillars (`have`, `protect`, `trade`, `gain`), with optional questions skippable without blocking play:
1. `city_tier` (`have`): Tier-1 tech hub / Textile-manufacturing cluster / Smaller non-tech city.
2. `education_bg` (`have`): Accounting/Finance Bachelor's / Junior college or vocational / Master's or CPA-track.
3. `acct_exposure` (`have`): Routine vouchers & basic Excel / Costing, WIP & Pivot-VLOOKUP / Touched factory ERP or production reports.
4. `coding_exposure` (`have`): Never written code / Watched tutorials without standalone project / Built small scripts (Python/SQL/VBA).
5. `savings` (`have` - canonical `runwayBand`): Under 3 months (`low`) / 3-6 months (`medium`) / 9+ months (`high`).
6. `motivation` (`gain`, optional multi-select): Higher income / Escape repetitive ledger work / Genuine coding curiosity / Fear of career stagnation / Industry shift.
7. `constraints` (`protect`, optional multi-select): Family financial expectations (`dependents`) / Debt or zero tuition-loan tolerance (`debt`) / Cannot relocate (`stay_local`).
8. `risk` (`trade`): Low / Medium / High risk comfort.

---

## 9 & 10. Main Story Structure & Branching Decision Map (4 Routes)

- **Route A (`A`): The All-In Transition (`ad_a1` -> `ad_a2` -> `ad_a3` -> `ad_a4` / `ad_a4b` -> `ad_a5` -> `ad_a6`)**: Quit factory internship -> Bootcamp pitch vs structured self-study -> Tutorial trap & blank IDE wall -> ATS/resume-packaging temptation -> Outsourcing/lowball vs holding out -> **6 months post-entry reality check**.
- **Route B (`B`): The Parallel Transition (`ad_b1` -> `ad_b2` -> `ad_b3` / `ad_b3b` -> `ad_b4` -> `ad_b5`)**: Protect paycheck -> Nightly schedule vs month-end tax crunch -> Burnout at Month 3 -> Apply Python/SQL to real factory tasks vs generic tutorials -> Interview while employed -> Resignation gate or structured delay.
- **Route C (`C`): The Hybrid Bridge (`ad_c1` -> `ad_c2` -> `ad_c3` -> `ad_c4` / `ad_c4b` -> `ad_c5` -> `ad_c6`)**: Spot textile factory's "Three Mismatches" -> Automate WIP/closing reconciliation -> Bridge ERP & MES ledgers -> Build manufacturing-finance BI portfolio -> Choose Financial BI vs ERP FICO/Consulting vs Internal Digital Lead -> **6 months in hybrid reality** (travel strain vs domain leverage).
- **Route D (`D`): Failed First Attempt & Recovery (`ad_d1` -> `ad_d2` -> `ad_d3` -> `ad_d4` -> `ad_d5`)**: Month 4 tutorial collapse & shrinking runway -> Strict interviewer exposes SQL/debugging gaps -> Sunk-cost reckoning at family dinner -> Choose dignified recovery (upgraded accounting / BI-SQL pivot / QA / bounded rebuild) -> 6-month recovery footing.
- **Shared World Disruptions (`sharedEvents` + `stress`)**: `ad_sh_hiring_freeze` (AI screening & junior contraction), `ad_sh_factory_audit` (month-end audit crunch), `ad_sh_family_bill` (unexpected household expense).

---

## 11. Fictional / Composite NPC Cast (`L3/L4` Explicitly Labeled)

All named story characters are **fictional composite perspectives** synthesized from verified Zhihu patterns (never presented as real individuals):
1. **Manager Wang (`王主管`)**: Pragmatic textile factory accounting manager; values accuracy and closing deadlines, skeptical of leaving stable paychecks yet open to automation that cuts closing days.
2. **Lin Hao (`林浩`)**: Optimistic peer who switched into tech in 2021; exhibits survivorship bias ("just grind 4 months and double your pay").
3. **Advisor Zhao (`赵顾问`)**: Bootcamp enrollment salesperson emphasizing headline salaries while glossing over refund rules and probation drop-off.
4. **Tech Lead Chen (`陈工`)**: Cynical senior backend engineer who warns about AI replacing boilerplate CRUD and scrutinizes independent debugging skill.
5. **HR Zhou (`周HR`)**: Strict tech recruiter filtering out non-CS resumes and fabricated experience gaps.
6. **Consultant Shen (`沈顾问`)**: Manufacturing ERP/MES consultant showing how textile costing + SQL solves real factory bottlenecks, while candid about business travel.
7. **Mother (`母亲`)**: Family anchor prioritizing steady income and local proximity.

---

## 12 & 13. Major Gameplay Events & Consequence Logic

- **Personalized Gating & Scaling**: Thin savings (`thin_savings`) or dependents (`has_dependents`) dynamically amplify negative cash/wellbeing shocks via `engine.js` `scaleDeltasWithProfile`, lock risky high-capital choices unless savings/runway exist, and unlock alternative low-risk trials when `acct_erp` or `code_script` flags are present.
- **Three Information Layers**: Pre-choice known tradeoffs (`tradeoff`), discovered experience outcomes (`outcomes` with weighted `modifiers` tied to `tech_readiness`, `domain_leverage`, `world.market_climate`, and profile flags), and unexpected ripple costs (`delayedEffects` firing 2 steps later, e.g., bootcamp loan pressure or outsourcing burnout).
- **Never Ends at First Offer**: Route A (`ad_a5` -> `ad_a6`) and Route C (`ad_c5` -> `ad_c6`) explicitly simulate 6 months on the job after accepting an offer.

---

## 14 & 15. Ending Conditions (6 Nuanced Endings) & Decision Receipt

1. **Ending F (`ending_regretted`): The Regretted Transition**: Entered a dev/low-code/outsourcing role, then hit severe overtime, PUA, or lower-than-expected pay.
2. **Ending A (`ending_successful_dev`): Successful Developer Transition**: Secured sustainable dev work after heavy investment, cleared probation, still managing continuous AI skill pressure.
3. **Ending E (`ending_unexpected_discovery`): The Unexpected Discovery**: Realized analytical/data/QA problem-solving fits far better than production coding and pivoted intentionally.
4. **Ending B (`ending_hybrid_pro`): The Hybrid Professional**: Bridged textile costing + SQL/BI/ERP into Financial Data Analyst, ERP Consultant, or Manufacturing Digitalization Lead.
5. **Ending C (`ending_delayed_transition`): The Delayed Transition**: Kept accounting income steady while shipping real internal tools and waiting for stronger runway/proof before leaping.
6. **Ending D (`ending_recovery`): Failed First Attempt & Recovery**: Stopped bleeding savings after unsuccessful interviews, recovered footing via upgraded accounting or adjacent stability without framing detour as a ruined life.

Every ending populates structured 7-part Deep Conclusion fields (`headline`, `whatHappened`, `gained`, `sacrificed`, `uncertain`, `deeperInsight`, `reflectionQuestion`, `fitWhen`, `watchOut`, `takeaways`) that integrate cleanly with `engine.js` `buildPriceReceipt` ("You made the choice. Now here's the bill.") to distinguish observed indicator changes, baseline profile amplification, non-negotiable conflicts, and open uncertainties.
