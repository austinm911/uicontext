import { UiSchema } from "@effect/ui"
import { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { expect, it } from "vitest"
import { userEvent } from "vitest/browser"
import { Search } from "../../src/kit/Search.ts"
import { find, mount, until } from "./harness.ts"

const Message = UiSchema.TaggedEnum({
	Refreshed: {},
	Opened: { id: Schema.String },
	Searched: { query: Schema.String },
})
const results = [
	{ id: "withdrawn", title: "Private plan", href: "#private-plan", snippet: "The private result" },
	{ id: "retained", title: "Team plan", href: "#team-plan", snippet: "The shared result" },
]

const Host = Html.component({
	name: "SearchBrowserHost",
	model: Schema.Struct({ refreshed: Schema.Boolean, events: Schema.Array(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ refreshed: false, events: [] }),
	update: {
		Refreshed: ($) => $.evolve({ refreshed: true }),
		Opened: ($, { id }) => $.evolve({ events: (events) => [...events, `open:${id}`] }),
		Searched: ($, { query }) => $.evolve({ events: (events) => [...events, `search:${query}`] }),
	},
	view: (h, model) => h.div.children(
		h.button.attrs({ type: "button", id: "refresh" }).on("click", Message.Refreshed()).children("Refresh"),
		Search(h, {
			props: { query: "plan", status: "ready", results: model.refreshed ? results.slice(1) : results },
			onEmit: {
				RequestedOpen: ({ id }) => Message.Opened({ id }),
				RequestedSearch: ({ query }) => Message.Searched({ query }),
				RequestedAsk: () => undefined,
				RequestedStop: () => undefined,
			},
		}),
		h.output.children(model.events.join(" ")),
	),
})

const activeOption = (field: HTMLInputElement) =>
	document.getElementById(field.getAttribute("aria-activedescendant") ?? "")

it("submits the query if refresh withdraws the highlighted result and keeps focus", async () => {
	const { root, dispose } = mount(Host, {})
	try {
		const field = await find<HTMLInputElement>(root, 'input[role="combobox"]')
		const output = await find<HTMLOutputElement>(root, "output")
		field.focus()
		await userEvent.keyboard("{ArrowDown}")
		await until(() => activeOption(field)?.textContent?.includes("Private plan") === true, "first result highlighted")
		const withdrawn = activeOption(field)
		const refresh = await find<HTMLButtonElement>(root, "#refresh")
		refresh.click()
		await until(() => withdrawn?.isConnected === false, "withdrawn result removed")
		expect(document.activeElement).toBe(field)
		const descendant = field.getAttribute("aria-activedescendant")
		await userEvent.keyboard("{Enter}")
		expect({ descendant, event: output.value }).toEqual({ descendant: null, event: "search:plan" })
		expect(document.activeElement).toBe(field)

		await userEvent.keyboard("{ArrowDown}")
		await until(() => activeOption(field)?.textContent?.includes("Team plan") === true, "surviving result highlighted")
		await userEvent.keyboard("{Enter}")
		expect(output.value).toBe("search:plan open:retained")
		expect(document.activeElement).toBe(field)
	} finally {
		await dispose()
	}
})

it("leaves a modified result link to the browser and opens once for a plain click", async () => {
	const { root, dispose } = mount(Host, {})
	try {
		const link = await find<HTMLAnchorElement>(root, 'a[href="#team-plan"]')
		const output = await find<HTMLOutputElement>(root, "output")
		const clicks: MouseEvent[] = []
		link.addEventListener("click", (event) => clicks.push(event))
		await userEvent.click(link, { modifiers: ["Meta"] })
		expect(clicks.map(({ isTrusted, metaKey, defaultPrevented }) => [isTrusted, metaKey, defaultPrevented]))
			.toEqual([[true, true, false]])
		expect(output.value).toBe("")

		await userEvent.click(link)
		expect(output.value).toBe("open:retained")
	} finally {
		await dispose()
	}
})

const sources = [{ id: "pages", label: "Pages", count: 1284 }, { id: "issues", label: "Issues", count: 0 }]

it("shows source counts only for a query, written with separators", async () => {
	const before = mount(Search, { query: "", status: "idle", results: [], sources })
	try {
		const pages = await find<HTMLButtonElement>(before.root, "[aria-label='Filter by source'] button:nth-child(2)")
		expect(pages.textContent).toBe("Pages")
	} finally {
		await before.dispose()
	}
	const after = mount(Search, { query: "launch", status: "ready", results: [], sources })
	try {
		const pages = await find<HTMLButtonElement>(after.root, "[aria-label='Filter by source'] button:nth-child(2)")
		expect(pages.textContent).toBe("Pages1,284")
		await until(() => after.root.textContent?.includes("Try other words.") === true, "with no source filtered, the hint doesn't offer every source")
	} finally {
		await after.dispose()
	}
})
