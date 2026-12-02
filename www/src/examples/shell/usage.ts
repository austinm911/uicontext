import type { Html } from "@effect/ui/html"
import { Terminal, type TerminalEntry } from "../../../../src/kit/Shell.ts"

// your app appends output to the running entry as the shell writes it; `exitCode: null` while it runs
export const AgentTerminal = <M>(h: Html.H<M>, entries: ReadonlyArray<TerminalEntry>, running: boolean) =>
	Terminal(h, { label: "Terminal", entries, streaming: running })
