import { Command } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Effect, Schema } from "effect"
import type { Brand, LegalLinks, Testimonial } from "../../../../src/blocks/saas/AuthFrame.ts"
import type { AuthProvider } from "../../../../src/blocks/saas/form.ts"

// What the app-screen previews share: a made-up product, its legal links, and a stand-in for the
// server that answers a request after a short wait.

export const brand: Brand = { name: "Tidewater", letter: "T", href: "#" }
export const legal: LegalLinks = { terms: "#terms", privacy: "#privacy" }
export const testimonial: Testimonial = {
	quote: "We moved every client project over in a week. Our handoffs went from a day to an hour.",
	name: "Priya Raman",
	role: "Head of Operations, Larkspur Studio",
}
export const providers: ReadonlyArray<AuthProvider> = [
	{ id: "passkey", label: "Continue with a passkey", icon: "passkey" },
	{ id: "sso", label: "Continue with single sign-on", icon: "building" },
]

/** The server's answer to `request`, after `ms`. */
export const Settle = Command.make(
	"BlockPreview/Settle",
	{ args: { request: Schema.String, ms: Schema.Number }, mode: "switch" },
	({ request, ms }) => Effect.sleep(ms).pipe(Effect.as(request)),
)

/** The preview's frame: fills the demo's height so a screen sits where it would on a page. */
export const Fill = <M>(h: Html.H<M>) => h.div.attr("class", "app-block-fill")
