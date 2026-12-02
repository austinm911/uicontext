import { MessageLog } from "@effect/ui"
import { Locator, TestHost } from "@effect/ui/testing"
import { Effect, Redacted } from "effect"
import { afterEach, expect, it, vi } from "vitest"
import { Members, MembersMessage } from "../src/kit/Members.ts"
import { RoutineCard } from "../src/kit/Routine.ts"
import { Share, ShareMessage } from "../src/kit/Share.ts"
import { run } from "./kit-harness.ts"

const clipboard = () => {
	const writeText = vi.fn<(text: string) => Promise<void>>().mockResolvedValue(undefined)
	vi.stubGlobal("navigator", { clipboard: { writeText } })
	return writeText
}

afterEach(() => vi.unstubAllGlobals())

const encodedLog = (root: { readonly log: () => ReadonlyArray<MessageLog.Entry> }) => {
	const encoder = MessageLog.makeEncoder()
	return root.log().map(encoder.encode)
}

it("keeps the member invitation out of props and clipboard command logs", () =>
	run(Effect.gen(function* () {
		const writeText = clipboard()
		const link = "https://example.test/join/fixture-member-invite"
		const root = yield* TestHost.mount(Members, {
			people: [],
			roles: [{ value: "member", label: "Member" }],
			invite: { roles: ["member"] },
			invitation: Redacted.make(link),
		})
		yield* TestHost.settle
		expect(root.text()).toContain(link)
		root.send(MembersMessage.ClickedCopy())
		yield* TestHost.settle
		expect(writeText).toHaveBeenCalledExactlyOnceWith(link)
		const frames = encodedLog(root)
		expect(frames.some((entry) => entry._tag === "Mounted")).toBe(true)
		expect(frames.some((entry) => entry._tag === "CommandStarted")).toBe(true)
		expect(JSON.stringify(frames).includes(link)).toBe(false)
	})))

it("keeps an invitation out of share logs while copying the invitation and ordinary link intact", () =>
	run(Effect.gen(function* () {
		const writeText = clipboard()
		const invite = "https://example.test/join/fixture-share-invite"
		const link = "https://example.test/projects/ordinary-link"
		const root = yield* TestHost.mount(Share, {
			objectName: "Plan",
			roles: [],
			entries: [],
			can: ["manage"],
			link,
			invite: { url: Redacted.make(invite) },
		})
		yield* TestHost.settle
		expect(root.get(Locator.attr("aria-label", "Invite link")).attrs?.value).toBe(invite)
		root.send(ShareMessage.ClickedCopyInvite())
		yield* TestHost.settle
		root.send(ShareMessage.ClickedCopyLink())
		yield* TestHost.settle
		expect(writeText.mock.calls).toEqual([[invite], [link]])
		const frames = encodedLog(root)
		expect(frames.filter((entry) => entry._tag === "CommandStarted").map((entry) => entry.name)).toEqual([
			// each copy, then the wait before "Link copied" goes away
			"Share.copyLink",
			"Share.waitAfterCopy",
			"Share.copyLink",
			"Share.waitAfterCopy",
		])
		const encoded = JSON.stringify(frames)
		expect(encoded.includes(invite)).toBe(false)
		expect(encoded).toContain(link)
	})))

it("shows an available routine key without publishing it to its message log", () =>
	run(Effect.gen(function* () {
		const secret = "fixture-routine-key"
		const webhook = { url: "https://example.test/hooks/routine" }
		const props = {
			id: "routine",
			title: "Routine",
			trigger: { kind: "webhook", text: "On delivery" },
			state: "active",
			timeZone: "UTC",
			can: [],
		} as const
		const root = yield* TestHost.mount(RoutineCard, { ...props, webhook: { ...webhook, secret: Redacted.make(secret) } })
		yield* TestHost.settle
		const values = () => root.all(Locator.tag("input")).map((input) => input.attrs?.value ?? input.props?.value)
		expect(values()).toEqual([webhook.url, secret])
		root.setProps({ ...props, webhook })
		yield* TestHost.settle
		expect(values()).toEqual([webhook.url])
		const frames = encodedLog(root)
		expect(frames.some((entry) => entry._tag === "Mounted")).toBe(true)
		expect(frames.some((entry) => entry._tag === "PropsChanged")).toBe(true)
		expect(JSON.stringify(frames).includes(secret)).toBe(false)
	})))
