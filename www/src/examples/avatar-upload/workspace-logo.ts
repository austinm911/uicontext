import { Command, UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Schema } from "effect"
import { Outcome } from "../../../../src/domain/Outcome.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"
import { AvatarUpload } from "../../../../src/upload/AvatarUpload.ts"
import { workspaceLogo } from "../_shared/uploads.ts"

export const example = {
	title: "A workspace logo",
	description: "A rounded square for a workspace. It takes PNG, JPG or SVG; anything else is turned away with the reason.",
	order: 2,
}

const Message = UiSchema.TaggedEnum({
	RequestedLogoSave: { file: Schema.instanceOf(File) },
	RequestedLogoRemove: {},
	CompletedStoreLogo: { src: Schema.NullOr(Schema.String), outcome: Outcome },
})

// stands in for your server: a moment to store the logo, which comes back as a URL
const StoreLogo = Command.make("workspace/StoreLogo", { args: { file: Schema.NullOr(Schema.instanceOf(File)) } }, ({ file }) =>
	Effect.sleep("800 millis").pipe(Effect.as(
		file === null
			? Message.CompletedStoreLogo({ src: null, outcome: { _tag: "Accepted", request: "remove" } })
			: Message.CompletedStoreLogo({ src: URL.createObjectURL(file), outcome: { _tag: "Accepted", request: "save" } }),
	)))

const styles = stylex.create({
	row: { display: "grid", gap: space.md, inlineSize: "min(100%, 30rem)" },
	label: { margin: 0, fontSize: font.sm, fontWeight: 500 },
	note: { margin: 0, color: color.muted, fontSize: font.sm },
})

export const WorkspaceLogo = Html.component({
	name: "WorkspaceLogo",
	model: Schema.Struct({ src: Schema.NullOr(Schema.String), outcome: Schema.NullOr(Outcome) }),
	message: Message,
}).make({
	init: () => ({ src: workspaceLogo, outcome: null }),
	update: {
		RequestedLogoSave: ($, { file }) => $.evolve({ outcome: { _tag: "Pending", request: "save" } }).run(StoreLogo.make({ file })),
		RequestedLogoRemove: ($) => $.evolve({ outcome: { _tag: "Pending", request: "remove" } }).run(StoreLogo.make({ file: null })),
		// a refused save keeps the logo there was
		CompletedStoreLogo: ($, { src, outcome }) => $.evolve({ src: outcome._tag === "Refused" ? $.model.src : src, outcome }),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.row)).children(
			h.p.attrs(sx(styles.label)).children("Workspace logo"),
			AvatarUpload(h, {
				props: {
					name: "Northwind Labs",
					src: model.src,
					label: "Workspace logo",
					shape: "square",
					size: 64,
					accept: { types: ["image/png", "image/jpeg", "image/svg+xml"], typeLabel: "PNG, JPG or SVG", typeNoun: "an image we can show", maxSize: 5 * 1024 * 1024 },
					outcome: model.outcome,
				},
				onEmit: {
					RequestedSave: ({ file }) => Message.RequestedLogoSave({ file }),
					RequestedRemove: () => Message.RequestedLogoRemove(),
				},
			}),
			h.p.attrs(sx(styles.note)).children("Shown in the sidebar and on invitations. Square works best, at least 256 px."),
		),
})
