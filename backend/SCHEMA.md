# BizDoctor AI Data Model Draft

## Overview

This schema is designed for the MVP flow:

User
-> Business Profile
-> Diagnosis Session
-> Diagnosis Answers
-> Analysis Report
-> Action Items
-> Daily Tracking Entries
-> Weekly Check-ins
-> Weekly Progress Reviews

## Main Entities

### users

Stores account information.

| Field | Type | Notes |
| --- | --- | --- |
| id | uuid | primary key |
| email | string | unique |
| password_hash | string | auth credential |
| full_name | string nullable | optional |
| created_at | timestamp | required |
| updated_at | timestamp | required |

### business_profiles

Stores the core business setup entered by the user.

| Field | Type | Notes |
| --- | --- | --- |
| id | uuid | primary key |
| user_id | uuid | foreign key to users |
| business_name | string | required |
| industry | enum/string | required |
| business_stage | enum/string | idea / early / growth |
| monthly_revenue_range | enum/string | bucketed value |
| team_size | integer | required |
| primary_goal | enum/string | revenue / acquisition / operations / branding |
| created_at | timestamp | required |
| updated_at | timestamp | required |

### diagnosis_sessions

Tracks each diagnosis flow attempt.

| Field | Type | Notes |
| --- | --- | --- |
| id | uuid | primary key |
| user_id | uuid | foreign key to users |
| business_profile_id | uuid | foreign key to business_profiles |
| status | enum/string | in_progress / completed / abandoned |
| current_step | integer | wizard progress |
| started_at | timestamp | required |
| completed_at | timestamp nullable | optional |
| created_at | timestamp | required |
| updated_at | timestamp | required |

### diagnosis_answers

Stores raw and structured responses for each question.

| Field | Type | Notes |
| --- | --- | --- |
| id | uuid | primary key |
| diagnosis_session_id | uuid | foreign key to diagnosis_sessions |
| question_key | string | internal identifier |
| question_text | text | snapshot of prompt |
| answer_text | text | user answer |
| answer_json | json nullable | normalized answer |
| category | enum/string | market / offer / revenue / marketing / operations / brand / growth |
| created_at | timestamp | required |

### diagnosis_snapshots

Stores the normalized business state extracted from the full session.

| Field | Type | Notes |
| --- | --- | --- |
| id | uuid | primary key |
| diagnosis_session_id | uuid | unique foreign key |
| normalized_profile | json | structured summary used by engine |
| scoring_input | json | engine-ready feature map |
| created_at | timestamp | required |
| updated_at | timestamp | required |

### analysis_reports

Stores AI-generated diagnosis results.

| Field | Type | Notes |
| --- | --- | --- |
| id | uuid | primary key |
| diagnosis_session_id | uuid | foreign key |
| business_profile_id | uuid | foreign key |
| snapshot_summary | text | business snapshot |
| strengths | json | list of strengths |
| critical_issues | json | top 3 issues |
| seven_day_plan | json | actions for next 7 days |
| thirty_day_plan | json | actions for next 30 days |
| kpi_recommendations | json | KPI list with rationale |
| scorecard | json | category scores |
| created_at | timestamp | required |
| updated_at | timestamp | required |

### action_items

Stores actionable tasks surfaced from the report.

| Field | Type | Notes |
| --- | --- | --- |
| id | uuid | primary key |
| user_id | uuid | foreign key |
| business_profile_id | uuid | foreign key |
| analysis_report_id | uuid | foreign key |
| title | string | required |
| description | text nullable | optional |
| priority | enum/string | high / medium / low |
| timeline_days | integer | example: 7 or 30 |
| status | enum/string | pending / in_progress / completed |
| source | enum/string | ai_generated / user_created |
| created_at | timestamp | required |
| updated_at | timestamp | required |

### weekly_checkins

Stores weekly progress updates after the report is generated.

| Field | Type | Notes |
| --- | --- | --- |
| id | uuid | primary key |
| user_id | uuid | foreign key |
| business_profile_id | uuid | foreign key |
| week_start_date | date | required |
| wins | text nullable | optional |
| blockers | text nullable | optional |
| metrics_json | json nullable | KPI input |
| overall_status | enum/string | on_track / at_risk / off_track |
| created_at | timestamp | required |
| updated_at | timestamp | required |

### daily_tracking_entries

Stores day-by-day business operating inputs.

| Field | Type | Notes |
| --- | --- | --- |
| id | uuid | primary key |
| user_id | uuid | foreign key |
| business_profile_id | uuid | foreign key |
| entry_date | date | one entry per day per business |
| revenue | decimal nullable | daily revenue |
| lead_count | integer nullable | new leads or inquiries |
| sales_count | integer nullable | closed sales |
| visitor_count | integer nullable | traffic or visitors |
| ad_spend | decimal nullable | optional |
| completed_action_count | integer nullable | actions completed that day |
| blocker_note | text nullable | main blocker |
| notes | text nullable | optional extra context |
| created_at | timestamp | required |
| updated_at | timestamp | required |

### weekly_progress_reviews

Stores the generated weekly summary built from tracking data and the weekly check-in.

| Field | Type | Notes |
| --- | --- | --- |
| id | uuid | primary key |
| user_id | uuid | foreign key |
| business_profile_id | uuid | foreign key |
| weekly_checkin_id | uuid | foreign key |
| week_start_date | date | required |
| week_end_date | date | required |
| progress_summary | text | generated weekly narrative |
| kpi_summary | json | revenue, leads, sales, conversion, ad spend summary |
| action_summary | json | completed vs pending items |
| bottleneck_shift | text nullable | how the main issue changed |
| next_week_priorities | json | top 3 next actions |
| created_at | timestamp | required |
| updated_at | timestamp | required |

### subscriptions

Stores billing state for weekly access control.

| Field | Type | Notes |
| --- | --- | --- |
| id | uuid | primary key |
| user_id | uuid | foreign key |
| business_profile_id | uuid | foreign key nullable |
| plan_type | enum/string | free / weekly |
| status | enum/string | trialing / active / paused / canceled |
| billing_interval | enum/string | weekly |
| current_period_start | timestamp | required |
| current_period_end | timestamp | required |
| created_at | timestamp | required |
| updated_at | timestamp | required |

## Suggested Enums

### business_stage
- idea
- early_operation
- growth_stage

### primary_goal
- increase_revenue
- acquire_customers
- improve_operations
- strengthen_brand
- reduce_costs

### diagnosis_category
- market
- offer
- revenue
- marketing
- operations
- brand
- growth

## Normalized Diagnosis Snapshot Example

```json
{
  "business_stage": "early_operation",
  "industry": "service",
  "target_customer": "small business owners",
  "offer_clarity": "medium",
  "main_problems": ["low lead generation", "unclear positioning"],
  "monthly_revenue_range": "1000_5000",
  "marketing_channels": ["instagram", "referral"],
  "core_goal": "increase_revenue",
  "constraints": ["limited_budget", "solo_founder"]
}
```

## Relationship Notes

- One user can have one or more business profiles over time.
- One business profile can have multiple diagnosis sessions.
- One completed diagnosis session should produce one report in the MVP.
- One report can generate multiple action items.
- Weekly check-ins belong to a user and business profile, not just a single report.
- Daily tracking entries belong to a user and business profile and should usually be unique per date.
- Weekly progress reviews should be generated from a combination of tracking data, open action items, and a weekly check-in.

## Weekly Growth Loop

Recommended recurring loop:

1. User completes initial diagnosis
2. System creates action items and KPI focus
3. User records daily tracking entries
4. User completes weekly check-in
5. System generates weekly progress review
6. System refreshes next-week priorities
