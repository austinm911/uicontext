// Reading and writing CSV, as spreadsheets export it: commas or semicolons, quoted fields with
// doubled quotes inside, line breaks inside quotes, and a byte-order mark at the start.

/** Rows of cells from CSV text. Blank lines are skipped. */
export const parseCsv = (text: string): ReadonlyArray<ReadonlyArray<string>> => {
	const source = text.replace(/^﻿/u, "")
	const firstLine = source.slice(0, source.indexOf("\n") === -1 ? undefined : source.indexOf("\n"))
	const delimiter = (firstLine.match(/;/gu)?.length ?? 0) > (firstLine.match(/,/gu)?.length ?? 0) ? ";" : ","
	const rows: Array<Array<string>> = []
	let row: Array<string> = []
	let cell = ""
	let quoted = false
	for (let i = 0; i < source.length; i++) {
		const c = source[i]!
		if (quoted) {
			if (c === "\"" && source[i + 1] === "\"") {
				cell += "\""
				i++
			} else if (c === "\"") quoted = false
			else cell += c
			continue
		}
		if (c === "\"" && cell === "") quoted = true
		else if (c === delimiter) {
			row.push(cell)
			cell = ""
		} else if (c === "\n" || c === "\r") {
			if (c === "\r" && source[i + 1] === "\n") i++
			row.push(cell)
			if (row.some((v) => v.trim() !== "")) rows.push(row)
			row = []
			cell = ""
		} else cell += c
	}
	row.push(cell)
	if (row.some((v) => v.trim() !== "")) rows.push(row)
	return rows
}

const quote = (value: string) => (/[",\n\r]/u.test(value) || /^\s|\s$/u.test(value) ? `"${value.replaceAll("\"", "\"\"")}"` : value)

/** CSV text from a header and rows; every value is written as text. */
export const toCsv = (header: ReadonlyArray<string>, rows: ReadonlyArray<ReadonlyArray<string | number | null>>) =>
	[header, ...rows].map((row) => row.map((v) => quote(v === null ? "" : String(v))).join(",")).join("\r\n") + "\r\n"
