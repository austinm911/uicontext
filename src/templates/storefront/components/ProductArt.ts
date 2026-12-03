import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { sx, type Style } from "../../../Sx.ts"
import { swatch } from "../domain/Shop.ts"
import type { Kind, Media } from "../domain/Store.ts"

// The sample's product pictures: a flat illustration of each kind in the chosen color, drawn as SVG
// so the shop ships no photos and no image ever loads late. Every picture is 4:5 and fills its box,
// so cards, the gallery and the bag never shift as they appear. Four views stand in for a photo set:
// the front, a close detail, an angle and a flat lay. With uploaded media, `ProductImage` shows the
// merchant's pictures instead.

export type ArtView = "front" | "detail" | "angle" | "flat"
export const artViews: ReadonlyArray<ArtView> = ["front", "detail", "angle", "flat"]

const hex = (value: string) => {
	const n = Number.parseInt(value.slice(1), 16)
	return [(n >> 16) & 255, (n >> 8) & 255, n & 255] as const
}
const toHex = (rgb: ReadonlyArray<number>) => `#${rgb.map((c) => Math.round(Math.max(0, Math.min(255, c))).toString(16).padStart(2, "0")).join("")}`
/** `a` moved toward `b` by `t`. */
export const mix = (a: string, b: string, t: number) => {
	const x = hex(a)
	const y = hex(b)
	return toHex(x.map((c, i) => c + (y[i]! - c) * t))
}
const luminance = (value: string) => {
	const [r, g, b] = hex(value)
	return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255
}

const paper = "#f3efe7"

/** The color behind a product: its own color, faded far toward paper. */
export const backdrop = (color: string | null, view: ArtView = "front") => {
	const base = swatch(color)
	return view === "flat" ? mix(base, "#d9d2c4", 0.72) : mix(base, paper, luminance(base) > 0.75 ? 0.55 : 0.84)
}

interface Ink { readonly fill: string; readonly dark: string; readonly deep: string; readonly light: string; readonly line: string }
const inkOf = (color: string | null): Ink => {
	const fill = swatch(color)
	const bright = luminance(fill) > 0.6
	return { fill, dark: mix(fill, "#000000", 0.14), deep: mix(fill, "#000000", 0.28), light: mix(fill, "#ffffff", 0.22), line: bright ? mix(fill, "#000000", 0.32) : mix(fill, "#000000", 0.42) }
}

type H<M> = Pick<Html.H<M>, "svg" | "path" | "rect" | "circle" | "ellipse" | "g" | "line" | "defs" | "pattern">

