import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { FileTree, Terminal, type FileNode, type TerminalEntry } from "../../../../src/Shell.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { longUrl } from "../_shared/worst-case.ts"

const styles = stylex.create({
	column: { display: "grid", gap: space.lg, inlineSize: "100%" },
	terminal: { blockSize: 360 },
	tree: { inlineSize: "min(100%, 18rem)" },
})

const ESC = "\u001b"
const red = (s: string) => `${ESC}[31m${s}${ESC}[0m`
const dim = (s: string) => `${ESC}[2m${s}${ESC}[0m`

const cwd = "~/work/northwind-industries-holdings/customer-escalations-service/packages/invoice-renderer"

// a banner with no command, a line with nowhere to break, other scripts, 10,000 lines that fold, an
// error on standard error, a command killed with 137, and one still running with no output yet
const entries: ReadonlyArray<TerminalEntry> = [
	{ id: "banner", output: [{ text: dim("Connected to sandbox 9f8e7d6c5b4a · 王秀英 · نور الهدى · 🦊") }] },
	{ id: "curl", command: `curl -sS "${longUrl}&token=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9eyJzdWIiOiIxMjM0NTY3ODkwIn0"`, cwd, output: [{ text: "x".repeat(400) }], exitCode: 0 },
	{
		id: "log",
		command: "cat logs/render-2026-12-01.log",
		cwd,
		output: [{ text: Array.from({ length: 10_000 }, (_, i) => `${String(i + 1).padStart(5, "0")} rendered invoice NWI-${4410 + i}`).join("\n") }],
		exitCode: 0,
	},
	{ id: "build", command: "bun run build", cwd, output: [{ text: `${red("error")}: Cannot find module '@northwind/invoice-renderer-legacy-compatibility-shims'`, error: true }], exitCode: 137 },
	{ id: "running", command: "bun test --watch", cwd, output: [], exitCode: null },
]

const nodes: ReadonlyArray<FileNode> = [
	{ path: "src", name: "src", kind: "dir", children: [
		{ path: "src/a", name: "a", kind: "dir", children: [
			{ path: "src/a/b", name: "b", kind: "dir", children: [
				{ path: "src/a/b/InvoiceRendererLegacyCompatibilityShimsForPdfExport.test.ts", name: "InvoiceRendererLegacyCompatibilityShimsForPdfExport.test.ts", kind: "file", status: "modified" },
			] },
		] },
		{ path: "src/請求書.ts", name: "請求書.ts", kind: "file", status: "added" },
		{ path: "src/الفواتير.ts", name: "الفواتير.ts", kind: "file", status: "deleted" },
		{ path: "src/x", name: "x", kind: "file" },
	] },
	{ path: "empty", name: "empty", kind: "dir", children: [] },
	...Array.from({ length: 40 }, (_, i): FileNode => ({ path: `fixture-${i + 1}.json`, name: `fixture-${i + 1}.json`, kind: "file" })),
]

export const TerminalWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.column)).children(
		h.div.attrs(sx(styles.terminal)).children(Terminal(h, { label: "Terminal", entries, streaming: true })),
		h.div.attrs(sx(styles.tree)).children(
			FileTree(h, {
				key: "tree",
				props: { id: "worst", label: "Files", nodes, selected: "src/a/b/InvoiceRendererLegacyCompatibilityShimsForPdfExport.test.ts", defaultOpen: ["src", "src/a", "src/a/b"] },
			}),
		),
	)

export const example = { title: "Worst case" }
