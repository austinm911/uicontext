import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { type BreadcrumbStep, Breadcrumbs } from "../../../../src/kit/Breadcrumbs.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"

// A deep page: the first step and the last two show, and the rest fold into "…". Choose a step to
// open it; the trail is shorter from there.

const styles = stylex.create({
	frame: { display: "flex", flexDirection: "column", gap: space.lg, inlineSize: "min(100%, 40rem)" },
	note: { margin: 0, color: color.muted, fontSize: font.sm },
})

const trail: ReadonlyArray<BreadcrumbStep> = [
	{ id: "eng", label: "Engineering", icon: "🛠️" },
	{ id: "platform", label: "Platform", icon: "🧱" },
	{ id: "storage", label: "Storage", icon: "🗄️" },
	{ id: "runbooks", label: "Runbooks", icon: "📒" },
	{ id: "failover", label: "Regional failover", icon: "🚨" },
]

const Message = UiSchema.TaggedEnum({ OpenedStep: { id: Schema.String } })

export const DeepTrail = Html.component({
	name: "DeepTrail",
	model: Schema.Struct({ at: Schema.String }),
	message: Message,
}).make({
	init: () => ({ at: "failover" }),
	update: { OpenedStep: ($, { id }) => $.evolve({ at: id }) },
	view: (h, { at }) => {
		const shown = trail.slice(0, trail.findIndex((s) => s.id === at) + 1)
		return h.div.attrs(sx(styles.frame)).children(
			Breadcrumbs(h, { props: { trail: shown }, onEmit: { RequestedOpen: ({ id }) => Message.OpenedStep({ id }) } }),
			h.p.attrs(sx(styles.note)).children(at === "failover" ? "Five levels deep: the middle folds into “…”." : "Back up the tree. Reload the example to go deep again."),
		)
	},
})

export const example = { title: "A deep page" }
