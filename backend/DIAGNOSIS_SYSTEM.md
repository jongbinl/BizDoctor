# BizDoctor AI Diagnosis System

## Goal

The diagnosis system should not ask the exact same fixed 20 questions to every user.

Instead, the MVP should use:
- common core questions
- stage-based branch questions
- industry-based branch questions
- answer-based follow-up questions

This keeps the session relevant while still producing a consistent normalized output for scoring and report generation.

## Design Principle

Questions can vary.
The output structure should stay consistent.

That means:
- the user experience feels personalized
- the diagnosis engine still receives predictable data
- scoring and report generation remain stable

## Recommended MVP Shape

### Question Bank Size
- Total bank: 40 to 60 questions
- Typical session shown to one user: 15 to 25 questions

### Session Composition
- Core questions: 8
- Stage-based branch questions: 4 to 6
- Industry-based branch questions: 4 to 6
- Answer-based follow-up questions: 3 to 5

## Core Diagnosis Categories

Every question should belong to one of these categories:
- business_basics
- market
- offer
- revenue
- marketing
- operations
- brand
- growth

## Question Object Structure

Each question in the bank should use a consistent shape.

```json
{
  "question_key": "target_customer",
  "category": "market",
  "label": "Target Customer",
  "question": "Who is your primary customer today?",
  "answer_type": "text",
  "required": true,
  "goal": "Measure customer clarity",
  "mapping_target": "target_customer.primary_segment",
  "stage_scope": ["idea", "early_operation", "growth_stage"],
  "industry_scope": ["all"],
  "follow_up_rules": []
}
```

## Required Question Fields

### `question_key`
Stable internal identifier.

### `category`
Used for scoring and grouping in the final report.

### `label`
Short internal UI/admin label.

### `question`
The exact user-facing prompt.

### `answer_type`
One of:
- text
- textarea
- single_select
- multi_select
- number
- currency_range
- boolean

### `required`
Whether the system should insist on a valid answer.

### `goal`
Why this question exists.

### `mapping_target`
Where the answer should go in the normalized diagnosis snapshot.

### `stage_scope`
Which business stages this question applies to.

### `industry_scope`
Which industries this question applies to.

### `follow_up_rules`
Rules that decide whether additional questions should appear next.

## Industry Scope for MVP

Recommended initial industry groups:
- ecommerce
- food_beverage
- coaching_consulting
- content_creator
- freelancer_service
- education
- saas
- general_service

## Business Stage Scope for MVP

- idea
- early_operation
- growth_stage

## Question Selection Logic

The diagnosis flow should work in four layers.

### Layer 1. Core Questions

Always ask these questions first.

Purpose:
- identify business type
- identify business stage
- understand current goal
- surface the main bottleneck

### Layer 2. Stage-Based Questions

Ask questions based on business stage.

Examples:
- idea: customer problem clarity, validation, MVP readiness
- early_operation: lead generation, conversion, fulfillment, repeat purchase
- growth_stage: retention, delegation, systems, scaling constraints

### Layer 3. Industry-Based Questions

Ask questions based on business model differences.

Examples:
- ecommerce: AOV, repeat purchase, traffic sources, margin
- coaching_consulting: lead source, sales calls, closing rate, offer packaging
- food_beverage: dine-in vs delivery mix, repeat customers, labor efficiency
- saas: MRR, churn, activation, onboarding friction

### Layer 4. Answer-Based Follow-Up

Ask follow-up questions only when the previous answer indicates a likely bottleneck.

Examples:
- if `marketing_channels` includes `instagram`, ask about posting consistency and conversion
- if `monthly_revenue_range` is non-zero but margin is low, ask about cost structure
- if `team_size` is 1, ask about founder workload and automation gaps

## Recommended Core Questions

These are the 8 questions every user should answer.

| Order | Key | Category | Purpose |
| --- | --- | --- | --- |
| 1 | business_summary | business_basics | Understand what the business does |
| 2 | target_customer | market | Understand who the business serves |
| 3 | business_model | revenue | Understand how money is made |
| 4 | business_stage_check | business_basics | Confirm current stage |
| 5 | primary_goal_detail | growth | Capture the near-term objective |
| 6 | current_bottleneck | growth | Surface the main issue |
| 7 | acquisition_channels | marketing | Understand where demand comes from |
| 8 | delivery_process | operations | Understand how the business runs today |

## Stage-Based Question Sets

### Idea Stage

Focus:
- customer problem clarity
- validation
- business model readiness
- MVP scope

Recommended questions:
- customer_problem_definition
- validation_evidence
- current_solution_alternatives
- mvp_readiness
- monetization_plan
- confidence_level

### Early Operation

Focus:
- lead flow
- conversion
- pricing
- margin
- fulfillment

