import { Command, Component } from "effect/ui"
import { Effect, Schema } from "effect"
import { displayName, type Thread } from "../domain/Mail.ts"
import { fullTime } from "./format.ts"
import { formatCount } from "../../../domain/Format.ts"

// Printing a conversation prints the conversation, not the app around it: the page writes a plain
// document of its messages into a hidden frame and prints that, so the sidebar, the list and the
// toolbar never reach paper, whatever the app's own styles.

const escape = (text: string) => text.replace(/[&<>"]/gu, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" })[c]!)

/** The conversation as a printable HTML document. Pure: the Command only prints it. */
export const printableThread = (thread: Thread, now: string, locale = "en-US") => {
	const people = (list: ReadonlyArray<{ readonly name: string; readonly email: string }>) => list.map((a) => escape(a.name === "" ? a.email : `${a.name} <${a.email}>`)).join(", ")
	const messages = thread.messages.map((m) => `
		<article>
			<p class="meta"><strong>${escape(displayName(m.from))}</strong> &lt;${escape(m.from.email)}&gt;<span>${escape(fullTime(m.at, now, locale))}</span></p>
			<p class="to">To: ${people(m.to)}${m.cc.length > 0 ? `<br>Cc: ${people(m.cc)}` : ""}</p>
			<div class="body">${escape(m.body)}</div>
			${m.attachments.length > 0 ? `<p class="files">Attachments: ${m.attachments.map((a) => escape(a.name)).join(", ")}</p>` : ""}
		</article>`).join("")
	return `<!doctype html><html><head><meta charset="utf-8"><title>${escape(thread.subject)}</title><style>
		body { font: 12pt/1.5 system-ui, sans-serif; color: #111; margin: 2cm; }
		h1 { font-size: 16pt; margin: 0 0 1em; }
		article { border-top: 1px solid #ccc; padding: 1em 0; break-inside: avoid-page; }
		.meta { display: flex; justify-content: space-between; margin: 0; }
		.meta span, .to, .files { color: #555; font-size: 10pt; }
		.to { margin: 0.2em 0 0.8em; overflow-wrap: anywhere; }
		.body { white-space: pre-wrap; overflow-wrap: anywhere; }
	</style></head><body><h1>${escape(thread.subject)}</h1><p class="to">${formatCount(thread.messages.length, "message", "messages", locale)}</p>${messages}</body></html>`
}

/** Prints a document from a hidden frame, then removes the frame. */
export const PrintThread = Command.make("email/PrintThread", { args: { html: Schema.String } }, ({ html }) => Effect.sync(() => {
	const frame = document.createElement("iframe")
	frame.setAttribute("aria-hidden", "true")
	frame.tabIndex = -1
	frame.style.cssText = "position:fixed;inset-inline-end:0;bottom:0;width:0;height:0;border:0"
	document.body.append(frame)
	const doc = frame.contentDocument
	if (doc === null || frame.contentWindow === null) {
		frame.remove()
		return Component.noop
	}
	doc.open()
	doc.write(html)
	doc.close()
	frame.contentWindow.addEventListener("afterprint", () => frame.remove(), { once: true })
	frame.contentWindow.focus()
	frame.contentWindow.print()
	// a browser without afterprint keeps the frame until the next print; tidy it after a minute
	setTimeout(() => frame.remove(), 60_000)
	return Component.noop
}))
