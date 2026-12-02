// Numbers, counts, names and file names as people read them. Every component formats through these,
// so "1,284 members", "1 member" and "CM" come out the same everywhere.

const numberFormats = new Map<string, Intl.NumberFormat>()
const english = new Intl.PluralRules("en")

/** A number in the reader's `locale`: `1284` reads "1,284". Anything that isn't a finite number reads "—". */
export const formatNumber = (n: number, locale?: string): string => {
	if (!Number.isFinite(n)) return "—"
	const key = locale ?? ""
	let format = numberFormats.get(key)
	if (format === undefined) {
		format = new Intl.NumberFormat(locale)
		numberFormats.set(key, format)
	}
	return format.format(n)
}

/**
 * A count and the noun that agrees with it: `formatCount(1284, "member")` reads "1,284 members",
 * `formatCount(1, "reply", "replies")` reads "1 reply". The number follows `locale`; the nouns are
 * the caller's words, so they agree by English rules.
 */
export const formatCount = (n: number, one: string, other = `${one}s`, locale?: string): string =>
	`${formatNumber(n, locale)} ${english.select(n) === "one" ? one : other}`

// Suffixes that aren't a surname: "Christopher Montgomery III" is CM, not CI.
const SUFFIXES = new Set(["jr", "sr", "ii", "iii", "iv", "v", "phd", "md", "esq"])
const graphemes = typeof Intl.Segmenter === "function" ? new Intl.Segmenter(undefined, { granularity: "grapheme" }) : undefined

/** The first user-perceived character: a whole emoji or accented letter, never half of one. */
const firstGrapheme = (word: string) => {
	if (graphemes === undefined) return Array.from(word)[0] ?? ""
	for (const { segment } of graphemes.segment(word)) return segment
	return ""
}

/**
 * Up to two initials: the first and last names, skipping suffixes (Jr, III) and words that start
 * with no letter (an emoji). "Aleksandra Wiśniewska-Kowalczyk" is AW, "dana" is D, "王秀英" is 王.
 */
export const initials = (name: string): string => {
	const words = name
		.trim()
		.split(/\s+/u)
		.filter((w) => w !== "" && !SUFFIXES.has(w.toLowerCase().replaceAll(/[.,]/gu, "")))
	const lettered = words.filter((w) => /^\p{L}/u.test(firstGrapheme(w)))
	const picked = lettered.length === 0 ? words.slice(0, 1) : lettered.length === 1 ? lettered : [lettered[0]!, lettered.at(-1)!]
	return picked.map((w) => firstGrapheme(w).toLocaleUpperCase()).join("")
}

/**
 * Shortens `text` to `max` characters by cutting from the middle, keeping a file's extension:
 * "Q3 Board Deck — FINAL (revised) v12.pdf" keeps "v12.pdf" in view. Short text is unchanged.
 */
export const middleTruncate = (text: string, max: number): string => {
	const chars = Array.from(text)
	if (chars.length <= max) return text
	const dot = text.lastIndexOf(".")
	const extension = dot > 0 && text.length - dot <= 8 ? Array.from(text.slice(dot)).length : 0
	const tail = Math.max(extension + 4, Math.floor((max - 1) / 3))
	const head = Math.max(1, max - 1 - tail)
	return `${chars.slice(0, head).join("").trimEnd()}…${chars.slice(chars.length - tail).join("").trimStart()}`
}
