// Development only, loaded with `bun --preload` by `bun run terminal`. The terminal and native hosts
// take components built on `effect/ui`, and this repo still imports `@effect/ui`: map one onto the
// other so the shared cores and the hosts load one copy of the framework. Delete it once the
// imports move to `effect/ui`.

interface Resolve {
	readonly path: string
	readonly importer: string
}

interface BunRuntime {
	readonly plugin: (plugin: {
		readonly name: string
		readonly setup: (build: { readonly onResolve: (options: { readonly filter: RegExp }, resolve: (args: Resolve) => { readonly path: string }) => void }) => void
	}) => void
	readonly resolveSync: (specifier: string, from: string) => string
}

const bun = (globalThis as unknown as { readonly Bun: BunRuntime }).Bun

bun.plugin({
	name: "effect-ui-alias",
	setup: (build) =>
		build.onResolve({ filter: /^@effect\/ui(?:\/.*)?$/u }, (args) => ({
			path: bun.resolveSync(args.path.replace(/^@effect\/ui/u, "effect/ui"), args.importer),
		})),
})
