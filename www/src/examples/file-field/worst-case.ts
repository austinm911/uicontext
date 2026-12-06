import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import type { UploadItem } from "../../../../src/domain/Upload.ts"
import { FormField } from "../../../../src/FormControls.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { FileField } from "../../../../src/upload/FileField.ts"
import { longName, worstUploads } from "../_shared/upload-worst-case.ts"

const styles = stylex.create({ stack: { display: "grid", gap: space.xl, inlineSize: "min(100%, 26rem)" } })

const one: ReadonlyArray<UploadItem> = [
	{ id: "long", name: longName, size: 18_400_000, type: "application/pdf", loaded: 6_100_000, rate: 2_400_000, outcome: { _tag: "Pending", request: "long" } },
]

const failed: ReadonlyArray<UploadItem> = [
	{
		id: "failed",
		name: "عقد_توريد_المعدات_النهائي_الموقّع.pdf",
		size: 412_000,
		type: "application/pdf",
		loaded: 200_000,
		outcome: { _tag: "Refused", request: "failed", reason: "The server stopped answering partway through. Check your connection and try again." },
	},
]

// a 120-character name still uploading, an Arabic name that failed, a field at its limit of 104 files, one locked
export const FileFieldWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.stack)).children(
		FileField(h, { key: "one", props: { label: "Statement", value: one } }),
		FileField(h, { key: "failed", props: { label: "Contract", value: failed } }),
		FormField(h, { id: "all", label: "Site photos", description: "Up to 104 files, 2 GB each." }, (field) =>
			FileField(h, {
				key: "all",
				props: { field, label: "Site photos", value: worstUploads, multiple: true, accept: { maxSize: 2 * 1024 * 1024 * 1024, maxFiles: worstUploads.length } },
			})),
		FileField(h, { key: "locked", props: { label: "Signed copy", value: [], disabled: true, placeholder: "Uploads open once both parties have signed the master services agreement" } }),
	)

export const example = { title: "Worst case" }
