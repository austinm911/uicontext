import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { blockHref } from "./BlockCatalog.ts"
import { componentHref } from "./components.ts"
import { aiInterfacesHref, DocHeader, docNeighbors } from "./Docs.ts"

const patterns = [
	{
		id: "conversation",
		title: "Build a conversation",
		description: "Give people a place to ask, see a reply arrive, and return to earlier messages.",
		links: [
			["Thread", componentHref("thread"), "Render saved messages and their actions."],
			["Conversation", componentHref("conversation-viewport"), "Follow new replies and let people return to the latest message."],
			["Composer", componentHref("composer"), "Collect a message and its attachments."],
			["Streaming Text", componentHref("stream"), "Show the current reply and tool activity as it arrives."],
			["Citations", componentHref("cite"), "Connect claims in a reply to supporting sources."],
		],
	},
	{
		id: "decisions",
		title: "Ask for a decision",
		description: "Show what needs a person’s attention, the exact target, and the choices they have. Keep the decision visible once it’s recorded.",
		links: [
			["Question", componentHref("ask"), "Collect an answer before the work continues."],
			["Approval", componentHref("approval"), "Present a proposed action and show the recorded decision."],
			["Tool Confirmation", componentHref("agent-confirm"), "Confirm a consequential browser tool action against its target."],
			["Inbox", componentHref("inbox"), "Collect questions and approvals from work that continues in the background."],
		],
	},
	{
		id: "runs",
		title: "Follow work and review outputs",
		description: "Make it clear when work is queued, running, waiting for a decision, or finished. Give people a way to inspect what changed.",
		links: [
			["Run History", componentHref("runs"), "List runs and link to their details."],
			["AI Summary", componentHref("summary"), "Present the result and any available follow-up actions."],
			["Artifact", componentHref("artifact"), "Open a file or other output from the work."],
			["Diff", componentHref("diff"), "Review the exact additions and removals before applying a change."],
		],
	},
	{
		id: "context",
		title: "Manage agent context",
		description: "Let people inspect what an agent can use and correct saved information. Your app owns access, persistence, and action outcomes.",
		links: [
			["Memory", componentHref("memory"), "Review, correct, forget, or reset saved context."],
			["Agent Settings", componentHref("agent-editor"), "Edit an agent’s instructions and settings."],
			["Agent Tools", componentHref("agent-tools"), "Expose the page actions your app explicitly allows."],
		],
	},
	{
		id: "app-starters",
		title: "Start from a working screen",
		description: "Use a block when you want the surrounding layout and working interactions to start from.",
		links: [
			["Agent workspace", blockHref("agent-workspace"), "Send instructions and review a proposed action in one place."],
			["Coding agent workspace", blockHref("coding-agent-workspace"), "Assign work in a session and inspect the resulting code and checks."],
			["Personal assistant", blockHref("personal-assistant"), "Read a brief, organize work, and review proposed actions."],
		],
	},
] as const

export const aiInterfaceLinks = patterns.map(({ id, title }) => [id, title] as const)

export function AiInterfaces<M>(h: Html.H<M>): View.Content<M> {
	const [previous, next] = docNeighbors(aiInterfacesHref)
	return h.article.attrs({ class: "doc-page", "data-copy-page": "" }).children(
		DocHeader(h, {
			trail: [{ href: "/docs", label: "Docs" }, { label: "AI interfaces" }],
			title: "AI interfaces",
			description: "Choose the pieces for the experience you’re building, from the first message to the result someone comes back to review.",
			previous,
			next,
		}),
		patterns.map(({ id, title, description, links }) =>
			h.section.key(id).attrs({ id, class: "doc-section" }).children(
				h.h2.children(title),
				h.p.children(description),
				h.dl.attr("class", "interface-links").children(
					links.map(([label, href, detail]) => h.div.key(href).children(
						h.dt.children(h.a.attr("href", href).children(label)),
						h.dd.children(detail),
					)),
				),
			),
		),
	)
}
