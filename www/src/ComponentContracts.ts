export const contracts = {
	editor: {
		slug: "editor",
		file: "notes.ts",
		guidance: [
			"Keep the blocks in your app and pass them back immediately on each Changed event. The editor owns native input, selection, and composition.",
			"For saves that can finish out of order, set sync.revision on the first mount and echo each change token as sync.acknowledged. Apply a saved result only while its revision, session, and sequence still match. Advance the revision and clear the acknowledgement when restoring a saved version.",
		],
	},
	table: {
		slug: "table",
		file: "workflows.ts",
		guidance: [
			"Table owns the active cell, selection, and optimistic display. Handle RequestedEdit with an app command. Use the original request ID when replying through outcomes.",
			"On success, publish the saved row together with the accepted outcome. On refusal, publish the reason and keep the saved row unchanged. Native edits and allowed agent edits can share the same command and write rules.",
		],
	},
	"agent-tools": {
		slug: "agent-tools",
		file: "entry.ts",
		guidance: [
			"Give each mounted tool surface a stable ID. Supply an explicit action allow list. Use page_snapshot to find actions and page_query to inspect their input schemas before calling page_act.",
			"Mount one AgentConfirm dialog with its policy below the page layer. A named task with explicit target acknowledgement accepts the action input and the observed target separately. Pass an AbortSignal to cancel the pending browser tool.",
		],
	},
} as const

export type ContractSlug = keyof typeof contracts

export const contractOf = (slug: string) => Object.hasOwn(contracts, slug) ? contracts[slug as ContractSlug] : undefined
