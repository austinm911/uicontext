import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Schema } from "effect"
import type { Outcome } from "../../../../src/domain/Outcome.ts"
import { AvatarUpload } from "../../../../src/upload/AvatarUpload.ts"

const Message = UiSchema.TaggedEnum({
	RequestedPhotoSave: { file: Schema.instanceOf(File) },
	RequestedPhotoRemove: {},
})

// Save hands you the cropped square as a PNG; answer with `outcome` for request "save" or "remove"
export const ProfilePhoto = (h: Html.H<typeof Message.Type>, photo: string | null, outcome: Outcome | null) =>
	AvatarUpload(h, {
		props: { name: "Maya Chen", src: photo, label: "Profile photo", outcome },
		onEmit: {
			RequestedSave: ({ file }) => Message.RequestedPhotoSave({ file }),
			RequestedRemove: () => Message.RequestedPhotoRemove(),
		},
	})