const shapes = <M>(h: H<M>, kind: Kind, ink: Ink) => {
	const p = (d: string, fill: string, extra: Record<string, string> = {}) => h.path.attrs({ d, fill, ...extra })
	const stroke = (d: string, color: string, width = 3) => h.path.attrs({ d, fill: "none", stroke: color, "stroke-width": String(width), "stroke-linecap": "round", "stroke-linejoin": "round" })
	switch (kind) {
		case "tee":
			return [
				p("M128 150 L168 128 Q200 150 232 128 L272 150 L330 202 L298 238 L272 218 L272 392 Q200 400 128 392 L128 218 L102 238 L70 202 Z", ink.fill),
				p("M128 218 L128 392 Q150 395 168 396 L160 220 Z", ink.dark, { opacity: "0.35" }),
				p("M70 202 L102 238 L128 218 L128 176 Z", ink.dark, { opacity: "0.45" }),
				p("M330 202 L298 238 L272 218 L272 176 Z", ink.dark, { opacity: "0.25" }),
				stroke("M168 128 Q200 166 232 128", ink.line, 4),
				stroke("M174 131 Q200 158 226 131", ink.deep, 2),
				stroke("M132 382 Q200 390 268 382", ink.dark, 2),
			]
		case "sweater":
			return [
				p("M126 148 L168 126 Q200 146 232 126 L274 148 L318 192 L336 364 L302 370 L284 236 L282 392 Q200 400 118 392 L116 236 L98 370 L64 364 L82 192 Z", ink.fill),
				p("M118 366 Q200 374 282 366 L282 392 Q200 400 118 392 Z", ink.dark),
				p("M64 364 L98 370 L96 352 L66 346 Z", ink.dark),
				p("M336 364 L302 370 L304 352 L334 346 Z", ink.dark),
				p("M82 192 L116 236 L118 366 L126 150 Z", ink.dark, { opacity: "0.3" }),
				stroke("M168 126 Q200 160 232 126", ink.deep, 7),
				...[150, 175, 200, 225, 250].map((x) => stroke(`M${x} 370 L${x} 392`, ink.deep, 1.5)),
			]
		case "beanie":
			return [
				p("M128 300 Q124 158 200 150 Q276 158 272 300 Z", ink.fill),
				p("M128 300 Q124 170 200 150 Q150 180 150 300 Z", ink.dark, { opacity: "0.3" }),
				h.rect.attrs({ x: "112", y: "282", width: "176", height: "70", rx: "14", fill: ink.dark }),
				...[130, 150, 170, 190, 210, 230, 250, 270].map((x) => stroke(`M${x} 290 L${x} 344`, ink.deep, 3)),
				...[170, 200, 230].map((x) => stroke(`M${x} 170 Q${x - 6} 230 ${x} 282`, ink.dark, 2)),
			]
		case "cap":
			return [
				p("M112 292 Q110 178 200 168 Q290 178 288 292 Z", ink.fill),
				p("M112 292 Q110 190 200 168 Q160 200 158 292 Z", ink.dark, { opacity: "0.28" }),
				p("M98 292 Q200 330 332 300 Q346 322 306 334 Q200 350 92 308 Z", ink.dark),
				stroke("M200 170 L200 292", ink.deep, 2),
				stroke("M200 170 Q150 200 140 292", ink.deep, 1.5),
				stroke("M200 170 Q250 200 260 292", ink.deep, 1.5),
				h.circle.attrs({ cx: "200", cy: "168", r: "8", fill: ink.deep }),
			]
		case "tote":
			return [
				stroke("M152 208 Q152 104 186 104 Q206 104 206 208", ink.dark, 12),
				stroke("M194 208 Q194 104 228 104 Q248 104 248 208", ink.dark, 12),
				p("M116 204 L284 204 L296 404 L104 404 Z", ink.fill),
				p("M116 204 L150 204 L140 404 L104 404 Z", ink.dark, { opacity: "0.28" }),
				p("M116 204 L284 204 L285 222 L115 222 Z", ink.dark, { opacity: "0.45" }),
				stroke("M110 392 L290 392", ink.dark, 2),
			]
		case "backpack":
			return [
				stroke("M170 146 Q170 104 200 104 Q230 104 230 146", ink.deep, 10),
				h.rect.attrs({ x: "122", y: "136", width: "156", height: "276", rx: "44", fill: ink.fill }),
				p("M122 180 Q122 136 166 136 L180 136 L170 412 L166 412 Q122 412 122 368 Z", ink.dark, { opacity: "0.28" }),
				p("M122 196 Q200 228 278 196 L278 176 Q278 136 234 136 L166 136 Q122 136 122 176 Z", ink.dark),
				h.rect.attrs({ x: "146", y: "282", width: "108", height: "104", rx: "20", fill: ink.dark }),
				stroke("M156 300 L244 300", ink.deep, 3),
				h.rect.attrs({ x: "192", y: "206", width: "16", height: "40", rx: "6", fill: ink.deep }),
			]
		case "mug":
			return [
				stroke("M262 228 Q322 228 318 286 Q314 338 262 334", ink.dark, 18),
				p("M128 196 L272 196 L268 356 Q266 380 240 380 L160 380 Q134 380 132 356 Z", ink.fill),
				p("M128 196 L160 196 L162 380 Q134 380 132 356 Z", ink.dark, { opacity: "0.3" }),
				h.ellipse.attrs({ cx: "200", cy: "196", rx: "72", ry: "14", fill: ink.light }),
				h.ellipse.attrs({ cx: "200", cy: "198", rx: "62", ry: "9", fill: ink.deep, opacity: "0.6" }),
			]
		case "bottle":
			return [
				h.rect.attrs({ x: "168", y: "88", width: "64", height: "40", rx: "10", fill: ink.deep }),
				h.rect.attrs({ x: "178", y: "124", width: "44", height: "26", fill: ink.dark }),
				h.rect.attrs({ x: "152", y: "146", width: "96", height: "270", rx: "34", fill: ink.fill }),
				p("M152 180 Q152 146 186 146 L188 146 L182 416 Q152 412 152 382 Z", ink.dark, { opacity: "0.28" }),
				h.rect.attrs({ x: "212", y: "176", width: "10", height: "200", rx: "5", fill: ink.light, opacity: "0.55" }),
			]
		case "candle":
			return [
				stroke("M200 192 L200 206", "#3a332b", 3),
				p("M200 160 Q214 178 200 192 Q186 178 200 160 Z", "#e9a23b"),
				p("M200 170 Q207 180 200 189 Q193 180 200 170 Z", "#fbe3a6"),
				p("M130 214 L270 214 L266 384 Q264 400 244 400 L156 400 Q136 400 134 384 Z", ink.fill),
				p("M130 214 L162 214 L160 400 L156 400 Q136 400 134 384 Z", ink.dark, { opacity: "0.3" }),
				h.ellipse.attrs({ cx: "200", cy: "214", rx: "70", ry: "14", fill: "#efe6d2" }),
				h.ellipse.attrs({ cx: "200", cy: "214", rx: "70", ry: "14", fill: "none", stroke: ink.dark, "stroke-width": "4" }),
				h.rect.attrs({ x: "158", y: "282", width: "84", height: "56", rx: "6", fill: "#f6f1e6" }),
				stroke("M174 302 L226 302", "#8c8478", 3),
				stroke("M182 318 L218 318", "#b9b1a3", 2),
			]
		case "vase":
			return [
				p("M176 124 L224 124 L222 168 Q300 226 286 318 Q272 404 200 408 Q128 404 114 318 Q100 226 178 168 Z", ink.fill),
				p("M176 124 L192 124 L192 168 Q130 230 140 318 Q148 392 200 408 Q128 404 114 318 Q100 226 178 168 Z", ink.dark, { opacity: "0.28" }),
				h.ellipse.attrs({ cx: "200", cy: "124", rx: "24", ry: "6", fill: ink.deep }),
				stroke("M246 230 Q270 280 258 340", ink.light, 4),
				stroke("M200 124 Q196 84 214 54", "#5d6a45", 3),
				stroke("M212 64 Q236 52 244 70 Q226 78 212 64 Z", "#5d6a45", 2),
			]
	}
}

