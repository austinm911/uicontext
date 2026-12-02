import type { Screen } from "./Agent.ts"

// The sample computer's screen, drawn as an image: a browser window on the agent's own wallpaper,
// open on the page it's reading, with that line highlighted and its cursor beside it. A real backend
// streams frames from the machine (an MJPEG URL or the latest frame) and this file goes away.

const escape = (text: string) =>
	text.replace(/&/gu, "&amp;").replace(/</gu, "&lt;").replace(/>/gu, "&gt;").replace(/"/gu, "&quot;")

const cut = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 1)}…` : text)

/** The screen as a `data:` URL. */
export const screenImage = (screen: Screen): string => {
	const { page } = screen
	const host = screen.url === undefined ? "" : screen.url.replace(/^https?:\/\//u, "").split("/")[0] ?? ""
	const lit = page.highlight
	const lines = page.lines.slice(0, 6).map((line, index) => {
		const y = 196 + index * 38
		const on = lit === index
		return `${on ? `<rect x="104" y="${y - 25}" width="592" height="36" rx="6" fill="#fef3c7"/>` : ""}`
			+ `<text x="116" y="${y}" font-size="17" fill="${on ? "#78350f" : "#3f3f46"}">${escape(cut(line, 60))}</text>`
	}).join("")
	const cursorY = 196 + (lit ?? 1) * 38 - 6
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" font-family="Inter, system-ui, sans-serif">`
		+ `<defs><linearGradient id="w" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c7d2fe"/><stop offset="0.55" stop-color="#e0e7ff"/><stop offset="1" stop-color="#fde68a"/></linearGradient>`
		+ `<filter id="s" x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx="0" dy="8" stdDeviation="12" flood-opacity="0.18"/></filter></defs>`
		+ `<rect width="800" height="500" fill="url(#w)"/>`
		+ `<g filter="url(#s)"><rect x="60" y="36" width="680" height="430" rx="12" fill="#ffffff"/></g>`
		+ `<rect x="60" y="36" width="680" height="44" rx="12" fill="#f4f4f5"/><rect x="60" y="68" width="680" height="12" fill="#f4f4f5"/>`
		+ `<circle cx="84" cy="58" r="6" fill="#f87171"/><circle cx="104" cy="58" r="6" fill="#fbbf24"/><circle cx="124" cy="58" r="6" fill="#4ade80"/>`
		+ `<rect x="250" y="46" width="300" height="24" rx="12" fill="#ffffff"/>`
		+ `<text x="400" y="63" font-size="13" fill="#52525b" text-anchor="middle">${escape(cut(host, 40))}</text>`
		+ `<text x="104" y="134" font-size="26" font-weight="700" fill="#09090b">${escape(cut(page.title, 44))}</text>`
		+ lines
		+ `<path transform="translate(640 ${cursorY})" d="M0 0v22l6-6 4 10 4-2-4-10h8Z" fill="#111" stroke="#fff" stroke-width="1.5"/>`
		+ `</svg>`
	return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}
