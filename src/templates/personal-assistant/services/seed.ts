import type { Assistant, Entry, Page, PlanItem, Tab, Task, TaskFile, Thread, Workspace } from "../domain/Assistant.ts"

// The sample workspace the in-memory service starts from: Harbor & Pine, seven assistants and the
// tasks they own, one of them mid-run ("Alder Supply says 4410 is paid"), and the plans an assistant
// follows for a new task. Times are minutes before the service starts. Delete this file once your
// backend runs real assistants.

export interface State {
	readonly workspaces: ReadonlyArray<Workspace>
	readonly assistants: ReadonlyArray<Assistant>
	readonly tasks: ReadonlyArray<Task>
	readonly threads: Readonly<Record<string, Thread>>
}

/** One step of a plan, what the assistant says while on it, and the page it opens. */
export interface Step {
	readonly label: string
	readonly working: string
	readonly tab?: Tab
	readonly file?: Omit<TaskFile, "id">
}

/** How an assistant takes on a kind of job. */
export interface Script {
	readonly restate: string
	readonly steps: ReadonlyArray<Step>
	readonly outcome: { readonly title: string; readonly lines: ReadonlyArray<string> }
	readonly ask?: { readonly title: string; readonly tool: string; readonly fields: ReadonlyArray<{ readonly label: string; readonly value: string }>; readonly approve: string }
	/** after approval: the outcome, a reply, and the page that now shows it, brought to the front */
	readonly done: { readonly title: string; readonly lines: ReadonlyArray<string>; readonly reply: string; readonly tab?: Tab }
}

const mail = (open: Extract<Page, { _tag: "Mail" }>["open"], others: ReadonlyArray<{ from: string; subject: string; preview: string; date: string }>): Page => ({
	_tag: "Mail", folder: "Inbox", open,
	messages: [{ id: "open", from: open.from, subject: open.subject, preview: open.body[0] ?? "", date: open.date.split(",")[0] ?? "" }, ...others.map((m, i) => ({ id: `m${i}`, ...m }))],
})

export const tabs = {
	invoice: {
		id: "invoice", title: "Invoice 4410 · Ledger", url: "https://ledger.harborpine.example/invoices/4410", mark: { letter: "L", tone: "indigo" },
		page: { _tag: "Invoice", number: "4410", customer: "Alder Supply Co.", status: "Overdue · 18 days", tone: "overdue", issued: "Oct 15, 2026", due: "Nov 14, 2026",
			lines: [{ label: "Packaging film, 40 rolls", amount: "$1,480.00" }, { label: "Delivery", amount: "$440.00" }], total: "$1,920.00" },
	},
	remittance: {
		id: "remittance", title: "Remittance advice — 4410", url: "https://mail.harborpine.example/inbox/remittance-4410", mark: { letter: "M", tone: "blue" },
		page: mail({
			subject: "Remittance advice — invoice 4410", from: "Priya Anand", address: "Accounts Payable, Alder Supply Co. · To: ar@harborpine.example",
			date: "Mon Nov 16, 2026, 4:12 PM", attachment: "remittance-4410.pdf · 96 KB",
			body: ["Hi, we paid invoice 4410 on 16 November by bank transfer. Details below, let me know if anything looks wrong.", "Thanks,", "Priya"],
			table: [{ label: "Amount", value: "$1,920.00" }, { label: "Sent", value: "16 November 2026" }, { label: "Our reference", value: "INV 4410" }, { label: "From", value: "Alder Supply Co." }],
		}, [
			{ from: "Priya Anand", subject: "Re: Statement of account", preview: "Thanks, that all looks right to me.", date: "Nov 14" },
			{ from: "Kestrel Foods", subject: "PO 44710 — updated", preview: "Please find the revised purchase order attached.", date: "Nov 12" },
		]),
	},
	bank: {
		id: "bank", title: "Transactions · Operating", url: "https://bank.example/accounts/operating/transactions", mark: { letter: "B", tone: "green" },
		page: { _tag: "Bank", account: "Operating ••4417", rows: [
			{ id: "b1", date: "Nov 18", text: "Kestrel Foods · ACH", amount: "+$3,210.00" },
			{ id: "b2", date: "Nov 17", text: "ALDER SUPPLY CO / REF 4410", amount: "+$1,895.00", lit: true },
			{ id: "b3", date: "Nov 17", text: "Marlow Freight", amount: "−$1,240.00" },
			{ id: "b4", date: "Nov 16", text: "Payroll · November 1", amount: "−$18,402.11" },
		] },
	},
} as const satisfies Record<string, Tab>

