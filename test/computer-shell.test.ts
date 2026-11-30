import { UiSchema } from "@effect/ui"
import { Html, HtmlServer } from "@effect/ui/html"
import { Story, TestHost } from "@effect/ui/testing"
import { Effect, Schema, type Scope } from "effect"
import { describe, expect, it } from "vitest"
import { ComputerView, ComputerViewEvents, type ComputerViewProps } from "../src/kit/Computer.ts"
import {
	FileEditor,
	FileEditorEvents,
	type FileEditorProps,
	type FileNode,
	FileTree,
	FileTreeEvents,
	Terminal,
} from "../src/kit/Shell.ts"
import { agentPage, run, serverHtml } from "./kitHarness.ts"

const scoped = <A, E>(effect: Effect.Effect<A, E, Scope.Scope>) => Effect.runPromise(Effect.scoped(effect))

const computer: ComputerViewProps = {
	id: "c1",
	label: "Research bot's browser",
	source: { _tag: "Image", src: "/frames/c1.mjpeg" },
	state: "live",
	url: "https://bank.example.com/sign-in",
	control: "offered",
	controlNote: "Sign in to your bank.",
	recording: { state: "off" },
	actions: [
		{ id: "restart", label: "Restart browser" },
		{ id: "reset", label: "Reset", confirm: { title: "Reset?", description: "Files and logins are erased." } },
	],
	can: ["take", "return", "record"],
	timeZone: "Europe/London",
}

describe("ComputerView", () => {
	it("takes over at once when asked, and asks first when the agent is working", () =>
		scoped(
			Effect.gen(function* () {
				const offered = yield* Story.make(ComputerView, computer)
				offered.send({ _tag: "ClickedTakeControl" }).emitted(ComputerViewEvents.RequestedTakeControl({ id: "c1" }))
				const working = yield* Story.make(ComputerView, { ...computer, control: "agent" })
				working.send({ _tag: "ClickedTakeControl" })
				expect(working.model.confirmingTake).toBe(true)
				working.send({ _tag: "ConfirmedTakeControl" }).emitted(ComputerViewEvents.RequestedTakeControl({ id: "c1" }))
				const driving = yield* Story.make(ComputerView, { ...computer, control: "person" })
				driving.send({ _tag: "ClickedTakeControl" })
				driving.send({ _tag: "ClickedReturnControl" }).emitted(ComputerViewEvents.RequestedReturnControl({ id: "c1" }))
			}),
		))

	it("records, runs actions, and confirms a destructive one", () =>
		scoped(
			Effect.gen(function* () {
				const s = yield* Story.make(ComputerView, computer)
				s.send({ _tag: "ClickedStartRecording" }).emitted(ComputerViewEvents.RequestedStartRecording({ id: "c1" }))
				s.send({ _tag: "ClickedStopRecording" })
				s.send({ _tag: "ClickedAction", action: "restart" }).emitted(
					ComputerViewEvents.RequestedAction({ id: "c1", action: "restart" }),
				)
				s.send({ _tag: "ClickedAction", action: "reset" })
				expect(s.model.confirming).toBe("reset")
				s.send({ _tag: "ConfirmedAction" }).emitted(ComputerViewEvents.RequestedAction({ id: "c1", action: "reset" }))
				const asleep = yield* Story.make(ComputerView, { ...computer, state: "asleep", control: "agent" })
				asleep.send({ _tag: "ClickedTakeControl" }).send({ _tag: "ClickedStartRecording" })
				expect(asleep.model.confirmingTake).toBe(false)
			}),
		))

	it("renders the screen as native media with an alt, the address, and the ask as an alert", () =>
		Effect.runPromise(
			Effect.gen(function* () {
				const { html } = yield* HtmlServer.renderToHtml(ComputerView, computer)
				expect(html).toContain('src="/frames/c1.mjpeg"')
				expect(html).toContain(`alt="Research bot's browser, showing https://bank.example.com/sign-in"`)
				expect(html).toContain('role="alert"')
				expect(html).toContain("Sign in to your bank.")
				expect(html).toContain("Needs you")
				const booting = yield* HtmlServer.renderToHtml(ComputerView, { ...computer, state: "booting", control: "agent" })
				expect(booting.html).not.toContain("<img")
				expect(booting.html).toContain("Starting the computer")
				expect(booting.html).toContain('aria-busy="true"')
			}),
		))
})

const tree: ReadonlyArray<FileNode> = [
	{
		path: "src",
		name: "src",
		kind: "dir",
		children: [
			{ path: "src/a.ts", name: "a.ts", kind: "file", status: "modified" },
			{ path: "src/lib", name: "lib", kind: "dir", children: [{ path: "src/lib/b.ts", name: "b.ts", kind: "file" }] },
		],
	},
	{ path: "README.md", name: "README.md", kind: "file" },
]

