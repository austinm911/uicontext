import type { ApprovalField } from "../../../kit/Approval.ts"
import type { Screen } from "../domain/Agent.ts"
import type { Job } from "./seed.ts"

// How a sample agent answers a message, from its words: an errand gets a short plan, live work on
// its screen and a card to confirm; a question gets an answer, or a pointer to the agent whose job
// it is; anything else is restated with one question back. A real backend asks its model instead,
// and this file goes away.

/** What happens after the person picks a card's choice. */
export interface FollowUp {
	readonly doing?: ReadonlyArray<string>
	readonly reply: string
	readonly status: string
	readonly file?: { readonly name: string; readonly size: number; readonly detail?: string }
}

export interface Card {
	readonly title: string
	readonly tool: string
	readonly fields: ReadonlyArray<typeof ApprovalField.Type>
	readonly choices: ReadonlyArray<{ readonly id: string; readonly label: string; readonly primary?: boolean; readonly dismiss?: boolean }>
	/** by choice id */
	readonly then: Readonly<Record<string, FollowUp>>
}

export type Response =
	| { readonly _tag: "Errand"; readonly doing: ReadonlyArray<string>; readonly url: string; readonly page: Screen["page"]; readonly answer: string; readonly status: string; readonly card: Card }
	| { readonly _tag: "Answer"; readonly doing: ReadonlyArray<string>; readonly url?: string; readonly page?: Screen["page"]; readonly answer: string; readonly status: string }
	| { readonly _tag: "Clarify"; readonly answer: string; readonly status: string }

const numbers: Readonly<Record<string, number>> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 }

/** "7 tonight" is 7:00 PM; "at 12:30" is 12:30 PM; undefined without a time. */
export const timeIn = (text: string): string | undefined => {
	const match = /\b(?:at|around|by)\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\b/iu.exec(text)
	if (match === null) return undefined
	const hour = Number(match[1])
	if (hour < 1 || hour > 23) return undefined
	const half = match[3]?.toLowerCase() ?? (hour >= 12 || hour <= 9 || /tonight|evening|dinner/iu.test(text) ? "pm" : "am")
	return `${hour > 12 ? hour - 12 : hour}:${match[2] ?? "00"} ${half.toUpperCase()}`
}

/** "for 4", "for four people", "party of 6"; undefined when it doesn't say. */
export const partyIn = (text: string): number | undefined => {
	const match = /\b(?:for|party of|table of)\s+(\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten)\b(?!\s*(?::|am|pm))/iu.exec(text)
	if (match === null) return undefined
	const word = match[1]!.toLowerCase()
	return numbers[word] ?? Number(word)
}

