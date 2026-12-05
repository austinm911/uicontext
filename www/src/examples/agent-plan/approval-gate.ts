import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import type { Actor } from "../../../../src/domain/Actor.ts"
import { Approval, ApprovalState } from "../../../../src/kit/Approval.ts"
import { type Step, AgentPlan } from "../../../../src/kit/AgentPlan.ts"
import { sx } from "../../../../src/Sx.ts"

export const example = {
	title: "A step that waits for approval",
	description: "The run stops at a step that needs a person. The approval sits under that step; once answered, the step runs or is refused.",
	order: 2,
	uses: "approval domain",
}

const scout: Actor = { id: "scout", name: "Scout", kind: "agent" }
const ada: Actor = { id: "ada", name: "Ada Lovelace", kind: "person" }

const Message = UiSchema.TaggedEnum({ ChoseDeploy: { choice: Schema.String } })

const styles = stylex.create({ frame: { inlineSize: "min(100%, 38rem)" } })

export const GatedRun = Html.component({
	name: "GatedRun",
	model: Schema.Struct({ state: ApprovalState }),
	message: Message,
}).make({
	init: () => ({ state: { _tag: "Pending" as const } }),
	update: {
		// the app records the answer; a real one would also resume the run
		ChoseDeploy: ($, { choice }) => $.evolve({ state: { _tag: "Answered", choice, actor: ada, at: "2026-12-01T10:02:00Z" } }),
	},
	view: (h, model) => {
		const answered = model.state._tag === "Answered" ? model.state.choice : null
		const deploy: Step = {
			id: "deploy",
			title: "Deploy billing-api build 218 to production",
			status: answered === null ? "waiting" : answered === "deploy" ? "running" : "refused",
			input: '{ "service": "billing-api", "build": 218, "env": "production" }',
			...(answered === "deny" ? { error: "Ada denied the deploy." } : {}),
		}
		const steps: ReadonlyArray<Step> = [
			{ id: "build", title: "Built billing-api #218", status: "succeeded", duration: "1m 12s", result: "image sha256:9f2c…e41a" },
			{ id: "staging", title: "Deployed to staging and ran smoke tests", status: "succeeded", duration: "48s", result: "14 of 14 checks passed" },
			deploy,
		]
		return h.div.attrs(sx(styles.frame)).children(
			AgentPlan(h, {
				key: "steps-gate",
				label: "Release run",
				steps,
				detail: (step) =>
					step.id === "deploy"
						? Approval(h, {
								props: {
									id: "deploy-218",
									title: "Deploy build 218 to production",
									fields: [
										{ label: "Service", value: "billing-api" },
										{ label: "Changes", value: "Sign-in links last 30 minutes" },
									],
									digest: "deploy:billing-api:218",
									actor: scout,
									tool: "deploys.create",
									choices: [
										{ id: "deny", label: "Deny", dismiss: true },
										{ id: "deploy", label: "Deploy", primary: true },
									],
									can: ["answer"],
									state: model.state,
									timeZone: "UTC",
								},
								onEmit: { RequestedChoose: ({ choice }) => Message.ChoseDeploy({ choice }) },
							})
						: undefined,
			}),
		)
	},
})
