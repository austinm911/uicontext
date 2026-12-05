import { describe, expect, it } from "vitest"
import { Html } from "effect/ui/html"
import { Schema } from "effect"
import { checkValue, detectDelimiter, guessMapping, importRows, parseCsv, skipSummary, type ImportField } from "../src/CsvImport.ts"
import { JsonViewer, jsonEntries, openToDepth, searchJson } from "../src/JsonViewer.ts"
import { filterLog, levelCounts, LogViewer, logTime, type LogLine } from "../src/LogViewer.ts"
import { ssr, textOf } from "./kit-harness.ts"

const page = (view: (h: Html.H<never>) => unknown) =>
	Html.component({ name: "Page", model: Schema.Struct({}), message: Schema.Never }).make({ init: () => ({}), update: ($) => $.model, view: (h) => view(h as never) as never })

describe("json viewer", () => {
	const value = { user: { id: 7, name: "Ada", admin: true }, tags: ["a", "b"], note: null }

	it("flattens a value into rows that name their parents", () => {
		const entries = jsonEntries(value)
		expect(entries.map((e) => e.id)).toEqual(["$", "$.user", "$.user.id", "$.user.name", "$.user.admin", "$.tags", "$.tags[0]", "$.tags[1]", "$.note"])
		const name = entries.find((e) => e.id === "$.user.name")!
		expect(name).toMatchObject({ parent: "$.user", kind: "string", text: "\"Ada\"" })
		expect(entries.find((e) => e.id === "$.user")!.preview).toBe("{ id, name, admin }")
		expect(entries.find((e) => e.id === "$.tags")!).toMatchObject({ size: 2, preview: "[\"a\", \"b\"]" })
	})

	it("folds a long array into ranges of a hundred", () => {
		const entries = jsonEntries({ rows: Array.from({ length: 250 }, (_, i) => i) })
		const ranges = entries.filter((e) => e.kind === "range")
		expect(ranges.map((r) => r.id)).toEqual(["$.rows[0…99]", "$.rows[100…199]", "$.rows[200…249]"])
		expect(entries.find((e) => e.id === "$.rows[120]")!.parent).toBe("$.rows[100…199]")
	})

	it("opens to a depth, counting a range as part of its array", () => {
		const entries = jsonEntries(value)
		expect(openToDepth(entries, 0)).toEqual([])
		expect(openToDepth(entries, 1)).toEqual(["$"])
		expect(openToDepth(entries, 2)).toEqual(["$", "$.user", "$.tags"])
		const long = jsonEntries({ rows: Array.from({ length: 150 }, () => ({ a: 1 })) })
		expect(openToDepth(long, 2)).toEqual(["$", "$.rows", "$.rows[0…99]", "$.rows[100…149]"])
	})

	it("finds keys and values, and opens what's above them", () => {
		const entries = jsonEntries(value)
		const { matches, reveal } = searchJson(entries, "ADA")
		expect([...matches]).toEqual(["$.user.name"])
		expect(reveal).toEqual(["$.user", "$"])
		expect([...searchJson(entries, "admin").matches]).toEqual(["$.user.admin"])
		expect(searchJson(entries, "  ").matches.size).toBe(0)
	})

	it("draws a tree with levels, sizes and a roving tab stop", async () => {
		const html = await ssr(page((h) => JsonViewer(h, { props: { label: "Payload", value, depth: 1 } })), {})
		expect(html).toContain("role=\"tree\"")
		expect(html).toContain("aria-label=\"Payload\"")
		// the top object draws as the tree itself: its three keys are the first level
		expect(html.match(/role="treeitem"/g)?.length).toBe(3)
		expect(html.match(/tabindex="0"/g)?.length).toBe(1)
		expect(textOf(html)).toContain("3 keys")
	})
})

