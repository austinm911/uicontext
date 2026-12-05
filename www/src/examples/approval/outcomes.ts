import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import type { Actor } from "../../../../src/domain/Actor.ts"
import type { ApprovalState } from "../../../../src/Approval.ts"
import { Approval } from "../../../../src/Approval.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	stack: { display: "grid", gap: space.xl, inlineSize: "min(100%, 30rem)" },
})

const scout: Actor = { id: "scout", name: "Scout", kind: "agent" }
const grace: Actor = { id: "grace", name: "Grace Hopper", kind: "person" }
const choices = [
	{ id: "deny", label: "Deny", answered: "Denied", dismiss: true },
	{ id: "allow", label: "Approve", answered: "Approved", primary: true },
]

const card = <M>(
	h: Html.H<M>,
	id: string,
	title: string,
	value: string,
	state: typeof ApprovalState.Type,
	options: { readonly can?: ReadonlyArray<"answer">; readonly whoMayAnswer?: string } = {},
) =>
	Approval(h, {
		key: id,
		props: {
			id,
			title,
			fields: [{ label: "Change", value }],
			digest: `${id}:v1`,
			actor: scout,
			choices,
			can: options.can ?? ["answer"],
			...(options.whoMayAnswer === undefined ? {} : { whoMayAnswer: options.whoMayAnswer }),
			timeZone: "UTC",
			state,
		},
		onEmit: { RequestedChoose: () => undefined },
	})

// Each state the app can hand back: answered, expired, ended another way, and one this reader can't answer
export const ApprovalOutcomes = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.stack)).children(
		card(h, "invite-31", "Invite two contractors to the Design workspace", "lena@contractors.example, omar@contractors.example", {
			_tag: "Answered",
			choice: "allow",
			actor: grace,
			at: "2026-12-01T08:12:00Z",
		}),
		card(h, "close-88", "Close 14 stale issues in the Mobile project", "Issues untouched for 90 days", { _tag: "Expired" }),
		card(h, "rotate-7", "Rotate the webhook signing secret", "Webhook: invoices.paid", { _tag: "Retired", reason: "Stopped: the run was cancelled" }),
		card(h, "budget-3", "Raise the monthly model budget to $400", "From $250 to $400", { _tag: "Pending" }, {
			can: [],
			whoMayAnswer: "Only workspace owners can answer this.",
		}),
	)

export const example = {
	title: "Answered, expired and read-only",
	description: "The card after it's decided, when it timed out, when the run ended first, and for someone who may not answer.",
	order: 1,
}