const placement: Readonly<Record<ArtView, string>> = {
	front: "translate(0 0)",
	// a close look at the material, above the middle
	detail: "translate(-210 -230) scale(2.05)",
	angle: "rotate(-9 200 260) translate(6 8)",
	flat: "translate(40 50) scale(0.8)",
}

const styles = stylex.create({
	art: { display: "block", inlineSize: "100%", blockSize: "100%" },
	photo: { display: "block", inlineSize: "100%", blockSize: "100%", objectFit: "cover" },
})

export interface ArtOptions {
	readonly kind: Kind
	readonly color: string | null
	readonly view?: ArtView
	/** what the picture shows, for assistive technology; omit when a caption says it */
	readonly label?: string
	readonly style?: Style
}

/** A product's generated picture, 4:5, filling its box. */
export const ProductArt = <M>(h: H<M>, options: ArtOptions) => {
	const view = options.view ?? "front"
	const ink = inkOf(options.color)
	const id = `dots-${options.kind}-${(options.color ?? "x").toLowerCase()}`
	return h.svg.attrs({
		viewBox: "0 0 400 500", preserveAspectRatio: "xMidYMid slice", ...sx(styles.art, options.style),
		...(options.label === undefined ? { "aria-hidden": "true" } : { role: "img", "aria-label": options.label }),
	}).children(
		view === "flat" && h.defs.children(h.pattern.attrs({ id, width: "22", height: "22", patternUnits: "userSpaceOnUse" })
			.children(h.circle.attrs({ cx: "3", cy: "3", r: "1.6", fill: mix(swatch(options.color), "#000000", 0.25), opacity: "0.22" }))),
		h.rect.attrs({ width: "400", height: "500", fill: backdrop(options.color, view) }),
		view === "flat" && h.rect.attrs({ width: "400", height: "500", fill: `url(#${id})` }),
		view !== "flat" && h.ellipse.attrs({ cx: view === "angle" ? "214" : "200", cy: "422", rx: "128", ry: "16", fill: "#000000", opacity: "0.08" }),
		h.g.attrs({ transform: placement[view] }).children(shapes(h, options.kind, ink)),
	)
}

export interface ImageOptions extends ArtOptions {
	/** the merchant's pictures; the first stands for the product */
	readonly media?: ReadonlyArray<Media>
	/** which of the media to show, when there are some */
	readonly index?: number
}

/** The merchant's picture if there is one, else the generated art. */
export const ProductImage = <M>(h: H<M> & Pick<Html.H<M>, "img">, options: ImageOptions) => {
	const media = options.media?.[options.index ?? 0]
	if (media === undefined) return ProductArt(h, options)
	// the box sets the size; width and height give the ratio before the file arrives
	return h.img.attrs({ src: media.url, alt: options.label === undefined ? "" : media.alt || options.label, width: "400", height: "500", loading: "lazy", decoding: "async", ...sx(styles.photo, options.style) })
}
