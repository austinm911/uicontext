import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { RunHistory } from "../../../../src/Runs.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	stack: { display: "grid", gap: space.xxl, inlineSize: "100%" },
})

const ignore = { RequestedOpen: () => undefined, RequestedReplay: () => undefined, RequestedStop: () => undefined, RequestedDelete: () => undefined, RequestedMore: () => undefined }

export const RunsLoadingAndEmpty = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.stack)).children(
		// while the first page loads
		RunHistory(h, {
			key: "loading",
			props: { label: "Invoice sync runs", status: "loading", runs: [], timeZone: "UTC" },
			onEmit: ignore,
		}),
		// an automation that hasn't run yet says what will start it
		RunHistory(h, {
			key: "empty",
			props: {
				label: "Weekly digest runs",
				status: "ready",
				runs: [],
				timeZone: "UTC",
				hideColumns: ["cost"],
				empty: { title: "No runs yet", hint: "It runs every Monday at 9:00, or when you press Test." },
			},
			onEmit: ignore,
		}),
	)

export const example = {
	title: "Loading and empty",
	description: "`status: \"loading\"` while the first page arrives, and an `empty` title and hint before anything has run.",
	order: 2,
	stage: "fill",
}
