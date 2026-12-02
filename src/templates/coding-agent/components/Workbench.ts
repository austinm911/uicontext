import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import type { Outcome } from "../../../domain/Outcome.ts"
import { ComputerView } from "../../../kit/Computer.ts"
import { Diff } from "../../../kit/Diff.ts"
import { FileEditor, type FileNode, FileTree, PaneSwitcher, Terminal } from "../../../kit/Shell.ts"
import { Empty } from "../../../kit/States.ts"
import { StatusBadge } from "../../../kit/Status.ts"
import { sx } from "../../../Sx.ts"
import { color, font, motion, radius, shadow, space } from "../../../tokens.stylex.ts"
import { failing, type Session } from "../domain/Session.ts"

// The session's workbench: the editor with its file tree and tabs, the changes as diffs, the
// terminal, the test results, and the browser on the agent's dev server. View functions only: the
// session page owns which pane shows, which files are open and what's being saved.

export const WorkbenchPane = Schema.Literals(["editor", "changes", "terminal", "tests", "browser"])
export type WorkbenchPane = typeof WorkbenchPane.Type

const styles = stylex.create({
	root: { containerType: "inline-size", display: "flex", flexDirection: "column", flexGrow: 1, minHeight: 0, minWidth: 0 },
	toolbar: { display: "flex", alignItems: "center", gap: space.md, flexShrink: 0, minHeight: 48, paddingInline: space.lg, overflowX: "auto",
		borderBottomWidth: 1, borderBottomStyle: "solid", borderBottomColor: color.line, backgroundColor: color.panel },
	body: { display: "flex", flexDirection: "column", flexGrow: 1, minHeight: 0, overflow: "auto", padding: space.lg, gap: space.md },
	flush: { padding: 0 },
	editor: { display: "grid", gridTemplateColumns: { default: "13rem minmax(0, 1fr)", "@container (max-width: 560px)": "minmax(0, 1fr)" },
		flexGrow: 1, minHeight: 0 },
	tree: { minHeight: 0, overflowY: "auto", padding: space.sm, backgroundColor: color.panel,
		borderInlineEndWidth: 1, borderInlineEndStyle: "solid", borderInlineEndColor: color.line,
		display: { default: "block", "@container (max-width: 560px)": "none" } },
	editorMain: { display: "flex", flexDirection: "column", minWidth: 0, minHeight: 0 },
	tabs: { display: "flex", alignItems: "stretch", flexShrink: 0, overflowX: "auto", minHeight: 36, backgroundColor: color.raised,
		borderBottomWidth: 1, borderBottomStyle: "solid", borderBottomColor: color.line },
	tab: { display: "inline-flex", alignItems: "center", gap: space.xs, flexShrink: 0, paddingInlineStart: space.md, paddingInlineEnd: space.xs,
		fontFamily: font.mono, fontSize: font.xs, color: color.muted, backgroundColor: "transparent",
		borderInlineEndWidth: 1, borderInlineEndStyle: "solid", borderInlineEndColor: color.line,
		borderBlockStartWidth: 2, borderBlockStartStyle: "solid", borderBlockStartColor: "transparent" },
	tabOn: { color: color.fg, backgroundColor: color.panel, borderBlockStartColor: color.accent },
	tabButton: { display: "inline-flex", alignItems: "center", gap: space.xs, height: "100%", padding: 0, borderWidth: 0, backgroundColor: "transparent",
		color: "inherit", font: "inherit", cursor: "pointer", outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` }, outlineOffset: -2 },
	close: { display: "grid", placeItems: "center", width: 20, height: 20, padding: 0, borderWidth: 0, borderRadius: radius.sm, backgroundColor: { default: "transparent", ":hover": color.hover },
		color: color.faint, cursor: "pointer", fontSize: font.sm, outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` } },
	dot: { width: 6, height: 6, borderRadius: radius.full, backgroundColor: color.caution, flexShrink: 0 },
	file: { flexGrow: 1, minHeight: 0, overflow: "auto", padding: space.md },
	changes: { display: "flex", flexWrap: "wrap", gap: space.xs },
	chip: { display: "inline-flex", alignItems: "center", gap: space.xs, minHeight: 28, paddingInline: space.md, borderWidth: 1, borderStyle: "solid", borderColor: color.line,
		borderRadius: radius.full, backgroundColor: { default: color.panel, ":hover": color.hover }, color: color.muted, fontFamily: font.mono, fontSize: font.xs, cursor: "pointer",
		transitionProperty: "background-color, color", transitionDuration: motion.fast, outline: { default: "none", ":focus-visible": `2px solid ${color.focusRing}` } },
	chipOn: { color: color.fg, borderColor: color.lineStrong, backgroundColor: color.selected },
	tests: { display: "grid", gap: space.sm, margin: 0, padding: 0, listStyle: "none" },
	test: { display: "grid", gap: space.xs, padding: space.lg, backgroundColor: color.panel, borderRadius: radius.md, borderWidth: 1, borderStyle: "solid", borderColor: color.line, boxShadow: shadow.sm },
	testHead: { display: "flex", alignItems: "center", gap: space.sm, minWidth: 0 },
	testName: { fontSize: font.sm, fontWeight: 600, margin: 0 },
	hint: { margin: 0, color: color.muted, fontSize: font.sm, lineHeight: 1.5 },
})

