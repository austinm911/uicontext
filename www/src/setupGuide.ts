// The Installation guide as plain data: the docs page renders it, and the MCP server hands the same
// steps to coding agents. Text uses `code` spans; commands and files are copied as written.

const effectUi = "https://pkg.pr.new/Effect-TS/ui/@effect/ui@9a74c82"
export const shadcn = "shadcn@4.23.1"

/** Whether `uicontext-mcp` is on npm. Until it is, the docs offer only the remote server, so no command they show fails. */
export const mcpPackagePublished = false
export const mcpUrl = "https://uicontext.com/mcp"

export type SetupBlock =
	| { readonly kind: "text"; readonly text: string }
	| { readonly kind: "command"; readonly value: string; readonly label: string }
	| { readonly kind: "code"; readonly source: string; readonly label: string; readonly lang: "ts" | "json" | "html" | "text" }
	/** a registry item's install command, for the reader's package manager */
	| { readonly kind: "install"; readonly item: string }

export interface SetupStep {
	readonly title: string
	readonly blocks: ReadonlyArray<SetupBlock>
}

export interface SetupSection {
	readonly id: "new-app" | "existing-app" | "monorepo"
	readonly title: string
	/** what comes before the numbered steps */
	readonly intro: ReadonlyArray<SetupBlock>
	readonly steps: ReadonlyArray<SetupStep>
}

const text = (value: string): SetupBlock => ({ kind: "text", text: value })
const command = (value: string, label: string): SetupBlock => ({ kind: "command", value, label })
const code = (source: string, label: string, lang: "ts" | "json" | "html" | "text" = "ts"): SetupBlock => ({ kind: "code", source, label, lang })

const overrides = `{
  "overrides": {
    "@effect/ui": "${effectUi}",
    "effect": "4.2.0"
  }
}`

const tsconfig = `{
  "extends": "./tsconfig.uicontext.json",
  "include": ["src"]
}`

const routes = `import { Route } from "@effect/ui"
import { Schema } from "effect"

export const AppRoute = Route.union({
  Home: Route.make("/"),
  Claim: Route.make("/claim", { search: { code: Schema.optional(Schema.String) } }),
  Join: Route.make("/join/:id", {
    params: { id: Schema.String },
    search: { code: Schema.optional(Schema.String) },
  }),
  NotFound: Route.make("/*"),
})`

const appModule = `import { createApp } from "./ui/uicontext/components/app/createApp.ts"
import { AppShell } from "./ui/uicontext/components/kit/AppShell.ts"
import { AppRoute } from "./routes.ts"

export const app = createApp({
  routes: AppRoute,
  page: (h, { route, me }) =>
    AppRoute.match(route, {
      Home: () => h.h1.children(\`Hello, \${me.name}\`),
      Claim: () => h.h1.children("Welcome"),
      Join: () => h.h1.children("Welcome"),
      NotFound: () => h.h1.children("Page not found"),
    }),
  shell: (h, { page }) =>
    AppShell(h, {
      props: { label: "Workspace" },
      onEmit: () => undefined,
      slots: { sidebar: h.nav.children(h.a.attr("href", "/").children("Home")), main: page },
    }),
})`

const entry = `import "./ui/uicontext/app-setup/webmcp.ts"
import "./base.css"
import { app } from "./app.ts"

app.run()`

const html = `<!-- in <head>: the app paints to a phone's edges and keeps clear of its notch -->
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content" />

<div id="app"></div>
<script type="module" src="/src/entry.ts"></script>`

const newAppTree = `my-app/
├─ index.html
├─ package.json            overrides for @effect/ui and effect
├─ tsconfig.json           extends tsconfig.uicontext.json
├─ tsconfig.uicontext.json app-setup
├─ vite.config.ts          app-setup
├─ scripts/
│  └─ uicontext-lock.ts    app-setup
└─ src/
   ├─ base.css             app-setup
   ├─ entry.ts             app.run()
   ├─ app.ts               createApp({ … })
   ├─ routes.ts            AppRoute
   └─ ui/uicontext/        installed source you own
      ├─ app-setup/webmcp.ts
      └─ components/
         ├─ app/createApp.ts
         └─ kit/AppShell.ts`

const firstComponent = `import { FormField, Input } from "./ui/uicontext/components/FormControls.ts"

Home: () =>
  FormField(h, { id: "project", label: "Project name" }, (attrs) =>
    Input(h).attrs({ ...attrs, name: "project", required: "" }),
  ),`

const viteMerge = `import stylex from "@stylexjs/unplugin"

export default defineConfig({
  plugins: [
    stylex.vite({ devMode: "full", useCSSLayers: true, lightningcssOptions: { targets: {} } }),
    // your other plugins
  ],
})`

const ownRoot = `import { Me, SignOut, authPathsLayer } from "./ui/uicontext/components/kit/Session.ts"
import { AuthGate } from "./ui/uicontext/components/app/AuthGate.ts"

// in your root component
queries: { me: { query: Me, args: () => ({}) } },
view: (h, { route }) =>
  AuthGate(h, {
    session: h.queries.me,
    arrival: { _tag: "SignIn" },
    signedIn: (me) => Shell(h, { key: me.id, props: { route, me } }),
  }),

// and its Layers, with your session routes
export const App = AppNoDeps.pipe(
  Component.provide(Layer.mergeAll(Me.layer, SignOut.layer).pipe(Layer.provideMerge(authPathsLayer("/auth")))),
)`

const workspaceRoot = `{
  "private": true,
  "workspaces": {
    "packages": ["apps/*", "packages/*"],
    "catalog": {
      "@effect/ui": "${effectUi}",
      "effect": "4.2.0",
      "@stylexjs/stylex": "0.19.2",
      "@stylexjs/unplugin": "0.19.2",
      "vite": "8.3.8"
    }
  },
  "overrides": {
    "@effect/ui": "${effectUi}",
    "effect": "4.2.0"
  }
}`