Recommended questions:
- monthly_sales_state
- lead_volume
- conversion_process
- pricing_confidence
- margin_health
- repeat_customer_pattern

### Growth Stage

Focus:
- repeatability
- delegation
- systems
- expansion constraints

Recommended questions:
- retention_strength
- team_dependency
- operational_bottleneck
- systems_stack
- scaling_constraint
- expansion_goal

## Industry-Based Question Sets

### Ecommerce
- average_order_value
- repeat_purchase_rate
- primary_traffic_source
- return_or_inventory_issue

### Coaching / Consulting
- lead_source
- consultation_conversion
- offer_packaging
- authority_signal

### Food & Beverage
- dine_in_delivery_mix
- peak_hour_capacity
- repeat_visit_rate
- labor_or_cost_pressure

### Content Creator
- audience_platform
- monetization_mix
- audience_to_buyer_conversion
- platform_dependency_risk

### Freelancer / Service
- inquiry_source
- proposal_conversion
- service_packaging
- capacity_limit

### Education
- learner_segment
- course_delivery_model
- enrollment_source
- completion_or_retention_issue

### SaaS
- mrr_range
- activation_rate
- churn_signal
- onboarding_friction

### General Service
- client_source
- offer_differentiation
- closing_rate
- service_delivery_friction

## Follow-Up Rule Design

Each follow-up rule should connect a trigger answer to a next question.

Example shape:

```json
{
  "source_question_key": "acquisition_channels",
  "operator": "includes",
  "value": "instagram",
  "next_question_key": "instagram_conversion_process",
  "reason": "User depends on Instagram, so channel conversion quality matters."
}
```

## Recommended Follow-Up Rules for MVP

### Marketing Follow-Ups
- If acquisition channel includes `instagram` -> ask `instagram_conversion_process`
- If acquisition channel includes `paid_ads` -> ask `paid_ads_profitability`
- If acquisition channel includes `referral` -> ask `referral_systemization`

### Revenue Follow-Ups
- If user says revenue exists -> ask `margin_health`
- If user says margin is low -> ask `cost_structure_pressure`
- If user says no repeat customers -> ask `retention_reason`

### Operations Follow-Ups
- If team size is `1` -> ask `founder_workload_pressure`
- If delivery process is manual -> ask `automation_gap`
- If fulfillment delays are mentioned -> ask `fulfillment_failure_point`

### Brand / Offer Follow-Ups
- If target customer answer is vague -> ask `customer_niche_clarity`
- If differentiation is unclear -> ask `offer_uniqueness`
- If conversion is weak despite traffic -> ask `trust_barrier`

## Example Session Paths

### Path A: Early-Stage Coach
- 8 core questions
- 5 early operation questions
- 4 coaching questions
- 3 follow-up questions about lead source, sales conversion, and offer clarity
- Total: 20 questions

### Path B: Growth Ecommerce Business
- 8 core questions
- 5 growth-stage questions
- 4 ecommerce questions
- 4 follow-up questions about repeat purchase, margin, paid ads, and operations
- Total: 21 questions

### Path C: Idea-Stage SaaS Founder
- 8 core questions
- 5 idea-stage questions
- 4 SaaS questions
- 3 follow-up questions about problem validation and onboarding assumptions
- Total: 20 questions

## Normalized Output Requirements

Even if the user sees different questions, the diagnosis engine should output a consistent normalized profile.

Recommended top-level fields:

```json
{
  "business_stage": "",
  "industry": "",
  "business_model": "",
  "target_customer": {
    "primary_segment": "",
    "clarity_score": 0
  },
  "offer": {
    "summary": "",
    "clarity_score": 0,
    "differentiation_score": 0
  },
  "revenue": {
    "monthly_revenue_range": "",
    "margin_health": "",
    "repeat_customer_pattern": ""
  },
  "marketing": {
    "channels": [],
    "lead_flow_strength": "",
    "conversion_strength": ""
  },
  "operations": {
    "team_size": 0,
    "delivery_model": "",
    "automation_level": ""
  },
  "brand": {
    "positioning_clarity": "",
    "trust_signal_strength": ""
  },
  "growth": {
    "primary_goal": "",
    "main_constraints": [],
    "main_bottleneck": ""
  }
}
```

## Scoring Hint

The system should not score directly from raw text alone.

Preferred flow:
- collect raw answer
- normalize into structured fields
- map structured fields into scoring signals
- produce category scores

Example:
- vague target customer -> low customer clarity
- one strong acquisition channel + clear conversion path -> higher marketing score
- solo founder + heavy manual workload -> lower operations score

## MVP Output Expectation

The system should ultimately support:
- one personalized diagnosis session per business
- one normalized diagnosis snapshot
- one scorecard
- one business report
- one AI-generated action plan
