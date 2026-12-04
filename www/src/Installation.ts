import type { View } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { componentHref } from "./components.ts"
import { Code, CommandBlock, DocHeader, pageNeighbors, Section } from "./Docs.ts"
import { Icon } from "./icons.ts"
import { InstallBlock } from "./Install.ts"
import { setupSections, type SetupBlock, type SetupSection } from "./setupGuide.ts"

// The Installation and Updating guides: exact commands, the files they make, and the code to write,
// one short step at a time.

/** One numbered step: a title, a sentence or two, then commands and code. */
const Step = <M>(h: Html.H<M>, title: string, children: View.Children<M, never>): View.Content<M> =>
	h.li.key(title).children(h.h3.children(title), ...children)

/** A sentence with `code` spans, written as one string. */
const Words = <M>(h: Html.H<M>, text: string): View.Content<M> =>
	h.p.children(text.split(/(`[^`]+`)/u).map((part) => (part.startsWith("`") ? h.code.children(part.slice(1, -1)) : part)))

/** A block of a guide step: words, a command, a file, or an item's install command. */
const Block = <M>(h: Html.H<M>, section: string, block: SetupBlock, index: number): View.Content<M> => {
	switch (block.kind) {
		case "text": return Words(h, block.text)
		case "command": return CommandBlock(h, block.value, block.label, `${section}:${block.value}`)
		case "code": return Code(h, block.source, block.label, block.lang)
		case "install": return InstallBlock(h, { key: `${block.item}-${index}`, props: { item: block.item } })
	}
}

const GuideSection = <M>(h: Html.H<M>, section: SetupSection): View.Content<M> =>
	Section(h, section.id, section.title, [
		...section.intro.map((block, i) => Block(h, section.id, block, i)),
		h.ol.attr("class", "doc-steps").children(section.steps.map((step) => Step(h, step.title, step.blocks.map((block, i) => Block(h, section.id, block, i))))),
	])

export function Installation<M>(h: Html.H<M>): View.Content<M> {
	const [previous, next] = pageNeighbors("/docs/installation")
	return h.article.attrs({ class: "doc-page", "data-copy-page": "" }).children(
		DocHeader(h, {
			trail: [{ href: "/docs", label: "Docs" }, { label: "Installation" }],
			title: "Installation",
			description: "Start a new app, add UiContext to an existing one, or install into one package of a monorepo.",
			previous,
			next,
		}),
		...setupSections.map((section) => GuideSection(h, section)),
		Section(h, "pin-a-revision", "Pin a revision", [
			Words(h, "Add `#` and a commit SHA to an item to install it as it was at that commit, with every file it imports. Record what you installed in `uicontext.lock.json` so updates show up as diffs."),
			h.a.attr("href", "/docs/updating").children("Updating", Icon(h, "arrow", 13)),
		]),
		Section(h, "full-registry", "Install everything", [
			h.p.children("Every component, theme and helper at once."),
			InstallBlock(h, { key: "all", props: { item: "all" } }),
			h.a.attr("href", componentHref("app-bootstrap")).children("App Bootstrap API", Icon(h, "arrow", 13)),
		]),
	)
}

export const installationLinks = [
	["new-app", "Start a new app"],
	["existing-app", "Add to an existing app"],
	["monorepo", "Install into a monorepo"],
	["pin-a-revision", "Pin a revision"],
	["full-registry", "Install everything"],
] as const

const lockExample = `{
  "registry": "checkfu/uicontext",
  "items": {
    "app-shell": {
      "ref": "4464127",
      "files": {
        "src/ui/uicontext/components/kit/AppShell.ts": "sha256-…",
        "src/ui/uicontext/components/kit/appShell.stylex.ts": "sha256-…"
      }
    }
  }
}`

const statusExample = `app-shell @ 4464127
session @ 4464127

Changed since install (keep these edits when you update):
  edited  src/ui/uicontext/components/kit/AppShell.ts  (app-shell)`

export function Updating<M>(h: Html.H<M>): View.Content<M> {
	const [previous, next] = pageNeighbors("/docs/updating")
	return h.article.attrs({ class: "doc-page", "data-copy-page": "" }).children(
		DocHeader(h, {
			trail: [{ href: "/docs", label: "Docs" }, { label: "Updating" }],
			title: "Updating",
			description: "Record the commit each item came from. To update, install a newer commit and read the diff.",
			previous,
			next,
		}),
		Section(h, "lock", "Record what you installed", [
			Words(h, "The app setup installs `scripts/uicontext-lock.ts`. After an install, record the items and the commit you installed them from. Commit `uicontext.lock.json` with the files."),
			CommandBlock(h, "node scripts/uicontext-lock.ts record 4464127 app-setup app-bootstrap app-shell", "Copy the record command"),
			Code(h, lockExample, "uicontext.lock.json", "json"),
			Words(h, "The lock holds a hash of each file as installed, so it can tell which files you have edited since."),
		]),
		Section(h, "update", "Update an item", [
			h.ol.attr("class", "doc-steps").children(
				Step(h, "See what you changed", [
					Words(h, "Start from a clean working tree. `status` lists the installed files you edited: keep those edits through the update."),
					CommandBlock(h, "node scripts/uicontext-lock.ts status", "Copy the status command"),
					Code(h, statusExample, "the status output", "text"),
				]),
				Step(h, "Install the newer commit", [
					Words(h, "`--overwrite` replaces the item's files, and the files it imports, with that commit's."),
					CommandBlock(h, "npx shadcn@4.23.1 add checkfu/uicontext/app-shell#<sha> --overwrite", "Copy the update command"),
				]),
				Step(h, "Read the diff", [
					Words(h, "Review the changes, put back your own edits, and run your typecheck and tests."),
					CommandBlock(h, "git diff", "Copy the diff command"),
				]),
				Step(h, "Record the new commit", [
					CommandBlock(h, "node scripts/uicontext-lock.ts record <sha> app-shell", "Copy the record command"),
					Words(h, "Commit the lock with the update. The lock's diff then shows which items moved and from which commit."),
				]),
			),
		]),
	)
}

export const updatingLinks = [
	["lock", "Record what you installed"],
	["update", "Update an item"],
] as const
