import { Command, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Schema } from "effect"
import { Button } from "../../../../src/Button.ts"
import { EmptyState, ErrorBanner } from "../../../../src/States.ts"
import { SkeletonList } from "../../../../src/Skeleton.ts"
import { SegmentedControl } from "../../../../src/SegmentedControl.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, font, space } from "../../../../src/tokens.stylex.ts"
import { only } from "../../../../src/Emit.ts"

const styles = stylex.create({
	stack: { display: "grid", gap: space.lg, inlineSize: "min(100%, 34rem)" },
	note: { margin: 0, minBlockSize: "1.4em", fontSize: font.sm, color: color.muted },
	panel: {
		minBlockSize: 200,
		padding: space.lg,
		borderRadius: corner.card,
		backgroundColor: color.panel,
		boxShadow: `inset 0 0 0 1px ${color.line}`,
	},
})

const Shown = Schema.Literals(["loading", "empty", "failed", "refused"])

const Message = UiSchema.TaggedEnum({
	PickedState: { state: Shown },
	ClickedRetry: {},
	CompletedRetry: {},
	ClickedCreate: {},
	ClickedRequestAccess: {},
})

// stands in for the app's request: it fails again, so the banner stays to show
const Retry = Command.make("Example.RetryRuns", {}, () => Effect.sleep("900 millis").pipe(Effect.as(Message.CompletedRetry())))

// the app's words for each rejection its services can return
const copy = {
	Unreachable: { sentence: "Couldn't load this workflow's runs.", nextStep: "Check your connection, then try again.", action: "Try again" },
	NotAMember: {
		sentence: "You don't have access to Invoice sync.",
		nextStep: "Ask Maya Chen, its owner, to add you.",
		action: "Request access",
		tone: "neutral" as const,
	},
}

export const RunStates = Html.component({
	name: "RunStates",
	model: Schema.Struct({ state: Shown, retrying: Schema.Boolean, note: Schema.String }),
	message: Message,
}).make({
	init: () => ({ state: "empty", retrying: false, note: "" }),
	update: {
		PickedState: ($, { state }) => $.evolve({ state, retrying: false, note: "" }),
		ClickedRetry: ($) => ($.model.retrying ? $.model : $.evolve({ state: "loading", retrying: true }).run(Retry.make())),
		CompletedRetry: ($) => ($.model.retrying ? $.evolve({ state: "failed", retrying: false }) : $.model),
		ClickedCreate: ($) => $.evolve({ note: "The app would start a run." }),
		ClickedRequestAccess: ($) => $.evolve({ note: "Request sent. Maya Chen will get an email." }),
	},
	view: (h, { state, note }) =>
		h.div.attrs(sx(styles.stack)).children(
			SegmentedControl(h, {
				label: "State",
				size: "sm",
				value: state,
				options: [
					{ value: "loading", label: "Loading" },
					{ value: "empty", label: "Empty" },
					{ value: "failed", label: "Failed" },
					{ value: "refused", label: "No access" },
				],
				onChange: (value) => Message.PickedState({ state: value === "loading" || value === "failed" || value === "refused" ? value : "empty" }),
			}),
			h.div.attrs({ "aria-live": "polite", ...sx(styles.panel) }).children(
				state === "loading"
					? SkeletonList(h, { label: "Loading runs", shape: "rows", count: 4 })
					: state === "empty"
						? EmptyState(h, {
								icon: "↻",
								title: "No runs yet",
								hint: "Runs show here once Invoice sync is triggered. Run it now to see one.",
								actions: [Button(h, { tone: "primary" }).on("click", Message.ClickedCreate()).children("Run now")],
							})
						: ErrorBanner(h, {
								props: { agentId: "runs-error", rejection: state === "failed" ? "Unreachable" : "NotAMember", copy, urgent: state === "failed" },
								onEmit: only({
									RequestedAction: ({ rejection }) => (rejection === "Unreachable" ? Message.ClickedRetry() : Message.ClickedRequestAccess()),
								}),
							}),
			),
			h.p.attrs({ role: "status", ...sx(styles.note) }).children(note),
		),
})

export const example = { title: "Loading, empty, failed and no access", uses: "segmented-control skeleton" }