/** The session's files as a tree, folders first, with what the agent changed marked. */
export const fileTree = (session: Session): ReadonlyArray<FileNode> => {
	interface Dir { readonly dirs: Map<string, Dir>; readonly files: Array<FileNode> }
	const root: Dir = { dirs: new Map(), files: [] }
	for (const file of session.files) {
		const parts = file.path.split("/")
		let dir = root
		for (const part of parts.slice(0, -1)) {
			const next = dir.dirs.get(part) ?? { dirs: new Map(), files: [] }
			dir.dirs.set(part, next)
			dir = next
		}
		const status = session.changed.includes(file.path) ? (file.before === null ? "added" as const : "modified" as const) : undefined
		dir.files.push({ path: file.path, name: parts.at(-1) ?? file.path, kind: "file", ...(status === undefined ? {} : { status }) })
	}
	const nodes = (dir: Dir, prefix: string): ReadonlyArray<FileNode> => [
		...[...dir.dirs.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([name, child]): FileNode => ({
			path: `${prefix}${name}`, name, kind: "dir", children: nodes(child, `${prefix}${name}/`),
		})),
		...dir.files.sort((a, b) => a.name.localeCompare(b.name)),
	]
	return nodes(root, "")
}

const languageOf = (path: string) => (path.endsWith(".md") ? "markdown" : path.endsWith(".json") ? "json" : "typescript")
const nameOf = (path: string) => path.split("/").at(-1) ?? path

export interface WorkbenchOptions<M> {
	readonly session: Session
	readonly pane: WorkbenchPane
	readonly tabs: ReadonlyArray<string>
	readonly active: string | null
	readonly diffFile: string | null
	readonly saves: Readonly<Record<string, Outcome>>
	readonly timeZone: string
	readonly selectedPane: (pane: WorkbenchPane) => M
	readonly openedFile: (path: string) => M
	readonly selectedTab: (path: string) => M
	readonly closedTab: (path: string) => M
	readonly selectedChange: (path: string) => M
	readonly requestedSave: (save: { readonly path: string; readonly value: string }) => M
}

