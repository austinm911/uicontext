import { HtmlCommand } from "effect/ui/html"
import { Story } from "effect/ui/testing"
import { Effect, type Scope } from "effect"
import { describe, expect, it } from "vitest"
import { AgentCreate, AgentCreateEvents, type AgentCreateProps } from "../src/kit/AgentCreate.ts"
import { splitAddress } from "../src/kit/Browser.ts"
import { fileKind, formatFileSize } from "../src/kit/FileList.ts"
import { personaFor, personaShapes } from "../src/kit/Persona.ts"
import { RoutineEditor, RoutineEditorEvents, type RoutineEditorProps } from "../src/kit/RoutineEditor.ts"

// The kit pieces of agent products: the routine editor's draft, the new-agent pane, and the small
// helpers their views read.

const scoped = <A, E>(effect: Effect.Effect<A, E, Scope.Scope>) => Effect.runPromise(Effect.scoped(effect))

const routine: RoutineEditorProps = {
	id: "briefing", name: "Morning briefing", instruction: "Brief me in five lines.", schedules: ["Every day at 8:00 AM"], active: true, runs: [],
	now: "2026-11-30T15:00:00.000Z", timeZone: "America/New_York", can: ["edit", "toggle", "test", "delete"],
}

describe("RoutineEditor", () => {
	it("keeps edits as a draft, saves them trimmed without blank schedules, and discards", () =>
		scoped(Effect.gen(function* () {
			const s = yield* Story.make(RoutineEditor, routine)
			s.send({ _tag: "UpdatedName", value: "  Briefing " })
			s.send({ _tag: "ClickedAddSchedule" }).resolve(HtmlCommand.Focus, { found: true })
			expect(s.model.draft?.schedules).toEqual(["Every day at 8:00 AM", ""])
			s.send({ _tag: "ClickedSave" }).emitted(RoutineEditorEvents.RequestedSave({
				id: "briefing", name: "Briefing", instruction: "Brief me in five lines.", schedules: ["Every day at 8:00 AM"],
			}))
			s.send({ _tag: "UpdatedInstruction", value: "Something else" })
			s.send({ _tag: "ClickedDiscard" })
			expect(s.model.draft).toBeNull()
		})))

	it("won't save an empty name, an unchanged routine, or while a save is in flight", () =>
		scoped(Effect.gen(function* () {
			const s = yield* Story.make(RoutineEditor, routine)
			s.send({ _tag: "ClickedSave" })
			s.send({ _tag: "UpdatedName", value: "   " })
			s.send({ _tag: "PressedSaveShortcut" })
			s.send({ _tag: "UpdatedName", value: "Briefing" })
			s.props({ ...routine, outcome: { _tag: "Pending", request: "save" } })
			s.send({ _tag: "ClickedSave" })
		})))

	it("asks to turn it off, test it, and delete it after confirming", () =>
		scoped(Effect.gen(function* () {
			const s = yield* Story.make(RoutineEditor, routine)
			s.send({ _tag: "ToggledActive", active: false }).emitted(RoutineEditorEvents.RequestedActive({ id: "briefing", active: false }))
			s.send({ _tag: "ClickedTestRun" }).emitted(RoutineEditorEvents.RequestedTestRun({ id: "briefing" }))
			s.send({ _tag: "ClickedDelete" })
			expect(s.model.confirmingDelete).toBe(true)
			s.send({ _tag: "ConfirmedDelete" }).emitted(RoutineEditorEvents.RequestedDelete({ id: "briefing" }))
		})))
})

const create: AgentCreateProps = {
	suggestions: [{ id: "night", name: "Night Shift", job: "Works overnight and preps your morning digest.", persona: { shape: "hexagon", color: "orange" } }],
}

describe("AgentCreate", () => {
	it("submits the name and face; a suggestion fills both and adds its job", () =>
		scoped(Effect.gen(function* () {
			const s = yield* Story.make(AgentCreate, create)
			s.send({ _tag: "SubmittedForm" })
			s.send({ _tag: "UpdatedName", value: " Scout " })
			s.send({ _tag: "PickedColor", color: "teal" })
			s.send({ _tag: "SubmittedForm" }).emitted(AgentCreateEvents.RequestedSubmit({ name: "Scout", persona: { shape: "circle", color: "teal" } }))
			s.send({ _tag: "ClickedSuggestion", id: "night" })
			s.send({ _tag: "SubmittedForm" }).emitted(AgentCreateEvents.RequestedSubmit({
				name: "Night Shift", persona: { shape: "hexagon", color: "orange" }, job: "Works overnight and preps your morning digest.",
			}))
			s.props({ ...create, outcome: { _tag: "Pending", request: "create" } })
			s.send({ _tag: "SubmittedForm" })
		})))
})

describe("agent kit helpers", () => {
	it("sizes and kinds files the way people read them", () => {
		expect(formatFileSize(512, "en-US")).toBe("512 bytes")
		expect(formatFileSize(98_304, "en-US")).toBe("96 KB")
		expect(formatFileSize(1_240_000, "en-US")).toBe("1.2 MB")
		expect(fileKind("Q3 Board Deck — FINAL v12.PDF")).toBe("pdf")
		expect(fileKind("IMG_2025.HEIC")).toBe("image")
		expect(fileKind("notes")).toBe("file")
	})

	it("splits an address into its host and the rest", () => {
		expect(splitAddress("https://www.ledger.example/invoices/4410")).toEqual({ secure: true, host: "ledger.example", rest: "/invoices/4410" })
		expect(splitAddress("http://intranet.example/")).toEqual({ secure: false, host: "intranet.example", rest: "" })
	})

	it("gives every agent a stable face", () => {
		expect(personaFor("inbox")).toEqual(personaFor("inbox"))
		expect(personaShapes).toContain(personaFor("x").shape)
	})
})
