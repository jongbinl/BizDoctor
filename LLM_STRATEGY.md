ㅠ# BizDoctor AI LLM Strategy

## Goal

Use LLMs only where language quality and semantic compression matter.

Keep deterministic product logic in the rule engine.

This gives BizDoctor AI:
- lower cost
- better consistency
- easier debugging
- clearer product differentiation

## Recommended Model Allocation

### Rule Engine

Use traditional backend logic for:
- diagnosis question selection
- follow-up question triggering
- score calculation
- KPI aggregation
- trend comparison
- action completion math

This layer should remain deterministic and fully testable.

### `gpt-5-nano`

Use for:
- answer structuring
- classification
- short tagging
- converting natural language into normalized JSON

Examples:
- extract customer segment from a long answer
- classify main bottleneck
- convert free-form channel description into a fixed enum list
- infer structured flags from short business notes

Why:
- best cost efficiency
- fast latency
- good fit for constrained outputs and structured extraction

Official references:
- model page: https://platform.openai.com/docs/models/gpt-5-nano/
- pricing page: https://platform.openai.com/pricing

### `gpt-5-mini`

Use for:
- diagnosis report wording
- weekly progress review generation
- next-week priority recommendations
- user-facing explanation of issues and strengths

Examples:
- turn normalized signals into a human-readable business snapshot
- explain why the user's bottleneck shifted this week
- rewrite raw KPI movement into a useful coaching summary

Why:
- strong language quality for product-facing text
- still cost efficient enough for recurring workflows

Official references:
- model page: https://platform.openai.com/docs/models/gpt-5-mini
- pricing page: https://platform.openai.com/pricing

## Product Pipeline

### 1. Diagnosis Session

Input:
- business profile
- question answers

Processing:
- rule engine selects core, stage, industry, and follow-up questions
- `gpt-5-nano` optionally structures free-form answers into normalized JSON
- rule engine scores the resulting signals

Output:
- normalized diagnosis snapshot
- scorecard

### 2. Diagnosis Report Generation

Input:
- normalized diagnosis snapshot
- scorecard
- answer excerpts

Processing:
- rule engine identifies strengths, issues, and action candidates
- `gpt-5-mini` turns those into polished, user-facing report sections

Output:
- summary
- strengths
- critical issues
- 7-day plan
- 30-day plan
- KPI recommendations

### 3. Daily Tracking

Input:
- revenue
- leads
- sales
- visitors
- ad spend
- blocker note

Processing:
- rule engine computes KPI deltas and aggregates
- `gpt-5-nano` can classify blocker notes into themes when helpful

Output:
- structured tracking history
- current KPI state

### 4. Weekly Progress Review

Input:
- last 7 days of tracking
- weekly check-in
- action completion data
- prior diagnosis snapshot

Processing:
- rule engine aggregates trends and action completion
- `gpt-5-mini` writes the weekly review and next-week priorities

Output:
- weekly progress summary
- bottleneck shift interpretation
- top 3 next-week priorities

## Where Not To Use LLMs

Do not use LLMs for:
- deciding whether a lead count increased
- calculating conversion rate
- calculating action completion percentage
- choosing the next question when explicit rules already exist
- validating ownership or auth logic

These should stay in deterministic backend code.

## Endpoint Recommendation

### Current endpoints that can stay rule-only
- `POST /diagnosis-sessions`
- `GET /diagnosis-sessions/:id`
- `POST /diagnosis-sessions/:id/answers`

### Future endpoints that should call `gpt-5-nano`
- `POST /diagnosis-sessions/:id/answers/structure`
- `POST /daily-tracking/:id/classify-blocker`

### Future endpoints that should call `gpt-5-mini`
- `POST /diagnosis-sessions/:id/generate-report`
- `POST /weekly-progress-reviews/generate`
- `POST /business-profiles/:id/next-week-priorities`

## Cost Assumptions

Official token pricing currently shows:
- `gpt-5-mini`: $0.25 input / $2.00 output per 1M tokens
- `gpt-5-nano`: $0.05 input / $0.40 output per 1M tokens

Sources:
- https://platform.openai.com/pricing
- https://platform.openai.com/docs/models/gpt-5-mini
- https://platform.openai.com/docs/models/gpt-5-nano/

## Rough Cost Model Per User

These are directional estimates, not guarantees.

### Diagnosis structuring with `gpt-5-nano`

Assume:
- 20 answers
- average 120 input tokens per answer
- average 40 output tokens per answer

Estimated total:
- input: 2,400 tokens
- output: 800 tokens

Estimated cost:
- input: about $0.00012
- output: about $0.00032
- total: about $0.00044

### Diagnosis report with `gpt-5-mini`

Assume:
- input context: 4,000 tokens
- output report: 1,200 tokens

Estimated cost:
- input: about $0.00100
- output: about $0.00240
- total: about $0.00340

### Weekly progress review with `gpt-5-mini`

Assume:
- input context: 3,000 tokens
- output review: 900 tokens

Estimated cost:
- input: about $0.00075
- output: about $0.00180
- total: about $0.00255

### Suggested weekly cost envelope per active user

If one user generates:
- one diagnosis structuring flow
- one report
- one weekly review

Estimated weekly LLM cost:
- roughly $0.006 to $0.01 per active user

This can still vary based on prompt size, retries, and whether you structure each answer separately or in batches.

## Most Efficient Usage Pattern

### Best default
- use `gpt-5-nano` for structured extraction
- use `gpt-5-mini` only for high-value user-facing writing

### More cost-efficient variant
- batch-answer structuring into fewer `gpt-5-nano` calls
- only generate a full report once per completed diagnosis
- only generate a weekly review once per completed weekly check-in

### Premium tier idea
- keep the default product on `nano + mini`
- reserve larger models for high-touch premium coaching later

## Prompting Recommendation

### For `gpt-5-nano`
- require JSON-only output
- provide fixed enums
- keep prompts short and schema-first
- reject verbose narrative output

### For `gpt-5-mini`
- feed normalized business context, not raw transcript alone
- provide explicit output sections
- constrain tone to practical consulting language
- ask for prioritization and rationale, not generic encouragement

## Build Recommendation

Phase 1:
- keep current rule engine
- add `gpt-5-nano` for answer structuring
- add `gpt-5-mini` for report generation

Phase 2:
- add weekly review generation with `gpt-5-mini`
- add blocker-note classification with `gpt-5-nano`

Phase 3:
- add subscription gating and usage analytics
- optimize prompt size and batching