/** The plan for invoice 4410, which the sample task is halfway through. */
export const alderScript: Script = {
	restate: "I'll check the invoice, then what Alder says they sent, then whether the money ever arrived.",
	steps: [
		{ label: "Open invoice 4410", working: "Opening invoice 4410", tab: tabs.invoice },
		{ label: "Read what Alder sent", working: "Reading what Alder sent", tab: tabs.remittance, file: { name: "remittance-4410.pdf", size: 98_304, source: "From Priya Anand's email" } },
		{ label: "Look for the money", working: "Looking for the money", tab: tabs.bank, file: { name: "operating-november.csv", size: 12_800, source: "Downloaded from the bank" } },
		{ label: "Match it to the invoice", working: "Matching it to the invoice", tab: tabs.invoice },
	],
	outcome: { title: "Found it. Alder paid on Nov 17.", lines: ["$1,895.00 arrived, $25.00 short of the invoice.", "Their bank kept a $25.00 transfer fee.", "That's why 4410 still shows overdue."] },
	ask: {
		title: "Match the payment and write off the fee", tool: "ledger.payments.match", approve: "Approve",
		fields: [
			{ label: "Invoice", value: "4410 · Alder Supply · $1,920.00" },
			{ label: "Payment", value: "Nov 17 · $1,895.00" },
			{ label: "Write off", value: "$25.00 to Bank charges (6120)" },
		],
	},
	done: {
		title: "Alder's payment is matched.", lines: ["Invoice 4410 is paid.", "Bank fee written off.", "The final notice won't go out."], reply: "Done. I've told Priya it's sorted.",
		tab: {
			...tabs.invoice,
			page: {
				...tabs.invoice.page, status: "Paid · Nov 17", tone: "paid",
				lines: [...tabs.invoice.page.lines, { label: "Paid Nov 17 · Alder Supply", amount: "−$1,895.00" }, { label: "Bank fee written off (6120)", amount: "−$25.00" }],
				total: "$0.00",
			},
		},
	},
}

