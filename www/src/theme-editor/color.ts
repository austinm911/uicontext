// Color math for the theme editor: OKLCH, which changes lightness without shifting hue, and the WCAG
// contrast ratio the token set is held to. Pure functions over six-digit hex colors.

export interface Oklch {
	readonly l: number
	readonly c: number
	readonly h: number
}

export const HEX = /^#[0-9a-f]{6}$/u

/** Lowercase six-digit hex, or null: accepts "#ABC", "abc123" and "#abc123". */
export const normalizeHex = (input: string): string | null => {
	const raw = input.trim().toLowerCase().replace(/^#/u, "")
	const full = /^[0-9a-f]{3}$/u.test(raw) ? raw.split("").map((c) => c + c).join("") : raw
	return /^[0-9a-f]{6}$/u.test(full) ? `#${full}` : null
}

const rgbOf = (hex: string): readonly [number, number, number] => {
	const n = Number.parseInt(hex.slice(1, 7), 16)
	return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
const fromLinear = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055)

export const toOklch = (hex: string): Oklch => {
	const [r, g, b] = rgbOf(hex).map(toLinear) as unknown as [number, number, number]
	const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
	const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
	const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
	const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s
	const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s
	const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
	const c = Math.hypot(A, B)
	const h = c < 1e-4 ? 0 : ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360
	return { l: L, c, h }
}

const linearRgb = ({ l: L, c, h }: Oklch): readonly [number, number, number] => {
	const A = c * Math.cos((h * Math.PI) / 180)
	const B = c * Math.sin((h * Math.PI) / 180)
	const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3
	const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3
	const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3
	return [
		4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
		-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
		-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
	]
}

const inGamut = (color: Oklch) => linearRgb(color).every((v) => v >= -1e-4 && v <= 1 + 1e-4)

const hex2 = (v: number) => Math.round(Math.min(1, Math.max(0, fromLinear(Math.min(1, Math.max(0, v))))) * 255).toString(16).padStart(2, "0")

/** The nearest sRGB color: chroma drops until the color fits, so hue and lightness hold. */
export const fromOklch = (color: Oklch): string => {
	const l = Math.min(1, Math.max(0, color.l))
	let c = Math.max(0, color.c)
	if (!inGamut({ l, c, h: color.h })) {
		let lo = 0
		let hi = c
		for (let i = 0; i < 20; i++) {
			const mid = (lo + hi) / 2
			if (inGamut({ l, c: mid, h: color.h })) lo = mid
			else hi = mid
		}
		c = lo
	}
	const [r, g, b] = linearRgb({ l, c, h: color.h })
	return `#${hex2(r)}${hex2(g)}${hex2(b)}`
}

const luminance = (hex: string) => {
	const [r, g, b] = rgbOf(hex).map(toLinear) as unknown as [number, number, number]
	return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** The WCAG 2 contrast ratio of two hex colors, from 1 to 21. */
export const contrast = (a: string, b: string): number => {
	const x = luminance(a)
	const y = luminance(b)
	return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}

/**
 * The color nearest `fg`, in lightness only, that reaches `target` against every background: lighter
 * on dark backgrounds, darker on light ones. `fg` itself when it already does. Null when no lightness
 * can, as for a mid-gray background asking for 7:1.
 */
export const reachContrast = (fg: string, backgrounds: ReadonlyArray<string>, target: number): string | null => {
	const worst = (hex: string) => Math.min(...backgrounds.map((bg) => contrast(hex, bg)))
	if (worst(fg) >= target) return fg
	const start = toOklch(fg)
	const darkBackground = backgrounds.every((bg) => luminance(bg) < 0.18)
	const lightBackground = backgrounds.every((bg) => luminance(bg) >= 0.18)
	const directions: ReadonlyArray<1 | -1> = darkBackground ? [1] : lightBackground ? [-1] : [-1, 1]
	for (const direction of directions) {
		const end = direction === 1 ? 1 : 0
		if (worst(fromOklch({ ...start, l: end })) < target) continue
		let near = start.l
		let far = end
		for (let i = 0; i < 24; i++) {
			const mid = (near + far) / 2
			if (worst(fromOklch({ ...start, l: mid })) >= target) far = mid
			else near = mid
		}
		return fromOklch({ ...start, l: far })
	}
	return null
}

/**
 * The WCAG level a ratio reaches: text needs 4.5 for AA and 7 for AAA; a control's edge or a focus
 * ring needs 3, and has no AAA level.
 */
export const level = (ratio: number, need: number): "AAA" | "AA" | "Fail" =>
	need >= 4.5 ? (ratio >= 7 ? "AAA" : ratio >= 4.5 ? "AA" : "Fail") : ratio >= need ? "AA" : "Fail"

/** Text that reads on `background`: white or near-black. */
export const textOn = (background: string, dark = "#18181b"): string =>
	contrast("#ffffff", background) >= contrast(dark, background) ? "#ffffff" : dark

/** Rounds a ratio down, so "4.5:1" never stands for 4.47. */
export const formatRatio = (ratio: number) => `${(Math.floor(ratio * 10) / 10).toFixed(1)}:1`
