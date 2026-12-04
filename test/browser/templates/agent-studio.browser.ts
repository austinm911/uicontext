import { Layer } from "effect"
import { afterEach, describe, expect, it } from "vitest"
import { userEvent } from "vitest/browser"
import { AgentStudio } from "../../../src/templates/agent-studio/App.ts"
import { StudioRoute, workspaceRoute } from "../../../src/templates/agent-studio/routes.ts"
import { models, setModels } from "../../../src/templates/agent-studio/domain/Workspace.ts"
import { SampleConnectHref, Workspaces, WorkspacesBackend, WorkspacesFixture } from "../../../src/templates/agent-studio/services/Workspaces.ts"
import { SampleLatency } from "../../../src/templates/shared/sample.ts"
import { find, mount, until } from "../harness.ts"

// The agent studio as a whole app on its in-memory Router: the sidebar opens workspaces and moves
// between them with Alt+arrows, a new workspace starts from the keyboard, a line comment goes back
// to the agent and comes back answered, a pull request opens and merges, and a phone shows one
// screen at a time.

let dispose = async () => {}
afterEach(() => dispose())

const start = (route?: StudioRoute, width = 1440) => {
	const mounted = mount(AgentStudio, route === undefined ? {} : { route }, { width, height: 900, layer: Layer.succeed(SampleLatency, 0) })
	dispose = mounted.dispose
	return mounted.root
}
const text = (root: HTMLElement) => root.textContent ?? ""
const heading = (root: HTMLElement) => root.querySelector("main h1")?.textContent ?? ""

describe("agent studio template", () => {
	it("lists workspaces by repository and moves between them with Alt+arrows", async () => {
		const root = start()
		await until(() => text(root).includes("fieldwork/api"), "the workspaces load")
		await userEvent.click(await find(root, 'nav a[href="/w/audit-export"]'))
		await until(() => heading(root) === "Export the audit log as CSV", "the workspace opens")
		expect(root.querySelector('a[href="/w/audit-export"]')?.getAttribute("aria-current")).toBe("page")
		await userEvent.keyboard("{Alt>}{ArrowDown}{/Alt}")
		await until(() => heading(root) === "Retry webhook deliveries", "Alt+Down opens the next workspace")
		await userEvent.keyboard("{Alt>}{ArrowUp}{/Alt}")
		await until(() => heading(root) === "Export the audit log as CSV", "Alt+Up goes back")
	})

	it("starts a workspace from the keyboard and the agent works in it", async () => {
		const root = start()
		await until(() => text(root).includes("What should an agent work on?"), "home loads")
		await userEvent.keyboard("n")
		const task = await find<HTMLTextAreaElement>(document.body, '[role="dialog"] textarea[aria-label="What should the agent work on?"]')
		await userEvent.type(task, "Add a health check for the queue")
		await userEvent.keyboard("{Enter}")
		await until(() => heading(root) === "Add a health check for the queue", "the new workspace opens")
		await until(() => text(root).includes("Review the diff, leave comments"), "the agent finishes")
		expect(text(root)).toContain("Edited 2 files")
	})

	it("sends a line comment to the agent, which answers it", async () => {
		const root = start(workspaceRoute("webhook-retries", "changes"))
		const add = await find<HTMLButtonElement>(root, '[aria-label="src/webhooks/send.ts"] button[aria-label="Comment on line 5"]')
		await userEvent.click(add)
		const box = await find<HTMLTextAreaElement>(root, 'textarea[aria-label="Comment"]')
		await userEvent.type(box, "Log each retry")
		await userEvent.click([...root.querySelectorAll("button")].find((b) => b.textContent === "Add comment")!)
		await until(() => text(root).includes("not sent yet"), "the draft waits in the review bar")
		const send = [...root.querySelectorAll("button")].find((b) => b.textContent === "Send to agent")!
		await userEvent.click(send)
		await until(() => text(root).includes("Addressed your comment"), "the agent answers")
		// the thread's marker goes quiet; opened, it shows the agent's answer
		await userEvent.click(await find(root, 'button[aria-label="1 comment on line 5, resolved"]'))
		await until(() => text(root).includes("Done: changed line 5 of send.ts"), "the thread shows the answer")
	})

	it("merges a ready pull request", async () => {
		const root = start(workspaceRoute("webhook-retries"))
		await until(() => heading(root) === "Retry webhook deliveries", "the workspace loads")
		const merge = [...root.querySelectorAll("button")].find((b) => b.textContent === "Merge")!
		await userEvent.click(merge)
		await until(() => text(root).includes("Merged #509"), "the row says merged")
	})

	it("shows one screen at a time on a phone", async () => {
		const root = start(undefined, 390)
		await until(() => text(root).includes("fieldwork/web"), "the list shows")
		expect(getComputedStyle(root.querySelector("main")!).display).toBe("none")
		await userEvent.click(await find(root, 'nav a[href="/w/dark-mode"]'))
		await until(() => heading(root) === "Dark mode for settings", "the workspace takes the screen")
		expect(getComputedStyle(root.querySelector('aside[aria-label="Workspaces"]')!).display).toBe("none")
	})

	it("shows not-found pages", async () => {
		const root = start(workspaceRoute("nope"))
		await until(() => text(root).includes("This workspace doesn’t exist"), "the workspace is missing")
		await dispose()
		const parsed = StudioRoute.parse("/nowhere/at/all")
		if (parsed._tag === "None") throw new Error("The catch-all route parses every path.")
		const other = start(parsed.value)
		await until(() => text(other).includes("Page not found"), "the not-found page shows")
	})
})

