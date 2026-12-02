import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import type { UploadItem } from "../../../../src/domain/Upload.ts"
import { sx } from "../../../../src/Sx.ts"
import { UploadQueue } from "../../../../src/upload/UploadQueue.ts"

export const example = {
	title: "Every state",
	description: "Waiting its turn, sending with the time left, paused, done, and failed with the reason. The app passes each file's bytes sent and Outcome; the queue draws them.",
	order: 2,
}

const styles = stylex.create({ frame: { inlineSize: "min(100%, 34rem)" } })

const files: ReadonlyArray<UploadItem> = [
	{ id: "f1", name: "Q4 board deck — FINAL (approved by legal) v12.pdf", size: 18_400_000, type: "application/pdf", loaded: 18_400_000, outcome: { _tag: "Accepted", request: "f1" } },
	{ id: "f2", name: "site-walkthrough.mov", size: 2_147_483_648, type: "video/quicktime", loaded: 812_000_000, rate: 9_400_000, outcome: { _tag: "Pending", request: "f2" } },
	{ id: "f3", name: "customer-interviews.zip", size: 342_000_000, type: "application/zip", loaded: 120_000_000, paused: true, outcome: { _tag: "Pending", request: "f3" } },
	{ id: "f4", name: "pricing-model.xlsx", size: 2_400_000, type: "", loaded: 1_100_000, outcome: { _tag: "Refused", request: "f4", reason: "The server stopped answering. Try again." } },
	{ id: "f5", name: "notes.md", size: 0, type: "text/markdown", loaded: 0 },
]

export const QueueStates = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.frame)).children(
		UploadQueue(h, {
			props: { label: "Files", files, pausable: true, locale: "en-US" },
			onEmit: {
				RequestedPause: () => undefined,
				RequestedResume: () => undefined,
				RequestedCancel: () => undefined,
				RequestedRetry: () => undefined,
				RequestedRemove: () => undefined,
				RequestedClearDone: () => undefined,
			},
		}),
	)
