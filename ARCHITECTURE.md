# BizDoctor AI Architecture

## Overview

BizDoctor AI is an AI consulting app for solo founders and small business operators.

The core product flow is:

Landing
-> Authentication
-> Business setup
-> AI diagnosis session
-> AI analysis
-> Report
-> Action dashboard
-> Daily tracking
-> Weekly check-in
-> Weekly progress review

## Frontend Scope

The frontend is responsible for:
- Landing page
- Authentication screens
- Business setup form
- Diagnosis question flow
- Report presentation
- Action dashboard
- Daily tracking entry
- Weekly check-in UI
- Progress dashboard and trend views

## Backend Scope

The backend is responsible for:
- Authentication and user profile handling
- Business profile storage
- Diagnosis session orchestration
- Structured answer storage
- Analysis generation pipeline
- Report generation and persistence
- Daily tracking storage and KPI aggregation
- Action item and weekly check-in APIs
- Weekly progress review generation
- Subscription eligibility and plan gating later

## Suggested MVP Tech Direction

### Frontend
- React-based web app
- Wizard-style and report-focused UI
- Auth session handling
- API integration with backend

### Backend
- REST API
- Relational database
- LLM integration layer
- Rule-based diagnosis layer
- Report and action generation service

## Core Product Modules

### 1. Identity
- Sign up
- Log in
- Session management

### 2. Business Profile
- Business metadata
- Goal selection
- Revenue and team context

### 3. Diagnosis Session
- Question delivery
- Adaptive follow-up logic
- Answer capture
- Structured summary output

### 4. Analysis Engine
- Rule-based scoring
- LLM interpretation
- Bottleneck identification
- Prioritized recommendations

#### Recommended LLM Split
- Rule engine: question selection, score calculation, KPI aggregation
- `gpt-5-nano`: answer structuring and short classification
- `gpt-5-mini`: diagnosis report writing, weekly progress review, next-week priorities

### 5. Reporting
- Business snapshot
- Strengths
- Critical issues
- 7 day plan
- 30 day plan
- KPI recommendations

### 6. Execution Layer
- Action dashboard
- Daily business log
- KPI aggregation
- Status tracking
- Weekly check-in
- Weekly progress review
- Next-week action plan refresh

## MVP Deliverables

The first shippable version should include:
- One business profile per user
- One active diagnosis flow
- One generated report per completed diagnosis
- Action item tracking from AI recommendations
- Daily manual tracking
- Weekly manual check-in
- Weekly progress summary generated from tracking plus check-in

## Out of Scope for Current MVP

The following ideas are intentionally excluded for now:
- File upload analysis
- Team collaboration
- Competitive analysis automation
- Market research automation
- AI coach chatbot
- Industry-specific deep templates beyond lightweight presets

## LLM Implementation Note

The product should not be LLM-first in every layer.

The most efficient architecture is:
- deterministic backend logic for branching and math
- low-cost extraction model for structured answer normalization
- mid-tier generation model for user-facing summaries and coaching language

See [LLM_STRATEGY.md](/Users/ijongbin/Desktop/BizDoctorAI/LLM_STRATEGY.md) for the detailed model allocation and cost assumptions.
