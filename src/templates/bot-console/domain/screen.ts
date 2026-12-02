import type { Screen } from "./Bot.ts"

// The sample computer's screen, drawn as an image: the page the bot is on, with its title, a few
// lines and the one it's reading highlighted. A real backend streams frames from the machine (an
// MJPEG URL or the latest frame) and this file goes away.

const escape = (text: string) =>
	text.replace(/&/gu, "&amp;").replace(/</gu, "&lt;").replace(/>/gu, "&gt;").replace(/"/gu, "&quot;")

/** The screen as a `data:` URL the computer pane shows. */
export const screenImage = (screen: Screen): string => {
	const { page } = screen
	const host = screen.url === undefined ? "" : screen.url.replace(/^https?:\/\//u, "").split("/")[0] ?? ""
	const lines = page.lines.slice(0, 5).map((line, index) => {
		const y = 158 + index * 40
		const lit = page.highlight === index
		return `${lit ? `<rect x="28" y="${y - 25}" width="584" height="36" rx="6" fill="#fef3c7"/>` : ""}`
			+ `<text x="40" y="${y}" font-size="19" fill="${lit ? "#78350f" : "#3f3f46"}">${escape(line.length > 50 ? `${line.slice(0, 49)}…` : line)}</text>`
	}).join("")
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400" font-family="Inter, system-ui, sans-serif">`
		+ `<rect width="640" height="400" fill="#ffffff"/>`
		+ `<rect width="640" height="44" fill="#f4f4f5"/><rect x="0" y="43" width="640" height="1" fill="#e4e4e7"/>`
		+ `<circle cx="22" cy="22" r="7" fill="#a5b4fc"/><text x="38" y="28" font-size="16" font-weight="600" fill="#18181b">${escape(host)}</text>`
		+ `<text x="40" y="96" font-size="28" font-weight="700" fill="#09090b">${escape(page.title.length > 36 ? `${page.title.slice(0, 35)}…` : page.title)}</text>`
		+ lines
		+ `</svg>`
	return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}
