// The app templates: each is a complete app under `src/templates/<dir>/`, installed as one registry
// item with the shared template files. Each folder's `template.ts` registers it, so no list here
// names them. The catalog page shows these screens, where the backend plugs in, and what to delete.

export interface TemplateScreen {
	/** the route's path, as the app prints it */
	readonly path: string
	readonly title: string
	readonly description: string
}

export interface TemplateEntry {
	readonly title: string
	readonly description: string
	/** the folder under src/templates */
	readonly dir: string
	/** the export of the folder's App.ts: the root component that brings its own in-memory Router */
	readonly entry: string
	readonly screens: ReadonlyArray<TemplateScreen>
	/** the service interface every query and Command goes through, relative to the template's folder */
	readonly backend: { readonly file: string; readonly service: string; readonly sample: string }
	/** what to delete once your own data flows */
	readonly remove: ReadonlyArray<string>
	/**
	 * how the site's preview starts it: props for its root, and the samples besides the usual one that
	 * its root's `fixture` prop takes. The preview's data switch offers each, and each has a full preview at `/blocks/<slug>/preview/<fixture>`.
	 */
	readonly preview?: { readonly props?: Readonly<Record<string, unknown>>; readonly fixtures?: ReadonlyArray<"worst" | "empty" | "no-repos"> }
}

/** What `src/templates/<dir>/template.ts` exports as `template`. */
export interface TemplateManifest extends TemplateEntry {
	/** the registry item's name and the page's address: /blocks/<slug> */
	readonly slug: string
	/** where it sorts among the templates, lowest first */
	readonly order: number
}

type ManifestModule = { readonly template: TemplateManifest }

// Vite and Vitest replace the glob with the modules. Bun, and Node loading the Vite config, have no
// glob, so they read the folder and require each manifest.
const discover = (): Readonly<Record<string, ManifestModule>> => {
	try {
		return import.meta.glob<ManifestModule>("../src/templates/*/template.ts", { eager: true })
	} catch {
		const { readdirSync, existsSync } = process.getBuiltinModule("node:fs")
		const { createRequire } = process.getBuiltinModule("node:module")
		const { fileURLToPath } = process.getBuiltinModule("node:url")
		const require = createRequire(import.meta.url)
		const root = new URL("../src/templates/", import.meta.url)
		return Object.fromEntries(readdirSync(root).flatMap((dir) => {
			const file = new URL(`${dir}/template.ts`, root)
			return existsSync(file) ? [[`../src/templates/${dir}/template.ts`, require(fileURLToPath(file)) as ManifestModule]] : []
		}))
	}
}

/** Every template's manifest with the folder it was found in, lowest `order` first. */
export const manifests: ReadonlyArray<{ readonly dir: string; readonly template: TemplateManifest }> = Object.entries(discover())
	.map(([path, module]) => ({ dir: path.split("/").at(-2) ?? "", template: module.template }))
	.sort((a, b) => a.template.order - b.template.order || a.template.slug.localeCompare(b.template.slug))

export const starters: Readonly<Record<string, TemplateManifest>> = Object.fromEntries(manifests.map(({ template }) => [template.slug, template]))

/** A file of a template, from its folder: `templateSource("issue-tracker", "App.ts")`. */
export const templateSource = (dir: string, file: string) => `src/templates/${dir}/${file}`
