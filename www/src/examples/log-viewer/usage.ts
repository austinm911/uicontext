import type { Html } from "effect/ui/html"
import { LogViewer, type LogLine } from "../../../../src/LogViewer.ts"

export const BuildLog = <M>(h: Html.H<M>, lines: ReadonlyArray<LogLine>, running: boolean) =>
	LogViewer(h, { props: { label: "Build log", lines, live: running } })
