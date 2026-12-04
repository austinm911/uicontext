// A still of an app's first screen: the server's HTML of the app, less what the frame doesn't show.
// The renderer's own markup is well formed, so a loose tokenizer reads it.

/** Rows of a long list or table past this many are below the frame. */
const ROWS = 14
/** Children of one element past this many are off the frame too. */
const CHILDREN = 40
const VOID = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"])
/** What a picture doesn't need: names, descriptions and links for people and tools using the live app. */
const DROPPED_ATTRIBUTES = new Set([
	"aria-label", "aria-labelledby", "aria-describedby", "aria-controls", "aria-roledescription", "aria-keyshortcuts",
	"aria-live", "aria-atomic", "aria-rowindex", "aria-colindex", "aria-rowcount", "aria-colcount", "aria-level",
	"aria-posinset", "aria-setsize", "aria-owns", "aria-activedescendant", "aria-multiselectable", "aria-orientation",
	"aria-busy", "aria-readonly", "aria-sort", "tabindex", "title", "for", "name", "autocomplete", "anchor",
	"aria-hidden", "role", "popovertarget", "popovertargetaction", "scope", "headers",
	"data-key", "data-index", "data-virtual-list-item", "data-virtual-list-viewport",
])
const isRow = (node: Node) => node.tag === "tr" || attributeOf(node.open, "role")?.[1] === "row"

type Node = { tag: string; name: string; open: string; children: Array<Node | string>; inSvg: boolean }

const attributeOf = (open: string, name: string) => new RegExp(`\\s${name}(?:="([^"]*)")?(?=[\\s>/])`, "u").exec(open)

/** Elements a still leaves out, with all inside them. */
const hidden = (node: Node) => {
	const { tag, open } = node
	if (tag === "template" || tag === "script" || tag === "noscript") return true
	if (tag === "dialog" && attributeOf(open, "open") === null) return true
	if (attributeOf(open, "hidden") !== null) return true
	// a closed popup; a sidebar is a popover too, a drawer on a phone, that CSS shows on a wide screen
	if (attributeOf(open, "popover") !== null) return tag !== "aside" && tag !== "nav" && attributeOf(open, "data-shell-region") === null
	if (attributeOf(open, "role")?.[1] === "tooltip") return true
	// a hint read as a description, shown only on focus or hover
	if (attributeOf(open, "aria-hidden")?.[1] === "true" && attributeOf(open, "id") !== null && tag === "span") return true
	const index = attributeOf(open, "data-index")?.[1]
	return index !== undefined && Number(index) >= ROWS
}

const trimmed = (node: Node) =>
	node.open.replace(/\s([a-z][a-z0-9:-]*)(?:="[^"]*")?(?=[\s>/])/gu, (whole, name: string) => {
		if (name === "id" || name === "href") return node.inSvg ? whole : ""
		return DROPPED_ATTRIBUTES.has(name) ? "" : whole
	})

/** Parses `html` loosely (it's the renderer's own, well formed) and writes back what a still shows. */
export const compact = (html: string): string => {
	const root: Node = { tag: "", name: "", open: "", children: [], inSvg: false }
	const stack: Array<Node> = [root]
	const pattern = /<!--[\s\S]*?-->|<\/([a-zA-Z][a-zA-Z0-9-]*)\s*>|<([a-zA-Z][a-zA-Z0-9-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>|[^<]+/gu
	for (const match of html.matchAll(pattern)) {
		const top = stack[stack.length - 1]!
		const [token, closing, opening] = match
		if (token.startsWith("<!--")) continue
		if (closing !== undefined) {
			const at = stack.findLastIndex((node) => node.tag === closing.toLowerCase())
			if (at > 0) stack.length = at
			continue
		}
		if (opening === undefined) {
			top.children.push(token)
			continue
		}
		const tag = opening.toLowerCase()
		const node: Node = { tag, name: opening, open: token, children: [], inSvg: top.inSvg || tag === "svg" }
		top.children.push(node)
		if (!VOID.has(tag) && !token.endsWith("/>")) stack.push(node)
	}
	const write = (node: Node): string => {
		let kept = 0
		let rows = 0
		let inner = ""
		for (const child of node.children) {
			if (typeof child === "string") {
				inner += child
				continue
			}
			if (hidden(child) || ++kept > CHILDREN || (isRow(child) && ++rows > ROWS)) continue
			inner += write(child)
		}
		if (node.tag === "") return inner
		const open = trimmed(node)
		return VOID.has(node.tag) || node.open.endsWith("/>") ? open : `${open}${inner}</${node.name}>`
	}
	return write(root)
}
