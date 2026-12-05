import { UiSchema } from "effect/ui"
import type { Html } from "effect/ui/html"
import { Schema } from "effect"
import type { UploadItem } from "../../../../src/domain/Upload.ts"
import { FormField } from "../../../../src/FormControls.ts"
import { FileField } from "../../../../src/upload/FileField.ts"

const Message = UiSchema.TaggedEnum({
	PickedResume: { file: Schema.instanceOf(File) },
	RequestedRemoveResume: { id: Schema.String },
})

// One file, in a form: the label opens the picker, and the field shows the file once chosen
export const ResumeField = (h: Html.H<typeof Message.Type>, value: ReadonlyArray<UploadItem>) =>
	FormField(h, { id: "resume", label: "Résumé", description: "PDF, up to 5 MB." }, (field) =>
		FileField(h, {
			props: { field, value, accept: { types: [".pdf"], typeLabel: "PDF", typeNoun: "a PDF", maxSize: 5 * 1024 * 1024 } },
			onEmit: {
				RequestedPick: ({ files }) => (files[0] === undefined ? undefined : Message.PickedResume({ file: files[0] })),
				Refused: () => undefined,
				RequestedRemove: ({ id }) => Message.RequestedRemoveResume({ id }),
				RequestedRetry: () => undefined,
			},
		}))
