import type { Html } from "@effect/ui/html"
import { Bubble, BubbleGroup, ThreadEvent } from "../../../../src/kit/Messaging.ts"

// your words in ink on the end side, the agent's in gray, and what happened as a quiet line
export const Exchange = <M>(h: Html.H<M>) => [
	BubbleGroup(h, { mine: true, children: [Bubble(h, { mine: true, text: "Brief me every morning at 8. Ask @Inbox what's waiting.", mentions: ["Inbox"] })] }),
	ThreadEvent(h, { text: "Created routine", subject: "Morning briefing", icon: "routine", href: "/agents/chief/routines/briefing" }),
	BubbleGroup(h, { children: [Bubble(h, { text: "I'll brief you every day at 8:00 AM, starting tomorrow." })] }),
]