const dayIn = (text: string) => {
	const match = /\b(tonight|today|tomorrow|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/iu.exec(text)
	if (match === null) return "Tonight"
	const day = match[1]!.toLowerCase()
	return day === "tonight" || day === "today" ? "Tonight" : day.charAt(0).toUpperCase() + day.slice(1)
}

/** A person named in "email Priya", "tell Marcus", "to Jo". */
const personIn = (text: string) => /\b(?:[Tt]o|[Tt]ell|[Ee]-?mail|[Mm]essage|[Aa]sk|[Ww]ith)\s+(?!Me\b)([A-Z][a-z]+(?:\s[A-Z][a-z]+)?)/u.exec(text)?.[1]

/** The request in the agent's words: "Book a table for 4." is "book a table for 4". */
export const restate = (text: string) => {
	const trimmed = text.trim().replace(/[.!?\s]+$/u, "").replace(/^(please|can you|could you|would you)\s+/iu, "")
	return trimmed.charAt(0).toLowerCase() + trimmed.slice(1)
}

const isQuestion = (text: string) => /\?\s*$/u.test(text) || /^(what|when|who|whom|where|why|how|which|is|are|was|were|do|does|did|can|could|should|will|would|any|has|have)\b/iu.test(text.trim())

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

/** How `agent` answers `text`. `others` are the other agents and their jobs, for a question that's theirs. */
export const respond = (
	agent: { readonly id: string; readonly name: string },
	text: string,
	job: Job | undefined,
	others: ReadonlyArray<{ readonly id: string; readonly name: string; readonly job: Job | undefined }>,
): Response => {
	const lower = text.toLowerCase()

	// a table: find one near the office and hold it for a yes
	if (/\b(table|restaurant|dinner|lunch|reservation|reserve)\b/u.test(lower)) {
		const party = partyIn(text) ?? 2
		const time = timeIn(text) ?? "7:00 PM"
		const day = dayIn(text)
		const people = plural(party, "person", "people")
		return {
			_tag: "Errand",
			doing: ["Looking for tables near the office", `Checking ${time} for ${party}`],
			url: `https://tables.example/search?party=${party}`,
			page: { title: `Tables near the office · ${time}`, lines: [`Osteria Nove · 0.4 mi · ${time} for ${party} ✓`, "Little Ferry · 0.6 mi · only 8:45 PM", "Brasa · 0.9 mi · fully booked"], highlight: 0 },
			answer: `Osteria Nove, ten minutes' walk from the office, has a table for ${party} at ${time}. Book it?`,
			status: `Table for ${party} found. Waiting on your OK.`,
			card: {
				title: `Book Osteria Nove · ${time} · ${people}`, tool: "tables.book",
				fields: [{ label: "Where", value: "Osteria Nove · 0.4 mi from the office" }, { label: "When", value: `${day}, ${time}` }, { label: "Party", value: people }, { label: "Name", value: "Ada Okafor" }],
				choices: [{ id: "book", label: "Book", primary: true }, { id: "change", label: "Change", dismiss: true }],
				then: {
					book: { doing: ["Booking the table"], reply: `Booked. Osteria Nove has you down for ${party} at ${time}. The confirmation is in your email.`, status: `Table for ${party} booked, ${time}.` },
					change: { reply: "What should change: the time, the place, or how many?", status: "Waiting on your change to the booking." },
				},
			},
		}
	}

	// a flight or a hotel: find the best fare and hold it for a yes
	if (/\b(flight|fly|hotel|train)\b/u.test(lower) && /\b(book|find|get|reserve)\b/u.test(lower)) {
		const where = /\bto\s+([A-Z][a-z]+)/u.exec(text)?.[1] ?? "Lisbon"
		const hotel = /\bhotel\b/u.test(lower)
		const title = hotel ? `Book Casa do Rio, ${where} · 3 nights · $498` : `Book the 7:05 PM nonstop to ${where} · $612`
		return {
			_tag: "Errand",
			doing: [hotel ? `Searching hotels in ${where}` : `Searching flights to ${where}`, "Comparing prices"],
			url: `https://fares.example/${where.toLowerCase()}`,
			page: { title: hotel ? `Hotels in ${where}` : `Boston → ${where}`, lines: hotel ? ["Casa do Rio · $166 a night · 4.7", "Hotel Miradouro · $189 a night · 4.5"] : ["Nonstop 7:05 PM · $612", "1 stop 9:40 PM · $544", "Nonstop 10:15 PM · $701"], highlight: 0 },
			answer: hotel ? `Casa do Rio is the best value in ${where}: $166 a night, near the river. Book three nights?` : `The 7:05 PM nonstop to ${where} is $612. The cheaper one-stop adds five hours. Book the nonstop?`,
			status: "Fare found. Waiting on your OK.",
			card: {
				title, tool: hotel ? "travel.hotels.book" : "travel.flights.book",
				fields: [{ label: "Traveller", value: "Ada Okafor" }, { label: "Pay with", value: "Card ••4417" }],
				choices: [{ id: "book", label: "Book", primary: true }, { id: "change", label: "Change", dismiss: true }],
				then: {
					book: { doing: ["Booking"], reply: "Booked. The confirmation and receipt are in your email.", status: `${where} booked.`, file: { name: `${where} booking.pdf`, size: 88_000, detail: "1 page" } },
					change: { reply: "What should change: the dates, the price, or the times?", status: "Waiting on your change." },
				},
			},
		}
	}

	// an email: draft it in Ada's voice and wait to send
	if (/\b(email|e-mail|write to|reply to|send a note|draft|tell (?!me\b))/u.test(lower) && !isQuestion(text)) {
		const who = personIn(text) ?? "Priya Anand"
		const first = who.split(" ")[0]!
		const about = restate(text).replace(/^(email|e-mail|write to|reply to|draft (?:an? )?(?:email|note|reply) to|tell|send a note to)\s+\S+(\s+\S+)?\s*(that|about|to)?\s*/iu, "")
		const body = about === "" ? "Following up on our last note." : about.charAt(0).toUpperCase() + about.slice(1) + "."
		return {
			_tag: "Errand",
			doing: ["Opening your email", `Drafting to ${first}`],
			url: "https://mail.harborpine.example/compose",
			page: { title: `To: ${who}`, lines: [`Hi ${first},`, body, "Best, Ada"], highlight: 1 },
			answer: `Drafted it to ${first}. Send?`,
			status: `Draft to ${first} ready to send.`,
			card: {
				title: `Email ${who}`, tool: "mail.send",
				fields: [
					{ label: "To", value: `${who.toLowerCase().replace(/\s+/gu, ".")}@harborpine.example` },
					{ label: "Message", value: `Hi ${first},\n\n${body}\n\nBest,\nAda`, kind: "long" },
				],
				choices: [{ id: "send", label: "Send", primary: true }, { id: "discard", label: "Discard", dismiss: true }],
				then: {
					send: { doing: ["Sending"], reply: `Sent to ${first}.`, status: `Email to ${first} sent.` },
					discard: { reply: "Discarded. Nothing was sent.", status: "Draft discarded." },
				},
			},
		}
	}

	// a meeting: find a time both are free and hold it
	if (/\b(meeting|call|catch up|1:1|sync)\b/u.test(lower) && /\b(set up|schedule|book|arrange|find a time|put)\b/u.test(lower)) {
		const who = personIn(text) ?? "Marcus Lee"
		return {
			_tag: "Errand",
			doing: ["Checking your calendar", `Checking ${who.split(" ")[0]}'s`],
			url: "https://calendar.harborpine.example/week",
			page: { title: "This week", lines: ["Thu 10:00 · Halcyon pilot call", "Thu 14:00 · free for both", "Fri 16:00 · Team update"], highlight: 1 },
			answer: `You and ${who.split(" ")[0]} are both free Thursday at 2:00 PM. Send the invite?`,
			status: "Thursday 2:00 PM held. Waiting on your OK.",
			card: {
				title: `Meet ${who} · Thursday 2:00 PM · 30 min`, tool: "calendar.invite",
				fields: [{ label: "With", value: who }, { label: "Where", value: "Video call" }],
				choices: [{ id: "send", label: "Send invite", primary: true }, { id: "change", label: "Change", dismiss: true }],
				then: {
					send: { doing: ["Sending the invite"], reply: `Invite sent. It's on both calendars for Thursday at 2:00 PM.`, status: `Meeting with ${who.split(" ")[0]} set.` },
					change: { reply: "Which works better: another day, another time, or a shorter meeting?", status: "Waiting on your change." },
				},
			},
		}
	}

	// an order: find it and hold the purchase for a yes
	if (/\b(buy|order|purchase|get me)\b/u.test(lower) && !isQuestion(text)) {
		const item = restate(text).replace(/^.*?\b(buy|order|purchase|get me)\s+/iu, "").replace(/\s+(for|by|before)\b.*$/iu, "") || "it"
		return {
			_tag: "Errand",
			doing: [`Looking for ${item}`, "Comparing sellers"],
			url: "https://shop.example/search",
			page: { title: `Results for “${item}”`, lines: ["Best match · $48.00 · arrives Thursday", "Cheaper · $41.00 · arrives next week"], highlight: 0 },
			answer: `The best match is $48.00 and arrives Thursday. Order it?`,
			status: "Order ready. Waiting on your OK.",
			card: {
				title: `Order ${item} · $48.00`, tool: "shop.order",
				fields: [{ label: "Arrives", value: "Thursday" }, { label: "Ship to", value: "The office" }, { label: "Pay with", value: "Card ••4417" }],
				choices: [{ id: "order", label: "Order", primary: true }, { id: "change", label: "Change", dismiss: true }],
				then: {
					order: { doing: ["Placing the order"], reply: "Ordered. It arrives Thursday.", status: "Ordered. Arrives Thursday." },
					change: { reply: "Want the cheaper one, or something else?", status: "Waiting on your change." },
				},
			},
		}
	}

	// a question: answer it when it's this agent's business; point to the one whose it is otherwise
	if (isQuestion(text)) {
		if (job !== undefined && job.topics.test(text)) {
			return { _tag: "Answer", doing: job.doing, url: job.url, page: job.page, answer: job.answer, status: job.status }
		}
		const owner = others.find((o) => o.job?.topics.test(text) === true)
		if (owner !== undefined) {
			return { _tag: "Answer", doing: [`Checking with ${owner.name}`], answer: `That's ${owner.name}'s job. From their latest: ${owner.job!.answer}`, status: `Asked ${owner.name}.` }
		}
		return { _tag: "Clarify", answer: `I don't have anything on that yet. Where should I look: your email, your calendar, or your files?`, status: "Waiting on where to look." }
	}

	// this agent's own work, asked for in a sentence: do it and report
	if (job !== undefined && job.topics.test(text)) {
		return { _tag: "Answer", doing: job.doing, url: job.url, page: job.page, answer: job.answer, status: job.status }
	}

	return {
		_tag: "Clarify",
		answer: `Got it: you'd like me to ${restate(text)}. One question before I start: when do you need it by?`,
		status: "Waiting on one detail.",
	}
}
