// An example file's text as people copy it: imports point where the registry installs the source.
// Plain functions, so the docs and the MCP index build read examples the same way.

/** An example's text as you'd write it in your app: imports point where the registry installs the source. */
export const displaySource = (source: string) =>
	source
		.replaceAll('"../../../../src/', '"./ui/uicontext/components/')
		// the base stylesheet installs beside the app's entry
		.replaceAll('"../../../../registry/app-setup/base.css"', '"./base.css"')
		.replaceAll('"../../../../registry/', '"./ui/uicontext/')
		.replaceAll('"../_shared/', '"./')
		// the docs' own metadata (title, order) isn't part of the example people copy
		.replace(/\n*^export const example = \{[^}]*\}\n?/mu, "\n")
		.replace(/\n+$/u, "")

/**
 * `usage.ts` as the Usage section shows it: the import lines for the item's files, then the rest of
 * the file, which is the snippet.
 */
export const splitUsage = (text: string): { readonly imports: string; readonly snippet: string } => {
	const source = displaySource(text)
	const statements = /^(?:(?:\/\/[^\n]*|\s*)\n|import\s[^;]*?\sfrom\s+"[^"]+"[^\n]*\n)*/u.exec(source)?.[0] ?? ""
	const imports = [...statements.matchAll(/import\s[^;]*?\sfrom\s+"([^"]+)"[^\n]*/gu)]
	const own = imports.filter((match) => match[1]!.startsWith("./ui/uicontext/"))
	return {
		imports: (own.length > 0 ? own : imports).map((match) => match[0]).join("\n"),
		snippet: source.slice(statements.length).replace(/^\s*\n/u, "").trimEnd(),
	}
}
