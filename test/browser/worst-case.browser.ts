import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import { Schema } from "effect"
import { expect, it } from "vitest"
import { page } from "vitest/browser"
import { Badge } from "../../src/Badge.ts"
import { Avatar } from "../../src/Glyph.ts"
import { Breadcrumbs } from "../../src/Breadcrumbs.ts"
import { Nav } from "../../src/Nav.ts"
import { Tabs } from "../../src/Tabs.ts"
import { IssueActivity } from "../../www/src/examples/activity-feed/usage.ts"
import { TaskBoard } from "../../www/src/examples/board/usage.ts"
import { IssueComments } from "../../www/src/examples/comments/usage.ts"
import { MyInbox } from "../../www/src/examples/inbox/usage.ts"
import { TaskList } from "../../www/src/examples/record-list/usage.ts"
import { TeamMembers } from "../../www/src/examples/members/usage.ts"
import { TriageChannel } from "../../www/src/examples/channel/usage.ts"
import { Pages } from "../../www/src/examples/page-tree/usage.ts"
import { InvoiceSyncRuns } from "../../www/src/examples/run-history/usage.ts"
import { WorkspaceSearch } from "../../www/src/examples/search/usage.ts"
import { Tasks } from "../../www/src/examples/data-grid/usage.ts"
import { IssueConversation } from "../../www/src/examples/conversation/usage.ts"
import { issueFields } from "../../www/src/examples/_shared/issues.ts"
import { germanLabel, longTitle, worstActors, worstNow, worstPeople } from "../../www/src/examples/_shared/worst-case.ts"
import { worstInbox } from "../../www/src/examples/_shared/worst-inbox.ts"
import { worstMembers } from "../../www/src/examples/_shared/worst-members.ts"
import { worstMessages } from "../../www/src/examples/_shared/worst-messages.ts"
import { worstPages } from "../../www/src/examples/_shared/worst-pages.ts"
import { worstActivity } from "../../www/src/examples/_shared/worst-activity.ts"
import { worstChannel } from "../../www/src/examples/_shared/worst-channel.ts"
import { worstComments } from "../../www/src/examples/_shared/worst-comments.ts"
import { worstIssues } from "../../www/src/examples/_shared/worst-issues.ts"
import { worstResults } from "../../www/src/examples/_shared/worst-results.ts"
import { worstRuns } from "../../www/src/examples/_shared/worst-runs.ts"
import { viewOf } from "../../src/domain/Record.ts"
import { find, mount, until } from "./harness.ts"

// The record, people and conversation components with the worst realistic data, at their real
// width, at 320px and at the width 200% zoom leaves: nothing runs past the edge, no avatar is
// squished, no action is cut off, and no count reads "1 members" or NaN.

const Noop = UiSchema.TaggedEnum({ Noop: {} })
const host = (name: string, view: (h: any) => any) =>
	Html.component({ name, model: Schema.Struct({}), message: Noop }).make({ init: () => ({}), update: { Noop: (m) => m }, view: (h) => view(h) })

const fields = issueFields.map((f) => (f.key === "assignee" ? { ...f, options: worstPeople } : f))
const me = worstActors[0]!

const cases: ReadonlyArray<readonly [name: string, width: number, view: (h: any) => any]> = [
	["List", 760, (h) => TaskList(h, worstIssues, fields, [])],
	["Board", 1000, (h) => TaskBoard(h, worstIssues, fields, [])],
	["Thread", 640, (h) => IssueConversation(h, worstMessages)],
	["Comments", 480, (h) => IssueComments(h, { threads: worstComments, me, outcomes: [] })],
	["Activity", 480, (h) => IssueActivity(h, worstActivity, worstNow)],
	["Members", 560, (h) => TeamMembers(h, worstMembers, null)],
	["Runs", 760, (h) => InvoiceSyncRuns(h, worstRuns, null)],
	["Inbox", 640, (h) => MyInbox(h, worstInbox)],
	["Table", 900, (h) => Tasks(h, { tasks: worstIssues, fields, view: viewOf({}, "table"), outcomes: [] })],
	["Channel", 640, (h) => TriageChannel(h, worstChannel)],
	["Page tree", 260, (h) => Pages(h, worstPages, "p2")],
	["Search", 560, (h) => WorkspaceSearch(h, "invoice", worstResults)],
	[
		"Tabs",
		480,
		(h) =>
			Tabs(h, {
				label: "Issue",
				value: "a",
				items: [
					{ value: "a", label: "Activity" },
					{ value: "b", label: germanLabel },
					{ value: "c", label: "Comments" },
					{ value: "d", label: "Paramètres de confidentialité et de sécurité" },
				],
				onChange: () => Noop.Noop(),
				panel: () => h.p.children("Panel"),
			}),
	],
	[
		"Breadcrumbs",
		480,
		(h) =>
			Breadcrumbs(h, {
				props: {
					trail: [
						{ id: "a", label: "Northwind Industries Holdings", icon: "🏢" },
						{ id: "b", label: germanLabel },
						{ id: "c", label: longTitle },
					],
				},
				onEmit: { RequestedOpen: () => Noop.Noop() },
			}),
	],
	[
		"Nav",
		260,
		(h) =>
			Nav(h, {
				props: {
					label: "Workspace",
					current: "b",
					sections: [
						{
							id: "s",
							title: "Northwind Industries Holdings customer escalations",
							items: [
								{ id: "a", label: germanLabel, href: "/a", count: 1284 },
								{ id: "b", label: longTitle, href: "/b", count: 1 },
								{ id: "c", label: "王秀英的团队", href: "/c", parent: "a", count: 0 },
							],
						},
					],
				},
				onEmit: {
					RequestedOpen: () => Noop.Noop(),
					RequestedAction: () => Noop.Noop(),
					RequestedMove: () => Noop.Noop(),
					RequestedAdd: () => Noop.Noop(),
					RequestedExpand: () => Noop.Noop(),
					RequestedCollapse: () => Noop.Noop(),
				},
			}),
	],
	[
		"Badges and avatars",
		320,
		(h) =>
			h.div.attrs({ style: "display:flex;flex-wrap:wrap;gap:8px;align-items:center" }).children(
				...worstActors.map((a) => Avatar(h, { id: a.id, name: a.name, agent: a.kind === "agent" }, 24)),
				Badge(h, { tone: "warning" }).children("Invitation expired 12 days ago"),
				Badge(h, {}).children(germanLabel),
			),
	],
]