describe("log viewer", () => {
	const lines: ReadonlyArray<LogLine> = [
		{ id: "1", time: "2026-12-05T09:14:03.218Z", level: "info", source: "api", message: "GET /v1/me 200" },
		{ id: "2", time: "2026-12-05T09:14:04.000Z", level: "debug", source: "cache", message: "miss me:7" },
		{ id: "3", time: "2026-12-05T09:14:05.500Z", level: "error", source: "api", message: "POST /v1/send 500: timeout" },
		{ id: "4", time: "2026-12-05T09:14:06.000Z", level: "warn", message: "slow query 900ms" },
	]

	it("filters by level and by words in the message or source", () => {
		expect(filterLog(lines, ["error", "warn"], "").map((l) => l.id)).toEqual(["3", "4"])
		expect(filterLog(lines, ["info", "debug", "warn", "error"], "API").map((l) => l.id)).toEqual(["1", "3"])
		expect(filterLog(lines, ["info"], "timeout")).toEqual([])
		expect(levelCounts(lines)).toEqual({ error: 1, warn: 1, info: 1, debug: 1 })
	})

	it("writes times to the millisecond in the zone given", () => {
		expect(logTime("2026-12-05T09:14:03.218Z", "UTC")).toBe("09:14:03.218")
		expect(logTime("2026-12-05T09:14:03.218Z", "Asia/Tokyo")).toBe("18:14:03.218")
		expect(logTime("not a time", "UTC")).toBe("not a time")
	})

	it("draws every line with its level and the counts on the buttons", async () => {
		const html = await ssr(page((h) => LogViewer(h, { props: { label: "Deploy log", lines, timeZone: "UTC", live: true } })), {})
		const text = textOf(html)
		expect(html).toContain("<ol")
		expect(html.match(/<li/g)?.length).toBe(4)
		expect(text).toContain("09:14:05.500")
		expect(text).toContain("ERR")
		expect(text).toContain("4 lines")
		expect(text).toContain("Live")
		expect(html.match(/aria-pressed="true"/g)?.length).toBe(4)
	})

	it("says when only the newest lines are drawn", async () => {
		const html = await ssr(page((h) => LogViewer(h, { props: { label: "Log", lines, timeZone: "UTC", limit: 2 } })), {})
		expect(textOf(html)).toContain("2 older lines not shown")
		expect(html.match(/<li/g)?.length).toBe(2)
	})
})

describe("csv import", () => {
	const fields: ReadonlyArray<ImportField> = [
		{ key: "email", label: "Email", kind: "email", required: true, aliases: ["E-mail address"] },
		{ key: "name", label: "Name", aliases: ["Full name"] },
		{ key: "amount", label: "Amount", kind: "number" },
	]

	it("parses quotes, doubled quotes, line breaks inside quotes, CRLF and a BOM", () => {
		const csv = parseCsv("﻿Name,Note\r\n\"Okafor, Ada\",\"said \"\"hi\"\"\"\r\nWei,\"two\nlines\"\r\n\r\n")
		expect(csv.headers).toEqual(["Name", "Note"])
		expect(csv.rows).toEqual([["Okafor, Ada", "said \"hi\""], ["Wei", "two\nlines"]])
	})

	it("finds the separator outside quotes, and names blank headers", () => {
		expect(detectDelimiter("a;b;\"c,d\"\n1;2;3")).toBe(";")
		expect(detectDelimiter("a\tb\n1\t2")).toBe("\t")
		expect(detectDelimiter("single")).toBe(",")
		expect(parseCsv("a,,c\n1,2,3").headers).toEqual(["a", "Column 2", "c"])
	})

	it("matches columns by name, alias, then containment, never twice", () => {
		expect(guessMapping(fields, ["Full name", "E-mail address", "Total amount (USD)"])).toEqual({ email: 1, name: 0, amount: 2 })
		expect(guessMapping(fields, ["Owner"])).toEqual({ email: -1, name: -1, amount: -1 })
		expect(guessMapping([{ key: "name", label: "Name" }, { key: "nick", label: "Nickname" }], ["Name"])).toEqual({ name: 0, nick: -1 })
	})

	it("keeps the rows that fit, and says why the rest are skipped", () => {
		const csv = parseCsv("mail,who,amt\nada@x.example,Ada,12.50\n,Wei,3\nbad@,Jo,1\nmo@x.example,Mo,lots")
		const result = importRows(csv, fields, { email: 0, name: 1, amount: 2 })
		expect(result.rows).toEqual([{ email: "ada@x.example", name: "Ada", amount: "12.50" }])
		expect(result.skipped).toEqual([
			{ line: 3, reason: "no Email" },
			{ line: 4, reason: "Email isn't an email" },
			{ line: 5, reason: "Amount isn't a number" },
		])
		expect(skipSummary(result.skipped)).toBe("1 with no Email, 1 where Email isn't an email, 1 where Amount isn't a number")
	})

	it("checks values by kind", () => {
		expect(checkValue({ key: "d", label: "Date", kind: "date" }, "2026-11-02")).toBeNull()
		expect(checkValue({ key: "d", label: "Date", kind: "date" }, "pending")).toBe("Date isn't a date")
		expect(checkValue({ key: "n", label: "Amount", kind: "number" }, "1,204.50")).toBeNull()
		expect(checkValue({ key: "t", label: "Note" }, "")).toBeNull()
	})
})
