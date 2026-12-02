import { UiSchema } from "@effect/ui"
import { Html, HtmlCommand } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Button } from "../../../../src/Button.ts"
import { type BreadcrumbStep, Breadcrumbs } from "../../../../src/kit/Breadcrumbs.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"

// A deep page: the first step and the last two show, and the rest fold into "…". Choose a step to
// open it; the trail is shorter from there.

const styles = stylex.create({
	frame: { display: "flex", flexDirection: "column", gap: space.lg, inlineSize: "min(100%, 40rem)" },
	page: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: space.md, flexWrap: "wrap" },
	title: { margin: 0, fontSize: font.base, fontWeight: 600, color: color.fg, outline: "none" },
	note: { margin: 0, color: color.muted, fontSize: font.sm },
})

// after a step opens, focus lands on the new page's title, as an app's router would move it
const PageTitle = Html.ref("DeepTrail.title", "h3")

const trail: ReadonlyArray<BreadcrumbStep> = [
	{ id: "eng", label: "Engineering", icon: "🛠️" },
	{ id: "platform", label: "Platform", icon: "🧱" },
	{ id: "storage", label: "Storage", icon: "🗄️" },
	{ id: "runbooks", label: "Runbooks", icon: "📒" },
	{ id: "failover", label: "Regional failover", icon: "🚨" },
]

const Message = UiSchema.TaggedEnum({ OpenedStep: { id: Schema.String }, Focused: {} })

export const DeepTrail = Html.component({
	name: "DeepTrail",
	model: Schema.Struct({ at: Schema.String }),
	message: Message,
}).make({
	init: () => ({ at: "failover" }),
	update: {
		OpenedStep: ($, { id }) => $.evolve({ at: id }).run(HtmlCommand.focus(PageTitle, () => Message.Focused())),
		Focused: ($) => $.model,
	},
	view: (h, { at }) => {
		const shown = trail.slice(0, trail.findIndex((s) => s.id === at) + 1)
		const page = shown.at(-1)!
		const deepest = trail.at(-1)!
		return h.div.attrs(sx(styles.frame)).children(
			Breadcrumbs(h, { props: { trail: shown }, onEmit: { RequestedOpen: ({ id }) => Message.OpenedStep({ id }) } }),
			h.div.attrs(sx(styles.page)).children(
				h.h3.ref(PageTitle).attrs({ tabindex: "-1", ...sx(styles.title) }).children(page.label),
				at !== deepest.id && Button(h, { size: "sm", emphasis: "outline" }).on("click", Message.OpenedStep({ id: deepest.id })).children(`Open ${deepest.label}`),
			),
			h.p.attrs(sx(styles.note)).children(at === deepest.id ? "Five levels deep: the middle folds into “…”." : `${shown.length} levels deep.`),
		)
	},
})

export const example = { title: "A deep page" }
