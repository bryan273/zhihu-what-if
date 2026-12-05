WHAT IF
PRODUCT, GAMEPLAY & EXPERIENCE MASTER PROMPT
A real-experience-powered interactive decision game
CORE PRODUCT DEFINITIONWhat If transforms real human experiences, perspectives and outcomes into personalized, interactive scenarios. Players step into a decision, experience a possible journey, make meaningful choices, face consequences, and understand the personal price of each path.
Use this document as the single source of truth when redesigning, extending or rebuilding What If. Preserve existing working functionality unless a change is explicitly required. Do not treat this as a request to build a conventional website, Q&A platform, chatbot, article reader or generic quiz.
0. Instructions to the AI / Development Agent
First inspect the entire existing project: routes, components, gameplay logic, scenario data, user profile, assets, localization, state management and current interactions. Do not start by replacing everything blindly.
Read every existing scenario from beginning to end, including all branches, endings, character descriptions, dialogue, events and current visual assets. Build an inventory before changing the system.
Identify what already works, what is broken, what is duplicated and what is missing. Preserve useful features and data. Avoid regressions.
Implement changes in coherent stages. After each major stage, test the actual user flow, not just the appearance of isolated screens.
Do not fabricate integrations, data sources, animation capabilities, analytics, real-world facts or completed actions. If an integration or capability is unavailable, provide a clearly identified fallback.
Prioritize a complete, playable and coherent experience over decorative complexity. Every interface element and visual asset must support the product's purpose.
Do not remove existing brand messages or useful product copy simply because new copy is being introduced. Refine hierarchy and placement instead.
1. Product Identity and Positioning
What If is an interactive game experience that helps people explore consequential real-life decisions before making them. It turns real experiences into playable scenarios where a player can test paths, encounter events, make decisions and see possible trade-offs.
What If is not:
A conventional Q&A or knowledge-sharing website.
A content aggregation or article-reading platform.
A generic AI chatbot that only answers questions.
A simple multiple-choice quiz with a generic result.
A procedural checklist or step-by-step admissions / application assistant.
A conventional SaaS dashboard or e-commerce website.
What If is:
A narrative, interactive decision game grounded in real human experiences.
A way to explore what may happen when someone chooses a particular life path.
A personalized simulation that takes account of a player's background, goals, resources, responsibilities and acceptable sacrifices.
An experience layer that turns knowledge and perspectives into meaningful gameplay.
ZHihu RELATIONSHIP — EXPLAIN CLEARLY, WITHOUT OVERCLAIMINGZhihu provides real experiences and perspectives. What If transforms relevant experiences into interactive scenarios. Explain this relationship clearly on the landing page. Do not imply that What If is an official Zhihu product, has privileged access to Zhihu data, or has permission to use content unless that is actually true and authorized.
Preserve and use the existing message system rather than replacing it with only four slogans. The current brand direction around the price of choices, what people may gain or lose, and what they are willing to sacrifice remains valid.
“Zhihu provides real experiences. What If turns them into interactive scenarios.” — a clear explanation of the product relationship.
“What If doesn't tell you what to do. It lets you experience your choices.” — a product promise.
“Every Choice Has a Price.” — the core brand statement.
“You made the choice. Now here's the bill.” — the signature ending / receipt moment.
“If achieving your goal required you to give something up, what would you be willing to sacrifice?” — a strong personalization and reflection prompt.
Use these messages where they naturally fit. Do not crowd the hero section with every slogan. The landing page must quickly communicate what the product is, why real experiences matter, what AI contributes, and what the player actually does.
2. Landing Page: Make the Value Immediately Understandable
The first screen must make the Zhihu-to-What-If relationship understandable without requiring the visitor to scroll through a long explanation.
Explain that real experiences and different perspectives are transformed into interactive, branching scenarios.
Show that the player can enter a situation, make choices, experience events and consequences, and discover the price of a path.
Use an engaging example scenario in the hero area, such as choosing whether to study abroad, stay in a familiar career, start a business or take another major life decision.
Retain existing useful messaging about exploring what one may gain, lose or be willing to sacrifice. Improve hierarchy and clarity rather than deleting it.
Avoid exaggerated claims, unsupported guarantees or implying that simulated outcomes predict the player's actual future.
The landing page should feel like the entrance to a distinctive interactive experience, not a corporate AI SaaS homepage.
3. User Profile and Personalization
The user profile is a core product capability, not a disposable onboarding form. It gives the AI enough context to make scenarios relevant to the actual player.
3.1 Profile dimensions
Background and current situation: life stage, country or location at an appropriate level, education, occupation, current role and relevant circumstances.
Goals and aspirations: what the player wants to achieve, change or explore; what success means to them.
Resources and constraints: available budget or savings range, time, skills, experience, support network, responsibilities and practical limitations.
Risk tolerance: comfort with uncertainty, financial exposure, career disruption or other relevant risks.
Sacrifice preferences and non-negotiables: what the player is willing to give up, what they strongly prefer to protect, and what they will not trade away.
Personal priorities: career, financial security, family, freedom, learning, stability, relationships, experience or other priorities relevant to the scenario.
3.2 Onboarding experience
Separate essential questions from optional context. Ask only what is necessary to start a meaningful scenario.
Place optional questions inside an expandable section such as “Make this experience more personal”.
Offer a clear “Skip and start playing” action. Skipping optional fields must not block gameplay.
Do not make onboarding feel like a long survey. Use progressive disclosure and ask for additional information later only when it materially improves the next scenario event or decision.
Let players update their profile over time. Do not force them to repeat information they have already provided.
Explain briefly why sensitive or potentially uncomfortable information is being requested, make it optional where possible, and collect only what is needed.
Allow players to review, edit and delete their personal information.
3.3 Profile must change the actual simulation
Two players who select the same initial path must not automatically receive identical scenarios if their circumstances materially differ. For example, a player with substantial savings and few dependants may face different trade-offs from a player with limited savings and family responsibilities.
Use the profile to adjust relevant constraints, available options, events, resource pressure, dialogue and consequences.
Never merely collect profile data and then ignore it.
Do not assume facts that the player has not provided. Ask, use a clearly labelled assumption, or keep the relevant branch general.
Use ranges and qualitative descriptions when exact financial values are unavailable. Do not invent precise personal financial outcomes.
4. Core Gameplay: Simulate the Journey, Not Just the Decision
NON-NEGOTIABLEWhat If must remain a game. Real experiences are the knowledge foundation; the player-facing experience is an interactive journey.
The game must balance three layers:
Decision-making: the player chooses a direction, responds to meaningful situations and can change course when the story makes that possible.
Real-life journey simulation: the player experiences stages, tasks, preparation, people, opportunities, practical processes, unexpected events and constraints that naturally arise along the chosen path.
Consequences and trade-offs: the player sees how choices affect resources, relationships, time, opportunities, confidence, wellbeing or other scenario-relevant dimensions.
Do not overcorrect into a game made only of reflective questions about fear, anxiety or uncertainty. Players want to experience what may happen if they take a path. They should encounter the practical journey as well as the deeper decision points.
At the same time, do not turn the game into a procedural tutorial. Practical steps such as preparing documents, contacting institutions, finding housing, managing money or looking for work should appear when they are naturally part of the journey and influence the player's experience—not as an unrelated checklist.
4.1 Example journey: studying abroad
The Decision: choose whether and how to pursue study abroad, including timing and what the player is prepared to leave behind.
Preparing to Leave: explore program choices, finances, deadlines, applications, current employment, family conversations and preparation trade-offs where relevant.
A New Environment: experience arrival, accommodation, adapting to a new culture, study routines, relationships, living costs and balancing work with study.
Unexpected Challenges: encounter plausible disruptions such as cost increases, academic pressure, limited work opportunities, loneliness, changing family needs or other scenario-specific events.
Turning Point: face a consequential choice, such as continuing, changing plans, seeking another route or returning home.
Decision Receipt: review what was gained, spent, risked, sacrificed and retained across the journey.
This is an illustrative structure, not a mandatory chapter template. Each scenario must have a structure that fits its subject, duration and complexity.
4.2 Question and interaction design
Use a purposeful mix of:
Action questions: what the player does at a stage of the journey.
Decision questions: which path the player chooses when alternatives have meaningful consequences.
Reflection questions: what the player notices or understands after an event.
Do not make every scene a question. Use observation, short cinematic moments, dialogue, environmental storytelling, interactions and events. Give the player breathing room between decisions.
Questions should emerge from the current situation and the player's intention. Avoid unrelated procedural prompts or repetitive abstract questions.
4.3 Meaningful discovery moments
Design moments where the player realizes something they had not considered. For example, a player may discover that the challenge of studying abroad is not only tuition, but also the interaction between part-time work, academic performance, living costs, social support and post-graduation employment. Create these insights through events and consequences, not long lectures.
The player should gradually understand the path, its hidden demands, its opportunities and its possible costs.
Do not force a single moral or supposedly correct choice. Different players may rationally accept different trade-offs.
Allow alternative paths and replay where possible, so the player can compare outcomes without losing previously completed results.
5. AI Reasoning and Real-World Evidence
AI must do more than rewrite a source into a quiz. It should synthesize relevant real-world experiences and perspectives, identify recurring patterns and missing intermediate stages, and construct coherent playable situations.
5.1 Evidence inputs
Use relevant Zhihu experiences and perspectives where access and usage are authorized.
Where appropriate and permitted, consider other credible public sources and platforms containing first-hand experiences, professional perspectives, research or practical information.
Do not tell players that all evidence comes from Zhihu if the scenario draws on a broader evidence base. The interface may keep the main gameplay uncluttered, but source details must be available in a transparent evidence or source panel.
Respect copyright, terms of service, privacy, consent and data provenance. Do not scrape or reuse content in ways that are not authorized.
5.2 Evidence, inference and simulation must remain distinct
Sourced experience: a claim or event that is supported by an identifiable source.
AI synthesis: a pattern or insight derived by comparing multiple sources.
Reasoned bridge: an intermediate step inferred because a source describes a starting point and an outcome but omits the process between them.
Hypothetical scenario: a plausible event created for gameplay rather than reported as an actual person's experience.
For example, if a first-hand account says a person moved abroad, graduated and could not find a job, AI may identify relevant intermediate factors to explore—such as preparation, work experience, networking, finances and job-market constraints. It may turn these into hypothetical events or decision branches, but must never claim that the original person experienced those unreported events.
Do not invent testimonials, source quotations, statistics, probabilities or named personal stories.
Do not present an AI-generated possibility as a verified prediction or guaranteed outcome.
Where uncertainty is material, communicate it clearly and avoid false precision.
Provide source context and a way to inspect evidence without interrupting the core gameplay.
6. Scenario Library, Branch Creation and Replay
The scenario library must be flexible. A player may find a scenario that closely matches their situation but does not include the path they want to explore.
Let the player add or request a missing path from within a relevant scenario.
The system should assess whether the requested path can be integrated into the existing scenario, whether it needs a new branch, or whether it is better treated as a separate scenario.
Explain that a newly generated path may be a simulation informed by available evidence, not a verified account.
Preserve the original scenario and existing branches. Adding a path must not overwrite other players' work or break previously completed runs.
Where feasible, let players save, revisit and compare the paths they have explored.
Do not create superficial branches where different choices lead to the same events and ending without a meaningful reason.
7. Player Contributions and Community Knowledge
After a player completes a scenario or a meaningful section, invite them to provide feedback on whether the experience reflects reality and whether they have personally encountered a similar situation.
7.1 Post-experience feedback
Ask whether the scenario felt relevant or accurate to their experience.
Ask whether they have personally experienced a similar situation, observed it, or are responding from another perspective.
If something was inaccurate or missing, invite them to explain what actually happened or what the scenario overlooked.
Allow contributions such as a correction, additional event, alternative path, practical constraint or different outcome.
7.2 Contribution workflow
Collect the contribution with clear prompts and optional structured fields.
Let the contributor distinguish personal experience from observation, opinion or general knowledge.
Ask for context only when needed. Do not demand unnecessary identifying details.
Obtain clear permission for how the contribution may be used, attributed or anonymized.
Moderate and review contributions for relevance, quality, privacy, safety and potential misinformation.
Use approved contributions to improve the evidence base and future scenario versions.
Preserve provenance and distinguish community contributions from verified external sources and AI-generated content.
Do not automatically publish every contribution as fact. A player contribution is valuable input, but it may be subjective, incomplete or context-specific.
The goal is a growing knowledge loop: real experiences inform scenarios; players experience and critique those scenarios; useful, consented contributions improve future experiences.
8. Characters, Events and Content Variety
Current generated characters and scenario content feel repetitive. The system must actively prevent this.
Create distinct characters with different roles, personalities, motivations, communication styles, backgrounds and visual identities.
Avoid reusing the same base character model with only a changed outfit, hairstyle or color and presenting it as a new character.
Avoid repeating the same event pattern, dialogue structure, choice wording, environment and ending across unrelated scenarios.
Build a scenario-specific cast and environment based on the actual story.
Use recurring characters only when continuity makes narrative sense.
Maintain a reusable asset and content inventory so the generator can detect duplicates before producing new material.
Use variation deliberately, not randomly: differences must be meaningful to the scenario.
9. Scenario-to-Visual Asset Pipeline
If the current environment cannot directly generate sufficiently rich 3D scenes or animation, the agent must still create a practical asset-generation workflow and integrate the resulting assets.
Read the complete scenario, including all branches, events, characters, locations and endings.
Create a visual asset map identifying required characters, environments, props, scene illustrations, transitions and key emotional moments.
Write a separate, detailed image-generation prompt for each required asset.
Where useful, write prompts for short GIFs or short video clips that depict a specific action or transition.
Maintain visual continuity for recurring characters, locations, props and important story details.
Generate or commission assets using available tools, then integrate them into the correct gameplay moments.
If image or animation generation is unavailable, provide the asset prompts and a clearly documented placeholder/fallback rather than silently omitting the visual requirement.
Visuals must support narrative and gameplay. Do not use generic stock-like images, random abstract shapes or repetitive AI faces as substitutes for scenario-specific environments.
Every scenario should have an appropriate visual identity. A study-abroad story may use an airport, campus, dormitory, city and workplace; an entrepreneurship story may use a workshop, store, office, supplier meeting and customer environment. These are examples, not fixed templates.
10. Gameplay UI/UX and Character Movement
10.1 Prioritize the game world
The player must feel present in a world, not as though they are reading a long form placed over a static 3D background.
The character and environment should remain visually important. Choice UI must not dominate the entire screen.
On desktop, use a compact choice panel as a starting point (approximately 30–35% of available width), with responsive adaptation for smaller screens.
Allow the panel to collapse, expand and scroll independently where appropriate.
Show a small number of primary choices at once—usually two or three—with concise labels and short supporting descriptions.
Move secondary explanation, evidence, details and longer narrative into expandable sections or contextual views.
Avoid presenting dense paragraphs and too many cards simultaneously.
10.2 Character movement must respond to decisions
A choice must produce a meaningful in-world response. The character must not merely rotate to face a different direction.
Implement walking and idle animation, interaction animation and appropriate transitions.
Use pathfinding or waypoint-based movement so the character can move to relevant locations.
Connect player choices to character movement, scene changes, camera transitions and world state.
Use appropriate animation or scene transitions when a player moves to a new stage or location.
Synchronize character state, narrative state, branch state and resource state.
Provide a fallback when a movement or animation asset is unavailable; do not fake movement by only rotating the character.
Examples: choosing to leave may move the character toward a departure area; choosing to stay may transition them back to a workplace; choosing to study may move them into a campus or classroom scene. The exact action must match the scenario.
10.3 Narrative pacing
Do not make every event end with a multiple-choice question.
Use short cinematic sequences, environmental storytelling, dialogue, observation and interactions to create pacing.
Use clear progress indication without overwhelming the screen with multiple competing status bars.
Keep controls and interaction hints consistent and discoverable.
Ensure the experience remains usable with keyboard, mouse and touch where supported.
11. Decision Receipt: The Signature Ending
The end of a scenario should feel like receiving a premium, well-designed receipt for a life decision. Only this result presentation borrows from receipt / checkout visual language. The overall product must not look like an e-commerce website.
SIGNATURE MOMENT“You made the choice. Now here's the bill.”
11.1 What the receipt should reveal
Your choice: the path the player actually followed.
What you gained: skills, opportunities, experiences, relationships, autonomy or other scenario-relevant benefits.
What you paid: money, time, energy, stability, comfort, relationships or other resources spent or put under pressure.
Risks you accepted: plausible exposures and uncertainties encountered in the journey.
Opportunities forgone: alternatives that became less available or were not pursued.
What remains: resources, options, skills, support and flexibility still available to the player.
Long-term consequences: plausible implications, clearly framed as scenario outcomes rather than predictions.
11.2 Information hierarchy
Show only the most important highlights and numbers first.
Use expandable sections or accordions for the full breakdown, detailed reasoning, evidence and assumptions.
Keep the receipt concise at first glance, but do not delete important analysis.
Use clear labels and visual indicators to distinguish gains, costs, risks and remaining resources.
Allow the player to explore another path and compare receipts.
Only show numerical scores or quantities when the scenario has a defensible basis. Clearly label illustrative simulation values and assumptions.
Do not imply that a simulated score is a real probability, guaranteed financial result or objective measurement unless it genuinely is.
12. Accessibility, Localization and Trust
Keep text readable, concise and well structured. Avoid dense panels and low-contrast text.
Support the product's existing language options and ensure that scenario content, UI labels, source descriptions and contribution flows are localized consistently.
Do not hard-code user-facing text in ways that prevent localization.
Provide clear controls for skipping optional onboarding, expanding details, viewing sources and submitting contributions.
Respect user privacy and consent when collecting profile information or community contributions.
Distinguish simulation from advice. What If helps people explore possibilities; it must not claim to replace qualified professional advice in high-stakes domains.
13. Technical and Product Quality Requirements
Maintain a coherent data model for user profiles, scenarios, branches, events, choices, resources, evidence, generated assets, receipts and contributions.
Ensure choices update downstream story state and do not simply change the displayed text.
Persist completed paths and player progress reliably where the existing product supports persistence.
Keep scenario content, localization strings and visual asset references organized rather than scattered through UI components.
Prevent broken links, dead controls, inert buttons and placeholder interactions that appear functional but do nothing.
Test branching paths, skip flows, optional profile sections, asset fallbacks, receipt expansion and contribution submission.
Test responsive layouts and ensure the game remains usable on common desktop and mobile screen sizes.
Avoid regressions to existing working functionality. Document any intentional behavior changes.
14. Definition of Done / Acceptance Criteria
☐ A new visitor can understand the relationship between Zhihu, real experiences, AI and What If from the landing page.
☐ The product clearly feels like an interactive game, not a Q&A site, chatbot, quiz or SaaS dashboard.
☐ A player can start without completing every optional profile field.
☐ The user profile meaningfully changes relevant scenario details and consequences.
☐ A scenario provides a coherent journey with practical stages, decisions, events and consequences.
☐ The game balances real-life process with deeper decisions; it is neither a procedural checklist nor a sequence of abstract anxiety questions.
☐ AI-generated inferences and hypothetical branches are not misrepresented as verified real experiences.
☐ Sources and provenance can be inspected without overwhelming the gameplay.
☐ Players can request or add a missing path when the library scenario does not cover what they want to explore.
☐ Players can provide post-experience feedback and contribute corrections or additional experiences through a consent-aware workflow.
☐ Characters, scenes, dialogue and events do not feel repetitively generated across scenarios.
☐ Scenario-specific visual assets are mapped, prompted, generated where possible and integrated into the relevant scenes.
☐ The character actually moves and responds to meaningful choices; it does not merely rotate.
☐ Choice panels are compact and secondary information is progressively disclosed.
☐ The final result presents a clear, concise decision receipt with expandable detail and alternative-path comparison.
☐ The complete flow works end-to-end and has been tested across its major branches.
15. Final Direction
THE EXPERIENCE WE ARE BUILDINGWhat If lets people step into decisions before they make them. It uses real human experiences as its knowledge foundation, AI to connect evidence and build coherent possibilities, personalization to make the journey relevant, and interactive gameplay to let people experience what a path may demand. At the end, the player sees what they gained, what they gave up and what their choice may cost.
Do not optimize only for visual novelty, the number of branches, or the amount of generated text. Optimize for a player journey that feels coherent, personal, grounded, engaging and genuinely useful.