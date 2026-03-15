# Feature: Citation Confidence Indicators

## Decision

I added citation confidence indicators to every AI response so users can judge
trustworthiness at a glance.

I designed the feature with three states:

- Green for well-cited answers with 3+ citations
- Amber for weakly cited answers with 1-2 citations
- Red for answers with no document grounding

For cited answers, I also surface the cited document and page details and
support jumping to the referenced location in the document viewer.

## Why We Prioritized It

The user data (under `/data`) showed me a strong trust problem, not just a workflow problem.

- Zero-citation responses made up 16.2% of all responses but drove 32% of all
  negative feedback
- Responses with zero citations generated 80% negative feedback
- Responses with 3+ citations achieved 87-88% satisfaction

The user interviews matched the data. The recurring message was that being
uncertain is acceptable, but sounding confident without grounding is not.

That made citation confidence a higher-priority investment for me than
secondary workflow features like exports or annotations. Multi-document
conversations improved input flexibility; citation confidence improves output
trust.

## Scope

I intentionally focused this decision on lightweight trust signals rather than
full citation management.

Included:

- A visible confidence state on every assistant response
- Structured rendering of a trailing `Sources:` block
- Jump-to-source actions for cited document locations

Not included:

- Backend citation metadata models
- Persistent dismissed-warning state
- Inline highlighted quoted passages inside the answer body

## What I'd do next with more time

- Surface cited passage text inline, not just document and page metadata
- Improve jump-to-source so it highlights the referenced passage on the page
- Track citation rate and zero-citation frequency as product health metrics
- Evaluate whether very high citation counts reduce readability or clarity