const workspaceApp = `{
  "name": "@acme/web",
  "dependencies": {
    "@effect/ui": "catalog:",
    "effect": "catalog:",
    "@stylexjs/stylex": "catalog:"
  }
}`

const monorepoTree = `acme/
├─ package.json            workspaces, catalog and overrides
└─ apps/
   └─ web/
      ├─ components.json   marks the package the CLI installs into
      ├─ package.json
      ├─ tsconfig.json
      ├─ vite.config.ts
      └─ src/ui/uicontext/ installed source`

const componentsJson = `{
  "tsx": true,
  "rsc": false,
  "aliases": {
    "components": "@/components",
    "ui": "@/components/ui",
    "lib": "@/lib",
    "utils": "@/lib/utils",
    "hooks": "@/hooks"
  }
}`

export const setupSections: ReadonlyArray<SetupSection> = [
	{
		id: "new-app",
		title: "Start a new app",
		intro: [],
		steps: [
			{ title: "Create a Vite app", blocks: [
				command("npm create vite@latest my-app -- --template vanilla-ts", "Copy the create command"),
				command("cd my-app", "Copy the cd command"),
			] },
			{ title: "Pin Effect UI", blocks: [
				text("Add these `overrides` to `package.json` so every item uses the same Effect UI build. Bun needs them before `add`."),
				code(overrides, "the overrides", "json"),
			] },
			{ title: "Add the app setup", blocks: [
				text("This installs `vite.config.ts` with StyleX, `src/base.css`, `tsconfig.uicontext.json`, the WebMCP polyfill for development and the lock script."),
				command(`npx ${shadcn} add checkfu/uicontext/app-setup`, "Copy the app setup command"),
				text("Then point `tsconfig.json` at the shared settings:"),
				code(tsconfig, "tsconfig.json", "json"),
			] },
			{ title: "Add the bootstrap and the shell", blocks: [
				command(`npx ${shadcn} add checkfu/uicontext/app-bootstrap checkfu/uicontext/app-shell`, "Copy the bootstrap command"),
			] },
			{ title: "Write the routes, the app and the entry", blocks: [
				text("`src/routes.ts` lists the pages. `Claim` and `Join` open the owner's claim link and invitations."),
				code(routes, "src/routes.ts"),
				text("`src/app.ts` says what each route shows and what frames it. Sign-in comes first, on `/api/auth/*`; move it with `auth: { paths: \"/auth\" }`, or pass `auth: false` until your server has those routes."),
				code(appModule, "src/app.ts"),
				text("`src/entry.ts` starts it. Replace the template's `main.ts` with it in `index.html`:"),
				code(entry, "src/entry.ts"),
				code(html, "index.html", "html"),
			] },
			{ title: "Run it", blocks: [
				command("npm run dev", "Copy the dev command"),
				text("Your app now has these files:"),
				code(newAppTree, "the app's files", "text"),
			] },
			{ title: "Add your first component", blocks: [
				{ kind: "install", item: "form-controls" },
				code(firstComponent, "the first component"),
			] },
		],
	},
	{
		id: "existing-app",
		title: "Add to an existing app",
		intro: [
			text("Install the setup without `--overwrite`. The CLI skips the files you already have, so merge these by hand:"),
			command(`npx ${shadcn} add checkfu/uicontext/app-setup`, "Copy the app setup command"),
		],
		steps: [
			{ title: "Vite", blocks: [
				text("Add the StyleX plugin to your config. Keep `useCSSLayers` and the empty `targets`, which keep `light-dark()` colors as written."),
				code(viteMerge, "the Vite plugin"),
			] },
			{ title: "Base stylesheet", blocks: [
				text("Copy the `@layer priority1 { … }` reset and the `color-scheme` rules from `src/base.css` into your stylesheet. Rules outside that layer win over every component style."),
			] },
			{ title: "TypeScript", blocks: [
				text("Extend `tsconfig.uicontext.json`, or set `strict`, `exactOptionalPropertyTypes`, `verbatimModuleSyntax` and `allowImportingTsExtensions`, with `ES2023` and `DOM` in `lib`."),
			] },
			{ title: "Entry", blocks: [
				text("Import `./ui/uicontext/app-setup/webmcp.ts` first in your entry, then your stylesheet."),
			] },
			{ title: "Your own root", blocks: [
				text("Keep your root component and add the gate where the app starts. Your session routes go in `authPathsLayer`, or in `createApp`'s `auth.paths`."),
				code(ownRoot, "a root with the auth gate"),
			] },
		],
	},
	{
		id: "monorepo",
		title: "Install into a monorepo",
		intro: [
			text("Run the CLI with `--cwd` set to the app's package. Files land beside that package's `components.json`. Items import each other by relative path, so your aliases don't affect them."),
			code(monorepoTree, "the workspace's files", "text"),
		],
		steps: [
			{ title: "Pin versions once, at the root", blocks: [
				text("Put the overrides and a version catalog in the root `package.json`. Each package then takes `catalog:` versions."),
				code(workspaceRoot, "the root package.json", "json"),
				code(workspaceApp, "apps/web/package.json", "json"),
			] },
			{ title: "Mark the app's package", blocks: [
				text("Add `components.json` to `apps/web`. Its aliases can be anything your tools use."),
				code(componentsJson, "apps/web/components.json", "json"),
			] },
			{ title: "Install into the package", blocks: [
				command(`npx ${shadcn} add --cwd apps/web checkfu/uicontext/app-setup checkfu/uicontext/app-bootstrap`, "Copy the workspace install command"),
			] },
		],
	},
]
