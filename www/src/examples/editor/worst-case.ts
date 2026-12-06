import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Block, makeBlock, mentionRef } from "../../../../src/Blocks.ts"
import { Editor, type MentionOption } from "../../../../src/Editor.ts"
import { sx } from "../../../../src/Sx.ts"
import { only } from "../../../../src/Emit.ts"
import { christopher, germanLabel, longEmail, longFile, longTitle, longUrl } from "../_shared/worst-data.ts"

// A heading as long as a sentence, a link and a German compound with nowhere to break, Arabic and
// Chinese paragraphs, a list nested six deep, a code line wider than the page and a mention of the
// longest name.

const styles = stylex.create({ frame: { inlineSize: "min(640px, 100%)" } })

const text = (value: string) => ({ text: value })
const blocks: ReadonlyArray<Block> = [
	makeBlock("w1", "heading1", [text(longTitle)]),
	makeBlock("w2", "paragraph", [text("See "), { text: longUrl, href: longUrl }, text(` and ${germanLabel}.`)]),
	makeBlock("w3", "paragraph", [text("يجب أن يظهر اسم الشركة كاملاً في الفاتورة، حتى مع رقم التسجيل بين قوسين.")]),
	makeBlock("w4", "paragraph", [text("发票上的公司名称必须完整显示，即使括号里有注册号。🧾")]),
	makeBlock("w5", "todo", [text("Ask "), { text: christopher.name, mention: mentionRef("person", christopher.id, christopher.name) }, text(` to sign off on ${longFile}`)], { checked: false }),
	...Array.from({ length: 6 }, (_, i) => makeBlock(`n${i}`, "bulleted", [text(i === 5 ? "x" : `Level ${i + 1}`)], { indent: i })),
	makeBlock("w6", "code", [text("const id = 'aHR0cHM6Ly9leGFtcGxlLmNvbS9pbnZvaWNlcy85ZjhlN2Q2YzViNGEzZjJlMWQwYzliOGE3ZjZlNWQ0YzNiMmExZjBlOWQ4YzdiNmE1ZjRlM2QyYzFiMGE5Zjhl'")], { language: "ts" }),
	makeBlock("w7", "callout", [text("🦊")], { color: "red" }),
	makeBlock("w8", "paragraph", []),
]

const people: ReadonlyArray<MentionOption> = [
	{ kind: "person", id: christopher.id, label: christopher.name, detail: longEmail },
	{ kind: "person", id: "j", label: "J" },
	{ kind: "page", id: "de", label: germanLabel, icon: "⚙️", detail: `Settings / ${germanLabel} / ${germanLabel}` },
]

const Message = UiSchema.TaggedEnum({ EditedBody: { blocks: Schema.Array(Block) } })

export const EditorWorstCase = Html.component({
	name: "EditorWorstCase",
	model: Schema.Struct({ blocks: Schema.Array(Block) }),
	message: Message,
}).make({
	init: () => ({ blocks }),
	update: { EditedBody: ($, { blocks }) => $.evolve({ blocks }) },
	view: (h, model) =>
		h.div.attrs(sx(styles.frame)).children(
			Editor(h, {
				props: { id: "worst", label: "Invoice names", blocks: model.blocks, mentions: true, mentionOptions: people },
				onEmit: only({ RequestedChange: ({ blocks }) => Message.EditedBody({ blocks }) }),
			}),
		),
})

export const example = { title: "Worst case" }
