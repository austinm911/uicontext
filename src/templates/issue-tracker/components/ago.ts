import { formatAge } from "../../../domain/Time.ts"

/** "6m ago", "2d ago", or "just now". */
export const ago = (iso: string, now: string) => {
	const age = formatAge(iso, now)
	return age === "now" ? "just now" : /^\d/u.test(age) ? `${age} ago` : age
}