const clips = (element: Element) => {
	const overflow = getComputedStyle(element).overflowX
	return overflow !== "visible"
}

const names = new Set(worstActors.map((a) => a.name))

/** Everything that broke in `root`, as sentences. */
const problems = (root: HTMLElement) => {
	const found: Array<string> = []
	const edge = root.getBoundingClientRect()
	const describe = (e: Element) => `${e.tagName.toLowerCase()}${e.getAttribute("aria-label") ? `[${e.getAttribute("aria-label")}]` : ""} “${(e.textContent ?? "").trim().slice(0, 40)}”`
	for (const element of root.querySelectorAll<HTMLElement>("*")) {
		const box = element.getBoundingClientRect()
		if (box.height === 0 || getComputedStyle(element).visibility === "hidden") continue
		if (element.closest("[popover]:not(:popover-open), dialog:not([open])") !== null) continue
		// a person's name squeezed to a letter or two, or to nothing, by the time or "for …" beside it
		if (element.children.length === 0 && names.has((element.textContent ?? "").trim()) && box.width < Math.min(element.scrollWidth, 48) - 1)
			found.push(`name squeezed to ${Math.round(box.width)}px: ${describe(element)}`)
		if (box.width === 0) continue
		// the nearest box that clips it, inside the component
		let clipper: Element = root
		for (let at = element.parentElement; at !== null && at !== root; at = at.parentElement) {
			if (clips(at)) {
				clipper = at
				break
			}
		}
		const limit = clipper.getBoundingClientRect()
		const scrolls = clipper !== root && /auto|scroll/u.test(getComputedStyle(clipper).overflowX)
		if (clipper === root && (box.right > edge.right + 4 || box.left < edge.left - 4)) found.push(`runs past the edge: ${describe(element)}`)
		if (!scrolls && clipper !== root && element.matches("button, a[href], [role=button]") && box.right > limit.right + 1)
			found.push(`action cut off: ${describe(element)}`)
		// an avatar is the image named for a person
		if (element.matches("[role=img]") && names.has(element.getAttribute("aria-label") ?? "") && Math.abs(box.width - box.height) > 1)
			found.push(`squished avatar ${Math.round(box.width)}×${Math.round(box.height)}: ${describe(element)}`)
	}
	const text = root.innerText
	for (const bad of text.match(/\b1 (members|replies|comments|rows|items|lines|files|steps|runs|cards|records|results|tasks|issues)\b|NaN|undefined|\[object/gu) ?? [])
		found.push(`reads “${bad}”`)
	return [...new Set(found)]
}

for (const [name, width, view] of cases) {
	it(`${name} holds up with the worst case`, async () => {
		const Host = host(`WorstCase${name.replaceAll(/\W/gu, "")}`, view)
		const report: Array<string> = []
		for (const [label, w] of [
			["real width", width],
			["320px", 320],
			["200% zoom", Math.max(160, Math.round(width / 2))],
		] as const) {
			for (const scheme of ["light", "dark"] as const) {
				const { root, dispose } = mount(Host, {}, { width: w, height: 900 })
				try {
					root.style.setProperty("color-scheme", scheme)
					root.style.setProperty("overflow", "visible")
					root.style.setProperty("height", "auto")
					await find(root, "*")
					// measured once the markup holds still, not mid-render on a busy machine
					let last = ""
					await until(() => {
						const now = root.innerHTML
						const still = now === last
						last = now
						return still
					}, `${name} settles`)
					await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
					if (import.meta.env["VITE_WORST_SHOTS"]) {
						await page.screenshot({ element: root, path: `${import.meta.env["VITE_WORST_SHOTS"]}/${name}-${label}-${scheme}.png`.replaceAll(" ", "_") })
					}
					if (scheme === "light") report.push(...problems(root).map((p) => `${label}: ${p}`))
				} finally {
					await dispose()
				}
			}
		}
		expect(report).toEqual([])
	})
}
