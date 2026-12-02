import { mkdir, writeFile } from "node:fs/promises"
import { chromium } from "playwright"
import { preview } from "vite"
import { catalog } from "./catalog.ts"

// Run after bun run build to refresh the pictures on the components index: each page's live
// example, in light and dark, scaled to a card.
const output = "www/public/thumbs"
const width = 480
const height = 300
// pass slugs to refresh only those: bun scripts/capture-component-thumbs.ts menu sheet
const only = process.argv.slice(2)
const slugs = Object.values(catalog).flatMap((group) => Object.keys(group)).filter((slug) => only.length === 0 || only.includes(slug))
const server = await preview({ configFile: false, root: "www", preview: { host: "127.0.0.1", port: 0 } })

try {
	const address = server.httpServer.address()
	if (address === null || typeof address === "string") throw new Error("The preview needs a local port.")
	const chrome = process.env["CHROME_PATH"]
	const browser = await chromium.launch(chrome ? { executablePath: chrome } : {})
	try {
		await mkdir(output, { recursive: true })
		for (const appearance of ["light", "dark"] as const) {
			const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: appearance, deviceScaleFactor: 2 })
			await context.addInitScript((value) => localStorage.setItem("uicontext-appearance", value), appearance)
			const page = await context.newPage()
			for (const slug of slugs) {
				await page.goto(`http://127.0.0.1:${address.port}/docs/components/${slug}`)
				const stage = page.locator(".example-stage").first()
				await stage.waitFor()
				await page.waitForFunction(() => document.querySelector(".example-stage .preview-wait") === null, null, { timeout: 15_000 }).catch(() => undefined)
				await page.evaluate(() => document.fonts.ready)
				await page.waitForTimeout(300)
				const box = await stage.boundingBox()
				if (box === null) throw new Error(`The ${slug} example is hidden.`)
				// frame the example's content with some room around it, at the card's proportions, inside the stage
				const content = await stage.evaluate((node) => {
					const rects = [...node.querySelectorAll(".example-stage-inner *")].filter((child) => child.childElementCount === 0).map((child) => child.getBoundingClientRect()).filter((r) => r.width > 0 && r.height > 0)
					const left = Math.min(...rects.map((r) => r.left)), top = Math.min(...rects.map((r) => r.top))
					const right = Math.max(...rects.map((r) => r.right)), bottom = Math.max(...rects.map((r) => r.bottom))
					return { x: left + scrollX, y: top + scrollY, width: right - left, height: bottom - top }
				})
				const ratio = width / height
				let w = Math.max(content.width + 96, (content.height + 96) * ratio, 360)
				w = Math.min(w, box.width)
				let h = w / ratio
				if (h > box.height) { h = box.height; w = h * ratio }
				const cx = Math.min(Math.max(content.x + content.width / 2, box.x + w / 2), box.x + box.width - w / 2)
				const cy = content.height + 96 > h ? content.y - 48 + h / 2 : content.y + content.height / 2
				const y = Math.min(Math.max(cy - h / 2, box.y), box.y + box.height - h)
				const clip = { x: cx - w / 2, y, width: w, height: h }
				const png = await page.screenshot({ clip, animations: "disabled" })
				const webp = await page.evaluate(async ({ data, size }) => {
					const image = new Image()
					image.src = `data:image/png;base64,${data}`
					await image.decode()
					const canvas = document.createElement("canvas")
					canvas.width = size.width
					canvas.height = size.height
					const context = canvas.getContext("2d")!
					context.fillStyle = getComputedStyle(document.body).backgroundColor
					context.fillRect(0, 0, size.width, size.height)
					const scale = size.width / image.width
					context.imageSmoothingQuality = "high"
					context.drawImage(image, 0, 0, size.width, image.height * scale)
					return canvas.toDataURL("image/webp", 0.82).split(",")[1]!
				}, { data: png.toString("base64"), size: { width, height } })
				await writeFile(`${output}/${slug}-${appearance}.webp`, Buffer.from(webp, "base64"))
			}
			await context.close()
		}
	} finally {
		await browser.close()
	}
} finally {
	await server.close()
}
