import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { ImageCrop } from "../../../../src/upload/ImageCrop.ts"
import { CropArea } from "../../../../src/upload/crop.ts"

const Message = UiSchema.TaggedEnum({ CroppedCover: { area: CropArea } })

// The crop is yours: keep `area` (in the image's pixels) and pass it back as `value`
export const CoverCrop = (h: Html.H<typeof Message.Type>, src: string, area: CropArea | null) =>
	ImageCrop(h, {
		props: { src, label: "Cover image", value: area, aspect: 16 / 9 },
		onEmit: { RequestedCrop: ({ area }) => Message.CroppedCover({ area }) },
	})
