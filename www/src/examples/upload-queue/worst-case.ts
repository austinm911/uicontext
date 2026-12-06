import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { sx } from "../../../../src/Sx.ts"
import { UploadQueue } from "../../../../src/upload/UploadQueue.ts"
import { worstUploads } from "../_shared/upload-worst-case.ts"

const styles = stylex.create({ frame: { inlineSize: "min(100%, 34rem)" } })

// a hundred photos at once, a 2 GB video, a 120-character name, an empty file and a failed one
export const UploadQueueWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.frame)).children(
		UploadQueue(h, { props: { label: "Files", files: worstUploads, pausable: true } }),
	)

export const example = { title: "Worst case" }
