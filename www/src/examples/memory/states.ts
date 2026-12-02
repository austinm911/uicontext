import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { MemoryViewer } from "../../../../src/kit/Memory.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

export const example = {
	title: "Loading, empty and locked",
	description: "A placeholder while it loads, an empty state that says what to do, and a switch an admin has locked, with the reason.",
	order: 2,
}

const styles = stylex.create({ list: { display: "grid", gap: space.xxl, inlineSize: "100%" } })

const noEvents = {
	RequestedCorrect: () => undefined,
	RequestedForget: () => undefined,
	RequestedApprove: () => undefined,
	RequestedReject: () => undefined,
	RequestedMemory: () => undefined,
	RequestedReset: () => undefined,
	RequestedImport: () => undefined,
}

export const MemoryStates = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.list)).children(
		MemoryViewer(h, {
			key: "loading",
			props: { id: "loading", agentId: "memory-loading", label: "What the agent remembers", entries: [], status: "loading", can: [], timeZone: "UTC" },
			onEmit: noEvents,
		}),
		MemoryViewer(h, {
			key: "empty",
			props: {
				id: "empty",
				agentId: "memory-empty",
				label: "What the agent remembers in #design",
				entries: [],
				memory: { state: "on" },
				can: ["correct", "forget", "import"],
				empty: { title: "Nothing remembered yet", hint: "Ask it to remember something in a thread, or import notes." },
				timeZone: "UTC",
			},
			onEmit: noEvents,
		}),
		MemoryViewer(h, {
			key: "locked",
			props: {
				id: "locked",
				agentId: "memory-locked",
				label: "What the agent remembers in #legal",
				entries: [
					{ id: "l1", text: "Contracts over 100k need sign-off from two partners.", state: "remembered", readOnly: "Set by your admin", savedAt: "2026-09-01T09:00:00Z" },
				],
				memory: { state: "locked", note: "Your admin turned memory off for #legal." },
				can: ["correct", "forget"],
				timeZone: "UTC",
			},
			onEmit: noEvents,
		}),
	)
