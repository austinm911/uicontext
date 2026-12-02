import type { Html } from "@effect/ui/html"
import { FileCard, FileList } from "../../../../src/kit/FileList.ts"

// a file in a conversation, and a task's files with where each came from
export const Files = <M>(h: Html.H<M>) => [
	FileCard(h, { file: { id: "agenda", name: "Kickoff agenda.pdf", size: 1_240_000, detail: "12 pages", href: "/files/agenda.pdf" } }),
	FileList(h, {
		label: "Files",
		files: [{ id: "remit", name: "remittance-4410.pdf", size: 98_304, source: "From Priya Anand's email", href: "/files/remittance-4410.pdf" }],
		empty: "Files the assistant downloads or makes show up here.",
	}),
]
