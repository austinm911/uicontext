import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { sx } from "../../../../src/Sx.ts"
import { ThumbnailTile } from "../../../../src/ThumbnailTile.ts"
import { space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	grid: { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 9.5rem), 1fr))", gap: space.md, inlineSize: "100%", margin: 0, padding: 0, listStyle: "none" },
})

// a drawn picture, so the demo needs no image files
const art = (from: string, to: string) =>
	`data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120"><defs><linearGradient id="g" x2="1" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs><rect width="160" height="120" fill="url(#g)"/><circle cx="118" cy="38" r="16" fill="#fff" fill-opacity=".55"/><path d="M0 120 L52 64 L88 98 L112 78 L160 120Z" fill="#000" fill-opacity=".18"/></svg>`)}`

const files = [
	{ id: "1", name: "Site visit, east wall.jpg", meta: "2.4 MB · Today", image: art("#fde68a", "#f97316") },
	{ id: "2", name: "Quarterly-report-final-v3-signed.pdf", meta: "1.1 MB · Yesterday" },
	{ id: "3", name: "Floor plan.png", meta: "860 KB · Mon", image: art("#bfdbfe", "#4f46e5") },
	{ id: "4", name: "Supplier contacts.xlsx", meta: "48 KB · 2 Dec" },
	{ id: "5", name: "Walkthrough.mp4", meta: "212 MB · 28 Nov", type: "Video" },
]

// a project's files: pictures where there are some, the type where there aren't, names that keep their end
export const ProjectFiles = <M>(h: Html.H<M>) =>
	h.ul.attrs({ "aria-label": "Project files", ...sx(styles.grid) }).children(
		files.map((f) => h.li.key(f.id).children(ThumbnailTile(h, { name: f.name, meta: f.meta, href: `#file-${f.id}`, ...(f.image === undefined ? {} : { image: { src: f.image } }), ...(f.type === undefined ? {} : { type: f.type }) }))),
	)

export const example = { title: "A project's files" }
