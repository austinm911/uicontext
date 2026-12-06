import type { SearchResult } from "../../../../src/Search.ts"
import { longEmail, longUrl, longTitle, germanLabel } from "./worst-case.ts"

export const worstResults: ReadonlyArray<SearchResult> = [
	{ id: "s1", title: longTitle, snippet: `…forward it to ${longEmail} before…`, path: `Northwind Industries Holdings › ${germanLabel}`, source: "Pages", meta: "Edited 3 years ago" },
	{ id: "s2", title: longUrl, source: "Messages" },
	{ id: "s3", title: "x" },
]
