import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { Dropzone } from "../../../../src/upload/Dropzone.ts"
import { germanLabel } from "../_shared/worst-data.ts"

const styles = stylex.create({ stack: { display: "grid", gap: space.xl, inlineSize: "min(100%, 34rem)" } })

// a long name and a long list of types, a German word in the one-line strip, a full zone, a long reason it's off
export const DropzoneWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.stack)).children(
		Dropzone(h, {
			key: "long",
			props: {
				label: "Upload signed statements of work, purchase orders and supplier onboarding documents",
				accept: {
					types: [".pdf", ".docx", ".xlsx", ".pptx", "image/png", "image/jpeg", "image/heic", ".zip"],
					typeLabel: "PDF, Word, Excel, PowerPoint, PNG, JPG, HEIC or a ZIP of any of those",
					maxSize: 2 * 1024 * 1024 * 1024,
					maxFiles: 1_284,
				},
			},
		}),
		Dropzone(h, { key: "german", props: { label: germanLabel, prompt: `${germanLabel}dateienhochladen`, size: "sm" } }),
		Dropzone(h, { key: "full", props: { label: "Receipts", accept: { maxFiles: 10 }, count: 10 } }),
		Dropzone(h, {
			key: "off",
			props: {
				label: "Attachments",
				disabledReason: "Uploads are off for guests in this workspace. Ask an admin of Northwind Industries Holdings to invite you as a member.",
			},
		}),
	)

export const example = { title: "Worst case" }
