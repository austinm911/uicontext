// The pages each browser check loads, so the check and the quality report (scripts/quality.ts) agree
// on what was checked.

/** Every component page and every block and template preview: the accessibility check's pages. */
export const a11yPages = (paths: ReadonlyArray<string>): ReadonlyArray<string> =>
	paths.filter((path) => /^\/docs\/components\/[^/]+$|^\/blocks\/[^/]+\/preview$/u.test(path))

/** This CI job's share of a list, for SHARD=2/3: every third item from the second. The whole list without it. */
export const shard = <T>(items: ReadonlyArray<T>): ReadonlyArray<T> => {
	const match = /^(\d+)\/(\d+)$/u.exec(process.env["SHARD"] ?? "1/1")
	if (match === null) throw new Error(`SHARD is ${process.env["SHARD"]}; write it as 2/3.`)
	const [index, count] = [Number(match[1]), Number(match[2])]
	if (index < 1 || index > count) throw new Error(`SHARD ${index}/${count} is out of range.`)
	return items.filter((_, i) => i % count === index - 1)
}