describe("FileTree", () => {
	it("opens the top level at first, toggles folders, and asks to open a file", () =>
		scoped(
			Effect.gen(function* () {
				const s = yield* Story.make(FileTree, { id: "t", label: "Files", nodes: tree })
				expect(s.model.open).toEqual(["src"])
				s.send({ _tag: "ToggledFolder", path: "src/lib", open: true })
				expect(s.model.open).toEqual(["src", "src/lib"])
				s.send({ _tag: "ClickedFile", path: "src/lib/b.ts" }).emitted(FileTreeEvents.RequestedOpenFile({ path: "src/lib/b.ts" }))
				s.send({ _tag: "ClickedFile", path: "src" })
			}),
		))

	it("renders folders as <details> and names a file's change", () =>
		Effect.runPromise(
			Effect.gen(function* () {
				const { html } = yield* HtmlServer.renderToHtml(FileTree, {
					id: "t",
					label: "Files",
					nodes: tree,
					selected: "src/a.ts",
				})
				expect(html).toMatch(/<details[^>]*open/u)
				expect(html).toContain('aria-label="a.ts, modified"')
				expect(html).toContain('aria-current="true"')
			}),
		))
})

const file: FileEditorProps = { id: "f", path: "src/a.ts", value: "const a = 1\n", can: ["save"], language: "TypeScript" }

describe("FileEditor", () => {
	it("keeps a draft, tracks the caret, and saves it", () =>
		scoped(
			Effect.gen(function* () {
				const s = yield* Story.make(FileEditor, file)
				s.send({ _tag: "SubmittedSave" })
				s.send({ _tag: "UpdatedText", text: "const a = 2\nconst b = 3\n", caret: 15 })
				expect([s.model.line, s.model.column]).toEqual([2, 4])
				s.send({ _tag: "SubmittedSave" }).emitted(
					FileEditorEvents.RequestedSave({ id: "f", path: "src/a.ts", value: "const a = 2\nconst b = 3\n" }),
				)
				const ro = yield* Story.make(FileEditor, { ...file, readOnly: "The agent is working in this file." })
				ro.send({ _tag: "UpdatedText", text: "x" })
				expect(ro.model.draft).toBeNull()
			}),
		))

	it("shows a read-only file as numbered lines", () =>
		Effect.runPromise(
			Effect.gen(function* () {
				const { html } = yield* HtmlServer.renderToHtml(FileEditor, { ...file, value: "a\nb\nc", readOnly: "Locked" })
				expect(html).toContain("<pre")
				expect(html.match(/<span[^>]*>[abc]<\/span>/gu)?.length).toBe(3)
				expect(html).not.toContain("<textarea")
			}),
		))
})

describe("Terminal", () => {
	it("is a labelled log with commands, standard error and a failed exit", () =>
		serverHtml((h) =>
			Terminal(h, {
				label: "Shell",
				entries: [
					{ id: "1", cwd: "~/app", command: "bun test", output: [{ text: "ok\n" }, { text: "boom", error: true }], exitCode: 1 },
				],
			}),
		).then((html) => {
			expect(html).toContain('role="log"')
			expect(html).toContain('aria-label="Shell"')
			expect(html).toContain("bun test")
			expect(html).toContain("Exited with 1")
		}))
})

// A page owning a file, for the editor's agent contract.
const PageMessage = UiSchema.TaggedEnum({ Saved: { value: Schema.String } })
const Page = Html.component({ name: "Page", model: Schema.String, message: PageMessage }).make({
	init: () => file.value,
	update: { Saved: (_$, { value }) => value },
	view: (h, value) =>
		h.div.children(
			FileEditor(h, {
				props: { ...file, value },
				onEmit: { RequestedSave: ({ value: next }) => PageMessage.Saved({ value: next }) },
			}),
			h.output.children(value),
		),
})

describe("FileEditor's agent contract", () => {
	it("replaces the text and saves through the same messages a person sends", () =>
		run(
			Effect.gen(function* () {
				const page = yield* agentPage(Page, {}, ["FileEditor.*"])
				const done = yield* page.act(
					{ id: "file:f", action: "UpdatedText", input: { text: "const a = 42\n" } },
					{ id: "file:f", action: "SubmittedSave" },
				)
				expect(done.results.map((r: { error?: string }) => r.error)).toEqual([undefined, undefined])
				yield* TestHost.settle
				expect(page.root.text()).toContain("const a = 42")
				const snap = yield* page.snapshot()
				expect(snap.components[0].state).toMatchObject({ unsaved: false, lines: 2 })
			}),
		))
})
