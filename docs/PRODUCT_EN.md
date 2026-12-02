# Zhihu What If? Product Description

## 1. Problem
Big life decisions (stay or leave, job or startup, study or work) are made with scattered advice and no way to
feel the consequences before choosing. Search gives opinions, chat gives one confident answer. Neither lets a
person walk through "what happens if".

## 2. Solution
A guided simulation. The user states a decision and answers a few context questions. The system gathers
evidence, builds three genuinely different paths, and lets the user live each path through four events, making
a choice at each one. At the end it compares the paths and gives a Personal Decision Blueprint: risks, key
assumptions, information gaps, small experiments, and a 7/30/90-day plan.

It explores consequences. It never predicts the future and never gives a number like "73% success".

## 3. How it works
Five role agents behind one orchestrator: Decision Analyst, Knowledge Researcher, Scenario Architect (checked by a
Critical Evaluator), Simulation Engine, Decision Strategist. Output is validated against schemas.
Guardrails are enforced in code: unknown evidence ids are removed, claims without a valid source are demoted to
"hypothetical", every item carries a provenance tag, legal and immigration points say "verify officially".

## 4. Role of Zhihu knowledge
The evidence layer is a replaceable provider. Perspectives (positive, negative, neutral) and real-experience
posts are what make paths concrete. In this prototype the provider serves a **labelled demo dataset** because
the official Zhihu data terms are not confirmed; nothing is scraped. An authorised Zhihu source plugs into the
same interface.

## 5. Differentiation
- Interactive, not a report: the user's choices change the story.
- Three divergent paths, evaluated for difference before they are shown.
- Every statement is traceable (evidence-based or hypothetical).
- Works in English, Chinese and Vietnamese, for international students and expats.

## 6. Status
Working web app: 6-step flow, 3 languages, 14 automated tests, browser end-to-end runs with a live LLM in all
three languages, Docker deployment files, recorded demo sessions as fallback.

## 7. Limits and next steps
Demo evidence covers three topics. Next: authorised Zhihu retrieval, more topics, user accounts and saved
sessions, measured evaluation of path quality with users.