/** An invoice number and the customer a request names: "Chase Kestrel Foods about invoice 4471". */
const invoiceIn = (text: string) => {
	const number = /\b(\d{3,6})\b/u.exec(text)?.[1] ?? "4471"
	const customer = /\b((?:[A-Z][a-z]+)(?:\s(?:[A-Z][a-z]+|&))*)\s+(?:says|paid|owes|about|hasn't|still)/u.exec(text)?.[1]
		?? /\b(?:chase|remind|email)\s+([A-Z][a-z]+(?:\s[A-Z][a-z]+)*)/iu.exec(text)?.[1]
		?? "the customer"
	return { number, customer: customer.replace(/^(Chase|Remind|Email)\s+/u, "") }
}

/** An invoice that isn't the sample one: chase it, or look for a payment the customer says they made. */
const invoiceScript = (text: string): Script => {
	const { number, customer } = invoiceIn(text)
	const first = customer.split(" ")[0]!
	const page: Extract<Page, { _tag: "Invoice" }> = {
		_tag: "Invoice", number, customer, status: "Overdue · 50 days", tone: "overdue", issued: "Oct 3, 2026", due: "Oct 13, 2026",
		lines: [{ label: "Produce boxes, 120", amount: "$2,016.00" }, { label: "Delivery", amount: "$124.00" }], total: "$2,140.00",
	}
	const invoice: Tab = { id: "invoice", title: `Invoice ${number} · Ledger`, url: `https://ledger.harborpine.example/invoices/${number}`, mark: { letter: "L", tone: "indigo" }, page }
	const paid = /\bpaid\b/iu.test(text)
	if (paid) {
		return {
			restate: `I'll open invoice ${number}, look for ${first}'s payment in the bank, and match it if it's there.`,
			steps: [
				{ label: `Open invoice ${number}`, working: `Opening invoice ${number}`, tab: invoice },
				{ label: "Look for the money", working: "Looking for the money", tab: { ...tabs.bank, page: { _tag: "Bank", account: "Operating ••4417", rows: [
					{ id: "k1", date: "Nov 24", text: `${customer.toUpperCase()} / REF ${number}`, amount: "+$2,140.00", lit: true },
					...tabs.bank.page.rows.map((row) => ({ ...row, lit: false })),
				] } } },
				{ label: "Match it to the invoice", working: "Matching it to the invoice", tab: invoice },
			],
			outcome: { title: `Found it. ${first} paid in full on Nov 24.`, lines: [`$2,140.00 arrived with reference ${number}.`, "It wasn't matched because the reference was in the memo line."] },
			ask: { title: `Match the payment to invoice ${number}`, tool: "ledger.payments.match", approve: "Approve", fields: [{ label: "Invoice", value: `${number} · ${customer} · $2,140.00` }, { label: "Payment", value: "Nov 24 · $2,140.00" }] },
			done: {
				title: `Invoice ${number} is paid.`, lines: ["Matched to the Nov 24 payment.", "No reminder will go out."], reply: "",
				tab: { ...invoice, page: { ...page, status: "Paid · Nov 24", tone: "paid", lines: [...page.lines, { label: `Paid Nov 24 · ${customer}`, amount: "−$2,140.00" }], total: "$0.00" } },
			},
		}
	}
	return {
		restate: `I'll check invoice ${number}, read what ${first} last said, and draft a polite reminder for you to send.`,
		steps: [
			{ label: `Open invoice ${number}`, working: `Opening invoice ${number}`, tab: invoice },
			{ label: `Read ${first}'s last emails`, working: `Reading ${first}'s last emails`, tab: note("thread", `${customer} · email`, "https://mail.harborpine.example/search", "M", "blue", [`Oct 20 · ${first}: "We'll pay this with the next run."`, "No reply since."]) },
			{ label: "Draft a reminder", working: "Drafting the reminder", file: { name: `reminder-${number}.pdf`, size: 44_000, source: "Drafted for you" } },
		],
		outcome: { title: `Invoice ${number} is 50 days overdue.`, lines: [`${first} promised payment on Oct 20 and hasn't written since.`, "The reminder is drafted with the invoice attached."] },
		ask: { title: `Send ${customer} a reminder about ${number}`, tool: "mail.send", approve: "Send", fields: [{ label: "To", value: `accounts@${customer.toLowerCase().replace(/[^a-z]+/gu, "")}.example` }, { label: "Attach", value: `Invoice ${number} · $2,140.00` }] },
		done: { title: "Reminder sent.", lines: [`I'll check for ${first}'s payment on Monday.`], reply: "" },
	}
}

const note = (id: string, title: string, url: string, letter: string, tone: Tab["mark"]["tone"], lines: ReadonlyArray<string>): Tab =>
	({ id, title, url, mark: { letter, tone }, page: { _tag: "Note", title, lines } })

/** The plan for a new task, from what it asks. */
export const scriptFor = (assistant: string, text: string): Script => {
	const lower = text.toLowerCase()
	if (/insurance|renew|policy/u.test(lower)) {
		return {
			restate: "I'll find your current policy, get three quotes, and bring you the best one.",
			steps: [
				{ label: "Find the current policy", working: "Finding your policy", tab: note("policy", "Policy HP-20931", "https://insure.example/policies/hp-20931", "I", "orange", ["Renews Dec 14", "Premium $1,296 a year", "Two drivers"]) },
				{ label: "Compare three quotes", working: "Comparing quotes", tab: note("quotes", "Quotes", "https://compare.example/auto", "C", "purple", ["Harbor Mutual · $1,212", "Northpoint · $1,260", "Current insurer · $1,296"]) },
				{ label: "Pick the best one", working: "Checking the cover matches", file: { name: "quote-harbor-mutual.pdf", size: 210_000, source: "From Harbor Mutual" } },
			],
			outcome: { title: "Harbor Mutual is $84 a year cheaper.", lines: ["Same cover and the same excess.", "Starts the day your policy ends."] },
			ask: { title: "Renew with Harbor Mutual", tool: "insurance.purchase", approve: "Approve", fields: [{ label: "Premium", value: "$1,212 a year" }, { label: "Starts", value: "Dec 14, 2026" }, { label: "Pay from", value: "Card ••4417" }] },
			done: { title: "Renewed with Harbor Mutual.", lines: ["Cover starts Dec 14.", "I'll cancel the old policy on Dec 13."], reply: "Done. The documents are in Files." },
		}
	}
	if (/\b(4410|alder)\b/u.test(lower)) return alderScript
	if (/invoice|paid|payment|overdue|remittance|chase/u.test(lower)) return invoiceScript(text)
	// anything else: restate it, gather what it needs, and ask before acting
	const ask = text.trim().replace(/[.!?\s]+$/u, "")
	const job = ask.charAt(0).toLowerCase() + ask.slice(1)
	return {
		restate: assistant === "email" ? "I'll read the threads, answer what I can, and draft the rest for you." : `I'll ${job.replace(/^(please|can you|could you)\s+/iu, "")}, and show you what I find before anything goes out.`,
		steps: [
			{ label: "Read what you sent", working: "Reading your request" },
			{ label: "Find what's needed", working: "Looking it up", tab: note("notes", "Notes", "https://notes.harborpine.example/new", "N", "gray", [ask]) },
			{ label: "Put it together", working: "Putting it together" },
		],
		outcome: { title: `Ready: ${titleFor(text).toLowerCase()}.`, lines: ["My notes are in the browser.", "Tell me what to change, or say go."] },
		done: { title: "Done.", lines: [], reply: "" },
	}
}

/** A task's title from the request that started it: its first sentence, short. */
export const titleFor = (text: string) => {
	const first = text.trim().split(/(?<=[.?!])\s|\n/u)[0]!.replace(/[.?!]+$/u, "").trim()
	const title = first.charAt(0).toUpperCase() + first.slice(1)
	return title.length > 48 ? `${title.slice(0, 47).trimEnd()}…` : title
}

const plan = (labels: ReadonlyArray<string>, at: number): ReadonlyArray<PlanItem> =>
	labels.map((label, i) => ({ id: `p${i}`, label, status: i < at ? "done" : i === at ? "in-progress" : "not-started" }))

/** The sample state, with every time `ago` minutes before `now` (epoch milliseconds). */
export const seed = (now: number): State => {
	const at = (minutes: number) => new Date(now - minutes * 60_000).toISOString()
	const assistants: ReadonlyArray<Assistant> = [
		{ id: "main", workspace: "harbor", name: "Main Assistant", persona: { shape: "circle", color: "purple" }, starred: true },
		{ id: "accounts", workspace: "harbor", name: "Accounts", persona: { shape: "hexagon", color: "teal" }, starred: true },
		{ id: "purchasing", workspace: "harbor", name: "Purchasing", persona: { shape: "square", color: "amber" }, starred: false },
		{ id: "email", workspace: "harbor", name: "Email", persona: { shape: "drop", color: "blue" }, starred: false },
		{ id: "reports", workspace: "harbor", name: "Reports", persona: { shape: "pill", color: "green" }, starred: false },
		{ id: "payroll", workspace: "harbor", name: "Payroll", persona: { shape: "cloud", color: "orange" }, starred: false },
		{ id: "personal", workspace: "harbor", name: "Personal", persona: { shape: "blob", color: "pink" }, starred: false },
	]
	const task = (id: string, assistant: string, title: string, ago: number, extra: Partial<Task> = {}): Task =>
		({ id, assistant, title, at: at(ago), unread: false, routine: false, flagged: false, state: "done", ...extra })
	const tasks: ReadonlyArray<Task> = [
		task("board-numbers", "main", "Pull last month's numbers for the board", 60 * 24 * 4),
		task("alder-4410", "accounts", "Alder Supply says 4410 is paid", 1, { unread: true, state: "working", flagged: true }),
		task("overdues", "accounts", "Chase the 45-day overdues", 60, { routine: true }),
		task("statements", "accounts", "Send November statements", 180),
		task("freight", "purchasing", "Match the freight invoices", 120),
		task("packaging", "purchasing", "Renew the packaging contract", 60 * 24 * 2),
		task("customer-threads", "email", "Clear the customer threads", 20, { unread: true }),
		task("cash-collected", "reports", "Cash collected — November", 60 * 24, { routine: true }),
		task("overtime", "payroll", "Check the overtime hours", 60 * 24 * 3),
		task("car-insurance", "personal", "Renew the car insurance", 60 * 24 * 7),
	]
	const finished = (id: string, ago: number, ask: string, restate: string, steps: ReadonlyArray<string>, outcome: string, lines: ReadonlyArray<string>, files: ReadonlyArray<TaskFile> = []): Thread => ({
		task: id, running: false, active: null, tabs: [], files,
		entries: [
			{ _tag: "Person", id: `${id}-1`, at: at(ago + 6), text: ask },
			{ _tag: "Plan", id: `${id}-2`, at: at(ago + 5), text: restate, items: plan(steps, steps.length) },
			{ _tag: "Outcome", id: `${id}-3`, at: at(ago), title: outcome, lines },
		],
	})
	const alder: Thread = {
		task: "alder-4410", running: true, active: "remittance",
		tabs: [tabs.invoice, tabs.remittance],
		files: [{ id: "f-remit", name: "remittance-4410.pdf", size: 98_304, source: "From Priya Anand's email" }],
		entries: [
			{ _tag: "Person", id: "a1", at: at(4), text: "alder supply says they paid 4410 weeks ago but it still shows overdue?? final notice goes out friday, can you figure out what happened" },
			{ _tag: "Plan", id: "a2", at: at(4), text: alderScript.restate, items: plan(alderScript.steps.map((s) => s.label), 2), working: "Looking for the money" },
		] satisfies ReadonlyArray<Entry>,
	}
	return {
		workspaces: [{ id: "harbor", name: "Harbor & Pine" }, { id: "ridge", name: "Ridge Studio" }],
		assistants,
		tasks,
		threads: {
			"alder-4410": alder,
			"board-numbers": finished("board-numbers", 60 * 24 * 4, "Pull last month's numbers for the board deck.", "I'll pull October's revenue, cash and margin, and lay them out for the deck.",
				["Export October from the ledger", "Work out the margin", "Lay out the board table"], "October is ready for the deck.", ["Revenue $412,800, up 6%.", "Cash on hand $1.28M.", "Gross margin 41%."],
				[{ id: "f-board", name: "Board numbers — October.xlsx", size: 48_200, source: "Made from the ledger" }]),
			overdues: finished("overdues", 60, "Chase anything 45 days overdue. Polite first notice.", "I'll find every invoice 45 days overdue and send each customer a polite first notice.",
				["Find invoices 45 days overdue", "Draft the notices", "Send them"], "Sent 3 first notices.", ["Kestrel Foods · $2,140.00", "Marlow Freight · $860.00", "Birch & Co · $415.50"]),
			statements: finished("statements", 180, "Send everyone their November statement.", "I'll make each customer's November statement and email it to their accounts contact.",
				["Make the statements", "Check the balances", "Email each customer"], "Sent 24 statements.", ["2 bounced. I'll retry tomorrow."]),
			freight: finished("freight", 120, "Match the freight invoices to the deliveries.", "I'll match each freight invoice to its delivery note and flag any that don't line up.",
				["Collect the freight invoices", "Match them to deliveries", "Flag the gaps"], "11 of 12 match.", ["Marlow Freight 7731 bills one pallet twice."]),
			packaging: finished("packaging", 60 * 24 * 2, "The packaging contract ends next month. Renew it.", "I'll check the current terms, ask for a renewal quote, and compare it.",
				["Read the current contract", "Ask for a renewal quote", "Compare the terms"], "Renewal quote is 3% higher.", ["Same volumes and terms.", "Waiting on your OK to sign."]),
			"customer-threads": finished("customer-threads", 20, "Clear the customer threads from this week.", "I'll read the threads, answer what I can, and draft the rest for you.",
				["Read this week's threads", "Answer the simple ones", "Draft the rest"], "Answered 9, drafted 2.", ["The drafts need your eye: Kestrel's credit and Birch's refund."]),
			"cash-collected": finished("cash-collected", 60 * 24, "Every month: cash collected by customer.", "I'll total cash collected by customer for the month and send the report.",
				["Export receipts", "Total by customer", "Send the report"], "November so far: $184,220.", ["Kestrel Foods paid the most: $41,300."]),
			overtime: finished("overtime", 60 * 24 * 3, "Check this period's overtime before payroll closes.", "I'll pull this period's hours, flag overtime, and check it against approvals.",
				["Pull the timesheets", "Flag overtime", "Check approvals"], "38 overtime hours, all approved.", ["Most is the warehouse's Saturday shift."]),
			"car-insurance": finished("car-insurance", 60 * 24 * 7, "My car insurance renews soon. Find something cheaper.", scriptFor("personal", "insurance").restate,
				["Find the current policy", "Compare three quotes", "Pick the best one"], "Renewed with Harbor Mutual.", ["$84 a year cheaper, same cover."],
				[{ id: "f-quote", name: "quote-harbor-mutual.pdf", size: 210_000, source: "From Harbor Mutual" }]),
		},
	}
}