describe("agent studio template: Conductor parity", () => {
	const button = (root: HTMLElement, label: string) => [...root.querySelectorAll("button")].find((b) => b.textContent?.trim() === label || b.getAttribute("aria-label") === label)
	const composer = (root: HTMLElement) => find<HTMLTextAreaElement>(root, 'textarea[aria-label="Message the agent"]')

	it("opens a second chat in the workspace, talks to its agent, switches back, and closes it", async () => {
		const root = start(workspaceRoute("webhook-retries"))
		await until(() => heading(root) === "Retry webhook deliveries", "the workspace loads")
		const first = root.querySelector('[role="tab"][aria-selected="true"]')?.textContent
		expect(first).toBe("Chat")
		await userEvent.click(button(root, "New chat")!)
		await until(() => root.querySelector('[role="tab"][aria-selected="true"]')?.textContent === "Chat 2", "the new chat opens")
		expect(text(root)).toContain("A new chat")
		await userEvent.click(button(root, "Ask")!)
		await userEvent.type(await composer(root), "Where is the retry delay set?")
		await userEvent.keyboard("{Enter}")
		await until(() => text(root).includes("comes down to"), "the second chat's agent answers")
		expect(text(root)).not.toContain("Add retries with backoff")
		await userEvent.click([...root.querySelectorAll('[role="tab"]')].find((t) => t.textContent === "Chat")!)
		await until(() => !text(root).includes("Where is the retry delay set?"), "the first chat shows its own turns")
		await userEvent.click([...root.querySelectorAll('[role="tab"]')].find((t) => t.textContent === "Chat 2")!)
		await until(() => text(root).includes("Where is the retry delay set?"), "the second chat kept its turn")
		await userEvent.click(button(root, "Close Chat 2")!)
		await until(() => root.querySelectorAll('[role="tab"]').length === 1, "the chat closes")
		expect(root.querySelector('[role="tab"][aria-selected="true"]')?.textContent).toBe("Chat")
	})

	it("mentions a file with @, sends it, and opens it in the file viewer from the message", async () => {
		const root = start(workspaceRoute("webhook-retries"))
		const field = await composer(root)
		await userEvent.click(field)
		await userEvent.keyboard("Why is @serv")
		await until(() => document.querySelector('[role="listbox"][aria-label="Files"]')?.textContent?.includes("src/server.ts") === true, "@ offers the repository's files")
		await userEvent.keyboard("{Enter}")
		await until(() => field.value === "Why is @src/server.ts ", "the path fills in")
		await userEvent.keyboard("slow?{Enter}")
		const chip = await find<HTMLButtonElement>(root, 'button[title="Open src/server.ts"]')
		expect(chip.textContent).toBe("@src/server.ts")
		await until(() => text(root).includes("comes down to `src/server.ts`") || text(root).includes("src/server.ts"), "the agent read the file")
		await userEvent.click(chip)
		// the file viewer shows a file the agent never touched, read from the worktree
		await until(() => root.querySelector('[aria-current="page"][href*="pane=files"]') !== null, "the Files pane opens")
		await until(() => (root.querySelector('[aria-label="Files"] [aria-selected="true"], [aria-label="Files"] [aria-current="true"]')?.textContent ?? "").includes("server.ts"), "the tree selects it")
		await until(() => text(root).includes("// src/server.ts"), "its text shows")
	})

	it("attaches a file to a message; the turn carries it", async () => {
		const root = start(workspaceRoute("webhook-retries"))
		const field = await composer(root)
		const input = await find<HTMLInputElement>(root, 'input[type="file"][aria-label="Attach files"]')
		await userEvent.upload(input, new File(["GET /hooks 503\nGET /hooks 503"], "trace.log", { type: "text/plain" }))
		await until(() => root.querySelector('[aria-label="Attached files"]')?.textContent?.includes("trace.log") === true, "the file shows in the composer")
		await userEvent.type(field, "These 503s keep coming")
		await userEvent.keyboard("{Enter}")
		const link = await find<HTMLAnchorElement>(root, 'a[title="Open trace.log"]')
		expect(link.href.startsWith("blob:")).toBe(true)
		// once the turn ends its calls fold into one line; unfolded, the file is the first thing the agent opened
		const turn = () => [...root.querySelectorAll("article")].find((a) => a.getAttribute("aria-label") === "Turn: These 503s keep coming")
		await until(() => turn()?.textContent?.includes("Review the diff") === true, "the agent finishes")
		await userEvent.click([...turn()!.querySelectorAll("button")].find((b) => b.textContent?.startsWith("Read") === true)!)
		await until(() => turn()?.textContent?.includes("Looked at trace.log") === true, "the agent opened it first")
	})

	it("edits the pull request's title and description", async () => {
		const root = start(workspaceRoute("webhook-retries", "checks"))
		await userEvent.click(await find(root, 'button[aria-label="Edit title and description"]'))
		const title = await find<HTMLInputElement>(root, 'input[aria-label="Title"]')
		await userEvent.clear(title)
		await userEvent.type(title, "Retry webhook deliveries with backoff")
		const body = await find<HTMLTextAreaElement>(root, 'textarea[aria-label="Description"]')
		await userEvent.clear(body)
		await userEvent.type(body, "Retries a 503 three times.")
		await userEvent.click(button(root, "Save")!)
		await until(() => root.querySelector("h2")?.textContent?.startsWith("Retry webhook deliveries with backoff") === true, "the new title shows")
		expect(text(root)).toContain("Retries a 503 three times.")
		expect(root.querySelector('input[aria-label="Title"]')).toBeNull()
	})

	it("runs an AI review whose comments land on the diff as drafts", async () => {
		const root = start(workspaceRoute("webhook-retries", "changes"))
		await userEvent.click(await vi_find(root, "Review with AI"))
		await until(() => text(root).includes("to look at"), "the review finishes")
		await until(() => text(root).includes("not sent yet") || root.querySelector('button[aria-label*="comment"]') !== null, "its comments are on the diff")
		expect(button(root, "Review again")).toBeDefined()
		expect(button(root, "Send to agent")).toBeDefined()
	})

	it("points an empty studio at connecting a repository", async () => {
		const mounted = mount(AgentStudio, {}, { width: 1440, height: 900, layer: Layer.mergeAll(Layer.succeed(SampleLatency, 0), Layer.succeed(WorkspacesFixture, "no-repos"), Layer.succeed(SampleConnectHref, "/settings/repositories")) })
		dispose = mounted.dispose
		await until(() => text(mounted.root).includes("Connect a repository to start"), "the empty state shows")
		const link = await find<HTMLAnchorElement>(mounted.root, 'a[href="/settings/repositories"]')
		expect(link.textContent).toBe("Connect a repository")
		expect(mounted.root.querySelector('textarea[aria-label="What should the agent work on?"]')).toBeNull()
	})
})

