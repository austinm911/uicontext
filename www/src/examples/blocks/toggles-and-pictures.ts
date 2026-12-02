import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { type Block, makeBlock } from "../../../../src/kit/Blocks.ts"
import { BlocksView } from "../../../../src/kit/EditorBlocks.ts"
import { space } from "../../../../src/tokens.stylex.ts"

// An onboarding page someone shared: readers open the toggles themselves, pictures keep their size
// while they load, and code says its language.

const styles = stylex.create({ page: { inlineSize: "min(100%, 38rem)", paddingBlock: space.md } })

const text = (value: string) => ({ text: value })
const screenshot =
	"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 600 240'><rect width='600' height='240' fill='%23f4f4f5'/><rect x='24' y='24' width='160' height='192' rx='10' fill='%23e4e4e7'/><rect x='208' y='24' width='368' height='40' rx='8' fill='%23e4e4e7'/><rect x='208' y='84' width='368' height='132' rx='10' fill='%23c7d2fe'/></svg>"

const blocks: ReadonlyArray<Block> = [
	makeBlock("o1", "heading2", [text("Your first week")]),
	makeBlock("o2", "paragraph", [text("Everything you need to ship your first change by Friday.")]),
	makeBlock("o3", "toggle", [text("Get access")], { collapsed: true }),
	makeBlock("o4", "todo", [text("Sign in to the workspace with your work email")], { indent: 1, checked: true }),
	makeBlock("o5", "todo", [text("Ask Priya Nair for the billing project")], { indent: 1, checked: false }),
	makeBlock("o6", "toggle", [text("Run the app locally")]),
	makeBlock("o7", "code", [text("bun install\nbun run dev --port 5400")], { indent: 1, language: "bash" }),
	makeBlock("o8", "image", [text("The dashboard you'll land on")], { image: { src: screenshot, alt: "The dashboard: a sidebar and a list of projects", width: 600, height: 240 } }),
	makeBlock("o9", "callout", [text("Stuck for more than an hour? Post in the team channel. Someone will pair with you.")], { color: "blue" }),
]

export const Onboarding = <M>(h: Html.H<M>) => BlocksView(h, { blocks, label: "Your first week", style: styles.page })

export const example = {
	title: "Toggles, pictures and code",
	description: "Readers open and close toggles with a click or the keyboard; pictures keep their place while they load; code names its language.",
	order: 1,
}
