import { catalog } from "../../scripts/catalog.ts"
import { isSectionSlug } from "./sections/index.ts"

export const componentIndex = "/docs/components"
export const componentHref = (slug: string) => `${componentIndex}/${slug}`
export const sourceHref = (path: string) => `https://github.com/checkfu/uicontext/blob/main/${path}`
export const installCommand = (...slugs: ReadonlyArray<string>) => `npx shadcn@latest add ${slugs.map((slug) => `checkfu/uicontext/${slug}`).join(" ")}`
export const categories = Object.entries(catalog).map(([title, entries]) => ({
	title,
	id: title.toLowerCase().replaceAll(" & ", "-").replaceAll(" ", "-"),
	items: Object.entries(entries).map(([slug, [title, description, ...sources]]) => ({
		slug, title, description, sources,
	})),
}))

export type CatalogItem = (typeof categories)[number]["items"][number]
export const components = categories.flatMap(({ items }) => items)
export const componentOf = (slug: string) => components.find((item) => item.slug === slug)

const previewAliases: Readonly<Record<string, string>> = {
	"account-menu": "app-shell",
	"agent-editor": "agent",
	"app-bootstrap": "session",
	"app-setup": "themes",
	"agent-tools": "agent",
	approval: "conversation",
	question: "conversation",
	attribution: "provenance",
	blocks: "editor",
	calendar: "records",
	cite: "provenance",
	composer: "conversation",
	"conversation-viewport": "conversation",
	gallery: "records",
	nav: "app-shell",
	property: "records",
	"setting-list": "settings",
	"agent-plan": "conversation",
	stream: "conversation",
}

export const previewOf = (slug: string) => Object.hasOwn(previewAliases, slug) ? previewAliases[slug] ?? slug : slug

export function pathForGalleryHash(hash: string) {
	if (componentOf(hash) !== undefined) return componentHref(hash)
	if (hash === "catalog" || hash === "previews") return componentIndex
	if (hash === "native-controls") return componentHref("form-controls")
	const item = isSectionSlug(hash) ? components.find(({ slug }) => previewOf(slug) === hash) : undefined
	return item === undefined ? undefined : componentHref(item.slug)
}
