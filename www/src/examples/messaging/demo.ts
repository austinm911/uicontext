import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { FileCard } from "../../../../src/kit/FileList.ts"
import { Bubble, BubbleGroup, ThreadEvent, TimeDivider } from "../../../../src/kit/Messaging.ts"
import { PersonaAvatar } from "../../../../src/kit/Persona.ts"
import { Thinking } from "../../../../src/kit/Stream.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

export const example = {
	title: "A conversation with an agent",
	description: "Bubbles from one side sit close, a divider marks the morning, a file comes as a card, and while the agent works one shimmering line says what it's on.",
	order: 1,
	uses: "file-list persona stream",
}

const styles = stylex.create({
	thread: { display: "flex", flexDirection: "column", gap: space.lg, width: "min(100%, 34rem)" },
	working: { display: "flex", alignItems: "center", gap: space.md },
})

export const Conversation = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.thread)).children(
		TimeDivider(h, "Yesterday, 6:02 PM"),
		BubbleGroup(h, { mine: true, children: [Bubble(h, { mine: true, text: "What's the latest on Halcyon Health?" })] }),
		BubbleGroup(h, {
			children: [
				Bubble(h, { text: "From Tuesday's call notes, they need SSO and a calendar integration before they'll start a pilot." }),
				Bubble(h, { text: "The pilot plan and their account notes are up to date." }),
				FileCard(h, { file: { id: "agenda", name: "Halcyon kickoff agenda.pdf", size: 1_240_000, detail: "12 pages", href: "#agenda" } }),
			],
		}),
		BubbleGroup(h, { mine: true, children: [Bubble(h, { mine: true, text: "Good. Ask @Inbox whether Marcus replied.", mentions: ["Inbox"] })] }),
		ThreadEvent(h, { text: "Asked", subject: "Inbox", icon: "handoff", href: "#inbox" }),
		TimeDivider(h, "Today, 8:41 AM"),
		h.div.attrs(sx(styles.working)).children(PersonaAvatar(h, { persona: { shape: "circle", color: "purple" }, size: "sm", state: "working" }), Thinking(h, "Reading Marcus's reply…")),
	)
