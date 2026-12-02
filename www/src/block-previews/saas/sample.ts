import { Command } from "@effect/ui"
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

/**
 * A preview's state from the page's address, for checking the states a screen has besides the
 * first: `/blocks/reset-password/preview?state=expired`, `?worst` for long names and big lists.
 */
const search = typeof location === "undefined" ? new URLSearchParams() : new URLSearchParams(location.search)
export const previewState = (fallback: string) => search.get("state") ?? fallback
export const worstCase = search.has("worst")

/**
 * A stand-in for the QR picture a server would make: the three corner squares of a real code and a
 * fixed scatter of modules, as an SVG data URL. It doesn't scan.
 */
export const sampleQrCode = (() => {
	const n = 25
	const cells: Array<string> = []
	const finder = (x: number, y: number) => x < 7 && y < 7
	const inFinder = (x: number, y: number) => finder(x, y) || finder(n - 1 - x, y) || finder(x, n - 1 - y)
	let seed = 7
	for (let y = 0; y < n; y++) {
		for (let x = 0; x < n; x++) {
			seed = (seed * 1103515245 + 12345) & 0x7fffffff
			if (!inFinder(x, y) && seed % 100 < 46) cells.push(`M${x} ${y}h1v1h-1z`)
		}
	}
	const ring = (x: number, y: number) => `M${x} ${y}h7v7h-7zM${x + 1} ${y + 1}v5h5v-5zM${x + 2} ${y + 2}h3v3h-3z`
	const d = [...cells, ring(0, 0), ring(n - 7, 0), ring(0, n - 7)].join("")
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges"><path fill="#111" fill-rule="evenodd" d="${d}"/></svg>`
	return `data:image/svg+xml,${encodeURIComponent(svg)}`
})()

export const ignore = (): undefined => undefined
