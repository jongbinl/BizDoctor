# BizDoctor AI MVP API Draft

## Auth

### `POST /auth/signup`
Create a user account.

### `POST /auth/login`
Authenticate a user and start a session.

### `GET /auth/me`
Return current user information.

## Business Profile

### `POST /business-profiles`
Create a business profile.

### `GET /business-profiles/:id`
Fetch a business profile.

### `PATCH /business-profiles/:id`
Update business profile details.

## Diagnosis

### `POST /diagnosis-sessions`
Start a diagnosis session for a business profile.

### `GET /diagnosis-sessions/:id`
Fetch session state and progress.

### `POST /diagnosis-sessions/:id/answers`
Submit an answer for the current or specified question.

### `POST /diagnosis-sessions/:id/complete`
Mark the session complete and trigger analysis.

## Reports

### `GET /reports/:id`
Fetch a generated AI report.

### `GET /business-profiles/:id/latest-report`
Fetch the most recent report for a business profile.

### Future LLM-backed flow

Recommended internal pipeline:
- answer normalization with `gpt-5-nano`
- report generation with `gpt-5-mini`

## Actions

### `GET /business-profiles/:id/action-items`
Fetch dashboard action items.

### `POST /action-items`
Create a custom action item.

### `PATCH /action-items/:id`
Update task status, priority, or details.

## Weekly Check-ins

### `POST /weekly-checkins`
Create a weekly check-in entry.

### `GET /business-profiles/:id/weekly-checkins`
Fetch weekly check-in history.

## Future Progress Review

### `POST /weekly-progress-reviews/generate`
Generate a weekly progress review from daily tracking, weekly check-in, and action completion.

Recommended model:
- `gpt-5-mini` for final narrative generation

## Future Internal AI Services

### `POST /internal/answers/structure`
Normalize free-form diagnosis answers into JSON.

Recommended model:
- `gpt-5-nano`

### `POST /internal/blockers/classify`
Classify short blocker notes from daily tracking.

Recommended model:
- `gpt-5-nano`
