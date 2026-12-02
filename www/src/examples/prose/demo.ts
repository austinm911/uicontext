import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Prose } from "../../../../src/kit/Prose.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

// A coding agent's summary of a change: headings, a list that starts at 3, a table that scrolls
// inside its frame on a phone, code, a quote and a rule.

const styles = stylex.create({ frame: { inlineSize: "min(40rem, 100%)", paddingBlock: space.lg } })

const summary = `# Retry failed charges

The billing worker now retries a declined charge **three times** over a day before it marks the
invoice unpaid. Nothing changes for charges that succeed the first time.

## What changed

1. Read the decline code from the card network.
2. Schedule the retry with \`backoff(attempt)\`.
3. Email the customer only after the last attempt fails.

## Retry schedule

| Attempt | Wait | Emails sent | Share recovered |
| :------ | ---: | :---------: | --------------: |
| 1 | 1 hour | none | 38% |
| 2 | 6 hours | none | 21% |
| 3 | 24 hours | one | 9% |

\`\`\`ts
export const backoff = (attempt: number) => [Duration.hours(1), Duration.hours(6), Duration.hours(24)][attempt]
\`\`\`

> Declines for a closed account aren't retried: the card won't work again.

---

Tests cover each decline code. See [the runbook](https://example.com/runbooks/billing) for how to replay a day of retries.`

export const ChangeSummary = <M>(h: Html.H<M>) => h.div.attrs(sx(styles.frame)).children(Prose(h, summary))

export const example = { title: "A change summary" }
