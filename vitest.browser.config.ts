import stylex from "@stylexjs/unplugin"
import { playwright } from "@vitest/browser-playwright"
import { defineConfig } from "vitest/config"
import { exampleMeta } from "./www/examples.plugin.ts"
import type { BrowserCommand } from "vitest/node"

const chrome = process.env["CHROME_PATH"]

/**
 * A real mouse drag: press on the element `selector` finds in the test's page, move by `dx`, `dy`
 * (in that page's CSS pixels) in a few steps, hold still for `hold` milliseconds, and let go.
 * Playwright finds the element across the test's iframe and its scale.
 */
const dragBy: BrowserCommand<[selector: string, dx: number, dy: number, hold?: number]> = async (context, selector, dx, dy, hold = 0) => {
	const target = context.iframe.locator(selector)
	const box = await target.boundingBox()
	if (box === null) throw new Error(`Nothing to drag at ${selector}.`)
	// CSS pixels inside the test's page are this many outside it
	const scale = box.width / (await target.evaluate((element) => element.getBoundingClientRect().width))
	const x = box.x + box.width / 2
	const y = box.y + box.height / 2
	await context.page.mouse.move(x, y)
	await context.page.mouse.down()
	await context.page.mouse.move(x + (dx * scale) / 2, y + (dy * scale) / 2, { steps: 4 })
	await context.page.mouse.move(x + dx * scale, y + dy * scale, { steps: 4 })
	if (hold > 0) await new Promise((resolve) => setTimeout(resolve, hold))
	await context.page.mouse.up()
}

export default defineConfig({
	plugins: [stylex.vite({ devMode: "full", useCSSLayers: true }), exampleMeta()],
	test: {
		include: ["test/browser/**/*.browser.ts"],
		// browser tests share a CI runner's CPU; give each room before it counts as hung
		testTimeout: 30_000,
		browser: {
			enabled: true,
			headless: true,
			provider: playwright({ launchOptions: chrome ? { executablePath: chrome } : {} }),
			instances: [{ browser: "chromium" }],
			viewport: { width: 1200, height: 800 },
			commands: { dragBy },
		},
	},
})