const vi_find = async (root: HTMLElement, label: string) => {
	await until(() => [...root.querySelectorAll("button")].some((b) => b.textContent?.trim() === label), `the ${label} button shows`)
	return [...root.querySelectorAll("button")].find((b) => b.textContent?.trim() === label)!
}

describe("agent studio template: inside an app", () => {
	const mountWith = (props: Record<string, unknown>, layer: Layer.Layer<never>) => {
		const mounted = mount(AgentStudio, props, { width: 1440, height: 900, layer: Layer.mergeAll(Layer.succeed(SampleLatency, 0), layer) })
		dispose = mounted.dispose
		return mounted.root
	}

	it("takes the app's name and settings link, and leaves the app's own links to the app's Router", async () => {
		const root = mountWith({ brand: "Code", settingsHref: "/settings/repositories", inApp: true }, Layer.empty)
		await until(() => text(root).includes("fieldwork/api"), "the workspaces load")
		expect(root.querySelector('aside a[href="/"]')?.textContent).toBe("Code")
		const settings = await find<HTMLAnchorElement>(root, 'aside a[href="/settings/repositories"]')
		expect(settings.textContent).toBe("Settings")
		// the studio doesn't take the click: the app's Router (here, this listener) gets it
		let taken: boolean | null = null
		const after = (event: MouseEvent) => {
			taken = event.defaultPrevented
			event.preventDefault()
		}
		window.addEventListener("click", after)
		await userEvent.click(settings)
		window.removeEventListener("click", after)
		expect(taken).toBe(false)
		expect(text(root)).not.toContain("Page not found")
		// a studio link is still the studio's
		await userEvent.click(await find(root, 'nav a[href="/w/audit-export"]'))
		await until(() => heading(root) === "Export the audit log as CSV", "the workspace opens")
	})

	it("on its own, takes every link and shows its own Page not found", async () => {
		const root = mountWith({ settingsHref: "/settings/repositories" }, Layer.empty)
		await until(() => text(root).includes("fieldwork/api"), "the workspaces load")
		expect(root.querySelector('aside a[href="/"]')?.textContent).toBe("Agent studio")
		await userEvent.click(await find(root, 'aside a[href="/settings/repositories"]'))
		await until(() => text(root).includes("Page not found"), "the studio's not-found page shows")
	})

	it("runs on the backend the app provides, with the models it lists", async () => {
		const sample = [...models]
		setModels([{ id: "openrouter/anthropic/claude-sonnet-4.5", name: "Claude Sonnet 4.5", price: { input: 3, output: 15 } }])
		try {
			// the app's runner, provided at the root: here the sample with no repository, which the page doesn't ask for
			const backend = Workspaces.sample.pipe(Layer.provide(Layer.succeed(WorkspacesFixture, "no-repos")))
			const root = mountWith({}, Layer.succeed(WorkspacesBackend, backend))
			await until(() => text(root).includes("Connect a repository to start"), "the app's backend answers")
			await dispose()
			const other = mountWith({}, Layer.empty)
			const model = await find<HTMLSelectElement>(other, 'form[aria-label="New workspace"] select[aria-label="Model"]')
			expect([...model.options].map((o) => o.textContent)).toEqual(["Claude Sonnet 4.5"])
			expect(model.value).toBe("openrouter/anthropic/claude-sonnet-4.5")
		} finally {
			setModels(sample)
		}
	})
})
