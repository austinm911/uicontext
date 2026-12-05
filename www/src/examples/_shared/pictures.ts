// Pictures drawn inline, so examples need no image files: a sky, a sun and two hills in a palette,
// at the photo's own width and height.

const palettes = [
	["#fde68a", "#f97316", "#7c2d12", "#431407"],
	["#bae6fd", "#38bdf8", "#0f766e", "#134e4a"],
	["#e9d5ff", "#a855f7", "#4c1d95", "#2e1065"],
	["#fecdd3", "#fb7185", "#9f1239", "#4c0519"],
	["#d9f99d", "#84cc16", "#365314", "#1a2e05"],
	["#e2e8f0", "#94a3b8", "#334155", "#0f172a"],
] as const

/** A landscape picture `width` × `height`, in palette `tone` (0–5). */
export const picture = (width: number, height: number, tone: number) => {
	const [sky, sun, near, far] = palettes[tone % palettes.length]!
	const w = width
	const h = height
	return `data:image/svg+xml,${encodeURIComponent(
		`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice"><rect width="${w}" height="${h}" fill="${sky}"/><circle cx="${w * 0.7}" cy="${h * 0.35}" r="${Math.min(w, h) * 0.14}" fill="${sun}"/><path d="M0 ${h * 0.72} Q${w * 0.3} ${h * 0.5} ${w * 0.6} ${h * 0.7} T${w} ${h * 0.62} V${h} H0Z" fill="${far}" fill-opacity="0.55"/><path d="M0 ${h * 0.86} Q${w * 0.4} ${h * 0.7} ${w} ${h * 0.84} V${h} H0Z" fill="${near}"/></svg>`,
	)}`
}
