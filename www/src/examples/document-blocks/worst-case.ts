import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { fromMarkdown } from "../../../../src/Blocks.ts"
import { BlocksView } from "../../../../src/EditorBlocks.ts"
import { color, corner, space } from "../../../../src/tokens.stylex.ts"
import { germanLabel, longFile, longTitle, longUrl } from "../_shared/worst-case.ts"

// A heading as long as a sentence, a link and a German compound with nowhere to break, Arabic and
// Chinese text, a list nested five deep, a one-letter to-do and a code line wider than the page.

const styles = stylex.create({
	page: {
		inlineSize: "min(100%, 40rem)",
		paddingBlock: space.xl,
		paddingInline: { default: space.xxl, "@media (max-width: 600px)": space.lg },
		borderRadius: corner.card,
		borderWidth: 1,
		borderStyle: "solid",
		borderColor: color.line,
		backgroundColor: color.panel,
	},
})

let next = 0
const blocks = fromMarkdown(
	[
		`# ${longTitle}`,
		"",
		`See [${longUrl}](${longUrl}) and ${germanLabel}.`,
		"",
		"يجب أن يظهر اسم الشركة كاملاً في الفاتورة، حتى مع رقم التسجيل بين قوسين.",
		"",
		"> 发票上的公司名称必须完整显示，即使括号里有注册号。🧾",
		"",
		"- Level 1",
		"  - Level 2",
		"    - Level 3",
		"      - Level 4",
		"        - x",
		"",
		`- [x] Attach ${longFile}`,
		"- [ ] J",
		"",
		"```ts",
		"const token = 'aHR0cHM6Ly9leGFtcGxlLmNvbS9pbnZvaWNlcy85ZjhlN2Q2YzViNGEzZjJlMWQwYzliOGE3ZjZlNWQ0YzNiMmExZjBlOWQ4YzdiNmE1ZjRlM2Qy'",
		"```",
	].join("\n"),
	() => `worst-${(next += 1)}`,
)

export const DocumentBlocksWorstCase = <M>(h: Html.H<M>) =>
	BlocksView(h, { blocks, label: longTitle, style: styles.page })

export const example = { title: "Worst case" }
