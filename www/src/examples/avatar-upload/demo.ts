import { Command, UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Schema } from "effect"
import { Outcome } from "../../../../src/domain/Outcome.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, font, space } from "../../../../src/tokens.stylex.ts"
import { AvatarUpload } from "../../../../src/upload/AvatarUpload.ts"
import { portrait } from "../_shared/uploads.ts"

export const example = {
	title: "A profile photo",
	description: "Choose, drop or paste a picture, then move and zoom it in the circle. The new photo shows at once while it saves; Remove goes back to initials.",
	order: 1,
}

const Message = UiSchema.TaggedEnum({
	RequestedPhotoSave: { file: Schema.instanceOf(File) },
	RequestedPhotoRemove: {},
	SucceededStorePhoto: { src: Schema.NullOr(Schema.String), request: Schema.String },
})

// stands in for your file storage: a second to store the picture, which comes back as a URL
const StorePhoto = Command.make("profile/StorePhoto", { args: { file: Schema.NullOr(Schema.instanceOf(File)) } }, ({ file }) =>
	Effect.sleep("1 second").pipe(Effect.as(Message.SucceededStorePhoto({
		src: file === null ? null : URL.createObjectURL(file),
		request: file === null ? "remove" : "save",
	}))))

const styles = stylex.create({
	card: {
		display: "grid",
		gap: space.lg,
		inlineSize: "min(100%, 30rem)",
		padding: space.xl,
		borderWidth: 1,
		borderStyle: "solid",
		borderColor: color.line,
		borderRadius: corner.modal,
		backgroundColor: color.panel,
	},
	title: { margin: 0, fontSize: font.base, fontWeight: 600 },
	note: { margin: 0, color: color.muted, fontSize: font.sm },
})

export const ProfilePhoto = Html.component({
	name: "ProfilePhoto",
	model: Schema.Struct({ src: Schema.NullOr(Schema.String), outcome: Schema.NullOr(Outcome) }),
	message: Message,
}).make({
	init: () => ({ src: portrait, outcome: null }),
	update: {
		RequestedPhotoSave: ($, { file }) => $.evolve({ outcome: { _tag: "Pending", request: "save" } }).run(StorePhoto.make({ file })),
		RequestedPhotoRemove: ($) => $.evolve({ outcome: { _tag: "Pending", request: "remove" } }).run(StorePhoto.make({ file: null })),
		SucceededStorePhoto: ($, { src, request }) => $.evolve({ src, outcome: { _tag: "Accepted", request } }),
	},
	view: (h, model) =>
		h.section.attrs(sx(styles.card)).children(
			h.div.children(
				h.h3.attrs(sx(styles.title)).children("Profile photo"),
				h.p.attrs(sx(styles.note)).children("Shown on your comments, mentions and assigned issues."),
			),
			AvatarUpload(h, {
				props: { name: "Maya Chen", id: "maya", src: model.src, label: "Profile photo", size: 72, outcome: model.outcome },
				onEmit: {
					RequestedSave: ({ file }) => Message.RequestedPhotoSave({ file }),
					RequestedRemove: () => Message.RequestedPhotoRemove(),
				},
			}),
		),
})
