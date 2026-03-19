# BizDoctor AI Weekly Growth Product Plan

## Product Direction

BizDoctor AI should evolve from a one-time diagnosis tool into a weekly growth operating system for solo founders and small business operators.

The diagnosis remains the onboarding engine.
The recurring value comes from daily tracking, weekly review, and refreshed priorities.

## Core Product Loop

1. Diagnose the business baseline
2. Generate a 7-day action plan
3. Track daily business activity
4. Capture weekly reflection
5. Generate a weekly progress review
6. Refresh next-week priorities

## Why This Direction Wins

### Generic AI Tools
- provide on-demand answers
- do not retain business context in a structured way
- rarely create accountability loops

### BizDoctor AI
- starts from a structured diagnosis
- tracks business performance over time
- compares week-to-week execution
- adjusts recommendations using live business context

This creates a stronger reason to return and a clearer basis for subscription revenue.

## Recommended Monetization

### Free Tier
- one business profile
- one diagnosis
- one report
- limited action dashboard

### Weekly Subscription
- daily tracking
- weekly check-in
- weekly progress review
- refreshed action plan
- KPI trends and performance visibility

## MVP for Weekly Product

### Phase 1
- diagnosis
- report
- action dashboard
- daily tracking entry
- weekly check-in
- weekly progress summary

### Phase 2
- trend charts
- streaks and completion consistency
- automated reminder cadence
- subscription billing

## Daily Tracking Schema

Users should be able to log the following quickly each day:

- revenue
- leads
- sales
- visitors
- ad spend
- actions completed
- blocker
- optional notes

## Weekly Check-in Schema

Users should answer:

- biggest win
- biggest blocker
- completed actions
- missed actions
- weekly status
- confidence for next week

See [WEEKLY_CHECKIN_DESIGN.md](/Users/ijongbin/Desktop/BizDoctorAI/WEEKLY_CHECKIN_DESIGN.md) for the recommended input design, UX structure, and progress view layout.

## Weekly Progress Review Output

The system should generate:

- summary of the week
- KPI movement
- execution score
- bottleneck shift
- next-week top 3 priorities

## Data and Analysis Pipeline

### Inputs
- business profile
- diagnosis answers
- report and action items
- daily tracking entries
- weekly check-in

### Processing
- aggregate 7-day KPIs
- compare against prior week
- compare action completion vs plan
- identify most likely current bottleneck
- generate next-week priority recommendations

### Outputs
- weekly progress review
- updated dashboard state
- updated action focus

## Suggested Dashboard Sections

### Overview
- current weekly status
- active bottleneck
- top KPI focus

### Daily Tracking
- last 7 entries
- submit today's numbers

### Execution
- action items completed this week
- overdue items

### Review
- latest weekly progress summary
- next-week priorities
