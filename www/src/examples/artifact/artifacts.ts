import type { Actor } from "../../../../src/domain/Actor.ts"
import type { ArtifactContent } from "../../../../src/kit/Artifact.ts"

// What a coding agent handed back after fixing checkout retries: a patch, its test, and a summary.

export const forge: Actor = { id: "forge", name: "Forge", kind: "agent" }

export const artifacts: ReadonlyArray<{
	readonly id: string
	readonly kind: string
	readonly title: string
	readonly detail: string
	readonly content: ArtifactContent
}> = [
	{
		id: "patch",
		kind: "code",
		title: "retry.ts",
		detail: "src/payments · 16 lines",
		content: {
			_tag: "Code",
			language: "ts",
			filename: "src/payments/retry.ts",
			text: `import { GatewayTimeout } from "./errors.ts"
import { sleep } from "./time.ts"

// A declined card is the customer's answer: retrying only charges them twice.
// A timeout is ours, so it backs off and tries again, at most three times.
export async function chargeWithRetry<A>(charge: () => Promise<A>): Promise<A> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await charge()
    } catch (error) {
      if (!(error instanceof GatewayTimeout) || attempt > 3) throw error
      await sleep(200 * 2 ** attempt)
    }
  }
}
`,
		},
	},
	{
		id: "summary",
		kind: "report",
		title: "Why retries charged twice",
		detail: "Summary · 2 min read",
		content: {
			_tag: "Markdown",
			text: "## What happened\n\nSince the 5 PM deploy, a declined card was retried like a timeout. **31 customers** were charged twice between 17:04 and 21:40.\n\n## The fix\n\n- Retry only `GatewayTimeout`, with backoff, at most 3 times\n- Never retry `CardDeclined`\n- A test covers both\n\nRefunds for the 31 charges are in the support queue.",
		},
	},
]
