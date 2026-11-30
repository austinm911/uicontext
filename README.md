# UI Context

Editable components for Effect UI and StyleX. The shadcn CLI copies the TypeScript into your app.

## Install

Run this from the app you want to install into.

```sh
npx shadcn@latest add checkfu/uicontext/button
```

To pin the source, append `#` and a commit SHA to the item address. The hosted registry will use shadcn's standard `/r/` path at `uicontext.com`.

The Button item adds `button.ts`, `tokens.stylex.ts`, and the Apache 2.0 license under `src/ui/uicontext/`. It installs the Effect UI snapshot and StyleX runtime used to verify these files.

In a Vite app, configure the [StyleX Vite plugin](https://stylexjs.com/docs/learn/installation/vite/) and import a global CSS file from the app entry point so Vite has a stylesheet to receive the compiled rules. Set TypeScript's `strict` and `exactOptionalPropertyTypes` options for Effect UI. Set `color-scheme: light dark` on the app root for automatic light and dark themes, or choose one scheme in your app CSS.

Use Button in an Effect UI view and let the app supply its own messages.

```ts
Button(h, { variant: "outline" }).on("click", Message.ClickedCancel()).children("Cancel")
Button(h, { type: "submit" }).children("Save")
ButtonLink(h, "/sessions").children("View sessions")
```

## Build and try locally

```sh
bun install --frozen-lockfile
bun run typecheck
bun run build
```

The build reads `registry.json` and embeds the source files in `public/r/button.json`. From a separate consumer app, pass the absolute path to that generated file to `npx shadcn@latest add`.

Component view functions follow the [Effect UI guide at the pinned snapshot](https://github.com/Effect-TS/ui/blob/9d672ab/LLMS.md#stateless-view-wrappers). Button uses the browser's native keyboard, focus, disabled, and form behavior.