export const Workbench = <M>(h: Html.H<M>, o: WorkbenchOptions<M>) => {
	const { session } = o
	const failed = failing(session)
	const changed = session.files.filter((f) => session.changed.includes(f.path))
	const shownDiff = changed.find((f) => f.path === o.diffFile) ?? changed[0]
	const activeFile = session.files.find((f) => f.path === o.active)
	const readOnly = session.state === "approved" ? "This revision is approved." : undefined
	const pane = () => {
		switch (o.pane) {
			case "editor": return h.div.attrs(sx(styles.editor)).children(
				h.div.attrs(sx(styles.tree)).children(FileTree(h, {
					key: session.id,
					props: { id: `${session.id}:files`, label: "Files", nodes: fileTree(session), selected: o.active, agentId: `coding-agent-files:${session.id}`,
						defaultOpen: [...new Set(session.files.flatMap((f) => f.path.split("/").slice(0, -1).map((_, i, parts) => parts.slice(0, i + 1).join("/"))))] },
					onEmit: { RequestedOpenFile: ({ path }) => o.openedFile(path) },
				})),
				h.div.attrs(sx(styles.editorMain)).children(
					h.div.attrs({ role: "tablist", "aria-label": "Open files", ...sx(styles.tabs) }).children(o.tabs.map((path) => {
						const on = path === o.active
						return h.div.key(path).attrs(sx(styles.tab, on && styles.tabOn)).children(
							h.button.attrs({ type: "button", role: "tab", "aria-selected": String(on), title: path, ...sx(styles.tabButton) })
								.on("click", o.selectedTab(path)).children(
									session.changed.includes(path) && h.span.attrs({ "aria-label": "changed", ...sx(styles.dot) }),
									nameOf(path),
								),
							h.button.attrs({ type: "button", "aria-label": `Close ${nameOf(path)}`, ...sx(styles.close) }).on("click", o.closedTab(path)).children("×"),
						)
					})),
					activeFile === undefined
						? Empty(h, { title: "No file open", hint: "Open a file from the tree, or pick a changed file." })
						: h.div.attrs({ role: "tabpanel", ...sx(styles.file) }).children(FileEditor(h, {
							key: `${session.id}:${activeFile.path}`,
							props: {
								id: `${session.id}:${activeFile.path}`, path: activeFile.path, value: activeFile.after, language: languageOf(activeFile.path),
								can: readOnly === undefined ? ["save"] : [], outcome: o.saves[activeFile.path] ?? null,
								agentId: `coding-agent-editor:${session.id}:${activeFile.path}`,
								...(readOnly === undefined ? {} : { readOnly }),
							},
							onEmit: { RequestedSave: ({ path, value }) => o.requestedSave({ path, value }) },
						})),
				),
			)
			case "changes": return shownDiff === undefined
				? Empty(h, { title: "No changes yet", hint: "The agent’s edits show here as it makes them." })
				: [
					h.div.attrs({ role: "group", "aria-label": "Changed files", ...sx(styles.changes) }).children(changed.map((file) =>
						h.button.key(file.path).attrs({ type: "button", "aria-pressed": String(file.path === shownDiff.path), ...sx(styles.chip, file.path === shownDiff.path && styles.chipOn) })
							.on("click", o.selectedChange(file.path)).children(file.path))),
					Diff(h, { key: `${session.id}:${shownDiff.path}:${session.revision}`, props: {
						id: `${session.id}:${shownDiff.path}`, agentId: `coding-agent-diff:${session.id}:${shownDiff.path}:${session.revision}`,
						kind: "code", before: shownDiff.before ?? "", after: shownDiff.after, title: shownDiff.path, context: 3,
					} }),
				]
			case "terminal": return Terminal(h, { label: "Session terminal", entries: session.terminal, streaming: session.state === "working" || session.state === "fixing",
				empty: { title: "Nothing has run yet", hint: "Commands the agent runs show here with their output." } })
			case "tests": return session.tests.length === 0
				? Empty(h, { title: "No test results yet", hint: "The agent runs the tests once its change is in." })
				: h.ul.attrs({ "aria-label": "Test results", ...sx(styles.tests) }).children(session.tests.map((test) =>
					h.li.key(test.title).attrs(sx(styles.test)).children(
						h.div.attrs(sx(styles.testHead)).children(
							StatusBadge(h, { tone: test.passed ? "success" : "danger", label: test.passed ? "Passed" : "Failed" }),
							h.h4.attrs(sx(styles.testName)).children(test.title)),
						h.p.attrs(sx(styles.hint)).children(test.detail))))
			case "browser": return session.preview === null
				? Empty(h, { title: "No preview yet", hint: "When the agent starts the dev server, its page shows here." })
				: ComputerView(h, { key: session.id, props: {
					id: `${session.id}:browser`, agentId: `coding-agent-browser:${session.id}`, label: "Dev server preview",
					source: { _tag: "Image", src: session.preview.image }, state: "live", url: session.preview.url,
					activity: `Rune’s dev server on ${session.branch}`, control: "none", can: [], timeZone: o.timeZone, aspect: "16/10",
				} })
		}
	}
	return h.div.attrs(sx(styles.root)).children(
		h.div.attrs(sx(styles.toolbar)).children(PaneSwitcher(h, {
			label: "Workbench panes",
			selected: o.pane,
			onSelect: (id) => o.selectedPane(id as WorkbenchPane),
			panes: [
				{ id: "editor", label: "Editor" },
				{ id: "changes", label: "Changes", ...(changed.length > 0 ? { badge: String(changed.length) } : {}) },
				{ id: "terminal", label: "Terminal" },
				{ id: "tests", label: "Tests", ...(failed > 0 ? { badge: String(failed) } : {}) },
				{ id: "browser", label: "Browser" },
			],
		})),
		h.div.attrs(sx(styles.body, o.pane === "editor" && styles.flush)).children(pane()),
	)
}
