import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Schema } from "effect"
import type { ApprovalState } from "../../../../src/kit/Approval.ts"
import { Approval } from "../../../../src/kit/Approval.ts"

const Message = UiSchema.TaggedEnum({ AnsweredApproval: { choice: Schema.String } })

export const DeployApproval = (h: Html.H<typeof Message.Type>, state: typeof ApprovalState.Type) =>
	Approval(h, {
		props: {
			id: "deploy-218",
			title: "Deploy build 218 to production",
			fields: [{ label: "Service", value: "billing-api" }],
			digest: "deploy:billing-api:218",
			actor: { id: "scout", name: "Scout", kind: "agent" },
			choices: [
				{ id: "deny", label: "Deny", dismiss: true },
				{ id: "allow", label: "Deploy", primary: true },
			],
			can: ["answer"],
			// your app keeps the state: Pending, then Answered once it records the choice
			state,
		},
		onEmit: { RequestedChoose: ({ choice }) => Message.AnsweredApproval({ choice }) },
	})
