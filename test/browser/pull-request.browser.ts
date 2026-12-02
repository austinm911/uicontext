import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { afterEach, describe, expect, it } from "vitest"
import { userEvent } from "vitest/browser"
import { PullRequestCard, PullRequestCheck } from "../../src/kit/PullRequest.ts"
import { find, mount, until } from "./harness.ts"

// Re-running a failed check: the button leaves as the check runs again, and focus stays with it.

const Message = UiSchema.TaggedEnum({ Reran: { check: Schema.String } })

const Host = Html.component({
	name: "RerunHost",
	model: Schema.Struct({ checks: Schema.Array(PullRequestCheck) }),
	message: Message,
}).make({
	init: () => ({
		checks: [
			{ name: "lint", status: "failed", required: true, description: "2 problems" },
			{ name: "unit tests", status: "passed" },
		],
	}),
	update: {
		Reran: ($, { check }) => $.evolve({ checks: (checks) => checks.map((c) => (c.name === check ? { ...c, status: "pending" as const } : c)) }),
	},
	view: (h, model) =>
		PullRequestCard(h, {
			props: { id: "482", title: "Handle leads without an email domain", state: "open", checks: model.checks, can: ["rerun"] },
			onEmit: { RequestedReview: () => undefined, RequestedMerge: () => undefined, RequestedRerun: ({ check }) => Message.Reran({ check }) },
		}),
})

let dispose = async () => {}
afterEach(() => dispose())

describe("Pull Request", () => {
	it("keeps focus on the check's row after Re-run takes its button away", async () => {
		const mounted = mount(Host, {})
		dispose = mounted.dispose
		const rerun = await find<HTMLButtonElement>(mounted.root, 'button[aria-label="Re-run lint"]')
		rerun.focus()
		await userEvent.keyboard("{Enter}")
		await until(() => mounted.root.querySelector('button[aria-label="Re-run lint"]') === null, "the check runs again")
		await until(() => document.activeElement?.tagName === "LI", "focus is on the check's row")
		expect(document.activeElement?.textContent).toContain("lint")
	})
})
