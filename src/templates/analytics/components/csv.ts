// Writing CSV that spreadsheets open as written: a value is quoted when it needs to be, and lines
// end with CRLF.

const quote = (value: string) => (/[",\n\r]/u.test(value) || /^\s|\s$/u.test(value) ? `"${value.replaceAll("\"", "\"\"")}"` : value)

/** CSV text from a header and rows; every value is written as text. */
export const toCsv = (header: ReadonlyArray<string>, rows: ReadonlyArray<ReadonlyArray<string | number | null>>) =>
	[header, ...rows].map((row) => row.map((v) => quote(v === null ? "" : String(v))).join(",")).join("\r\n") + "\r\n"
