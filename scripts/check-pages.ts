// The pages each browser check loads, so the check and the quality report (scripts/quality.ts) agree
// on what was checked.

/** Every component page and every block and template preview: the accessibility check's pages. */
export const a11yPages = (paths: ReadonlyArray<string>): ReadonlyArray<string> =>
	paths.filter((path) => /^\/docs\/components\/[^/]+$|^\/blocks\/[^/]+\/preview$/u.test(path))
