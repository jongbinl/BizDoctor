# BizDoctor AI Weekly Check-in Design

## Design Principle

The weekly check-in should feel lightweight for the user and high-value in the output.

That means:
- short input
- strong review output
- clear next-week priorities

The user should finish the check-in in under 5 minutes.

## Best Weekly Check-in Structure

Use 6 primary inputs.

### 1. Weekly KPI Snapshot

Capture the key numbers that matter most:
- revenue
- leads
- sales
- booked calls if relevant
- ad spend if relevant

These can be:
- auto-aggregated from daily tracking
- editable if the user wants to correct them

### 2. Biggest Win

Prompt:
- What went best this week?

Purpose:
- capture evidence of momentum
- help the system understand what is already working

### 3. Biggest Blocker

Prompt:
- What slowed the business down the most this week?

Purpose:
- identify the current operating bottleneck
- compare it against the prior diagnosis and prior week

### 4. Completed Actions

Prompt:
- Which recommended actions did you actually finish this week?

Purpose:
- measure execution consistency
- connect business progress to completed work

### 5. Missed Actions

Prompt:
- Which important actions did you not complete?

Purpose:
- detect execution gaps
- identify what is slipping repeatedly

### 6. Weekly Status

Prompt:
- How would you describe the week overall?

Options:
- `on_track`
- `at_risk`
- `off_track`

Purpose:
- get the user's self-assessment
- compare self-perception with actual KPI and action data

## Optional Input

If one more field is needed, use:

### Confidence For Next Week
- high
- medium
- low

This is useful for future churn risk and coaching tone, but not required for MVP.

## UX Recommendation

### Layout
- one compact panel
- top area shows auto-filled weekly KPI totals
- below that are 4 short textareas
- finish with a single status selector

### Time-to-complete target
- under 5 minutes

### Input philosophy
- users should mostly reflect, not do heavy manual accounting

## Best Progress View Structure

The progress view should be decision-oriented, not just reflective.

Recommended layout:

### Section 1. Weekly Status

Show:
- current status badge
- one-sentence AI summary

Example:
- `At Risk: lead interest exists, but weak follow-up is still reducing close rate.`

Purpose:
- communicate the state of the business in 5 seconds

### Section 2. KPI Movement

Show:
- revenue
- leads
- sales
- conversion
- ad spend if relevant

Display:
- this week
- last week
- delta

Purpose:
- quantify the business movement

### Section 3. Execution Score

Show:
- actions completed this week
- actions still open
- completion rate
- top missed action

Purpose:
- separate knowledge problems from execution problems

### Section 4. Bottleneck Shift

Show:
- last known bottleneck
- current bottleneck
- what changed

Purpose:
- make the product feel like a real operating system, not just a report archive

### Section 5. Next Week Priorities

Show exactly 3 items:
- priority 1
- priority 2
- priority 3

Each should answer:
- what to do
- why it matters
- what result it should improve

Purpose:
- turn reflection into action

## Recommended Visual Hierarchy

Top to bottom:

1. status summary
2. KPI movement
3. execution score
4. bottleneck shift
5. next-week priorities

The screen should move from:
- context
- to evidence
- to action

## Wireframe Outline

### Weekly Check-in Page

- Header: `Weekly Check-in`
- KPI recap strip
- Field: biggest win
- Field: biggest blocker
- Field: completed actions
- Field: missed actions
- Status selector
- Submit button

### Progress Review Page

- Card: weekly status
- Card row: KPI movement
- Card: execution score
- Card: bottleneck shift
- Card list: next-week priorities

## AI Summary Prompt Structure

### Inputs
- business profile
- latest report summary
- open and completed action items
- weekly KPI totals
- weekly check-in answers
- prior bottleneck if available

### Required Outputs
- weekly summary
- bottleneck shift
- next-week top 3 priorities

### Prompt Rules
- be concrete, not motivational
- avoid generic startup advice
- tie recommendations to this week's numbers and execution
- prefer one bottleneck over many
- prioritize actions that can happen next week

## Good Output Example

### Summary
- This week produced enough lead activity to create momentum, but inconsistent follow-up still reduced conversion from interest to paid work.

### Bottleneck Shift
- The bottleneck has moved from low demand to weak sales process discipline.

### Next Week Priorities
- Standardize one follow-up sequence for all new leads.
- Package one signature offer with clear scope and price anchor.
- Review lead-to-call conversion every Friday before adding more channels.

## Product Recommendation

If there is a tradeoff between adding more inputs or sharpening the progress output, choose sharper output.

The long-term value of BizDoctor AI is not that users type more.
It is that the system returns better weekly decisions.
