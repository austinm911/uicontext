import { describe, expect, it } from "vitest"
import { compact } from "../www/src/landing/compact.ts"

// A card far down the home page shows a still of its app: the app's server HTML, less what its frame
// doesn't show.

describe("an app's still", () => {
	it("keeps what shows and drops popups, hints, names and rows below the frame", () => {
		const rows = Array.from({ length: 30 }, (_, i) => `<div role="row" data-index="${i}" class="r">Row ${i}</div>`).join("")
		const html = [
			`<div class="shell" id="main" aria-label="Issues" tabindex="-1" style="width:1px">`,
			`<button class="b" aria-pressed="true" aria-describedby="h1">Save<span id="h1" aria-hidden="true" class="hint">Locked</span></button>`,
			`<div popover="manual" class="menu"><button>Delete</button></div>`,
			`<aside popover="auto" class="side">Inbox</aside>`,
			`<template><p>later</p></template>`,
			`<svg width="16" viewBox="0 0 16 16"><use href="#icon"></use></svg>`,
			`<input type="checkbox" checked><br>`,
			`<div role="rowgroup">${rows}</div>`,
			`</div>`,
		].join("")
		const still = compact(html)
		expect(still).toContain(`<div class="shell" style="width:1px">`)
		expect(still).toContain(`<button class="b" aria-pressed="true">Save</button>`)
		expect(still).not.toContain("Locked")
		expect(still).not.toContain("Delete")
		expect(still).not.toContain("later")
		expect(still).toContain(`<aside popover="auto" class="side">Inbox</aside>`)
		expect(still).toContain(`<use href="#icon"></use>`)
		expect(still).toContain(`<input type="checkbox" checked><br>`)
		expect(still).toContain("Row 13<")
		expect(still).not.toContain("Row 14<")
		expect(still.match(/<div/gu)?.length).toBe(1 + 1 + 14)
	})
})
