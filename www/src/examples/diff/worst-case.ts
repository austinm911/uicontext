import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { type ChangedFile, ChangedFiles } from "../../../../src/Diff.ts"
import { sx } from "../../../../src/Sx.ts"
import { only } from "../../../../src/Emit.ts"

// A renamed file deep in long folders with a minified line that never breaks and a thread of 128
// comments, Arabic and Chinese strings, a one-character change, an emptied file and a generated file
// of 10,000 lines that waits for Load the diff.

const styles = stylex.create({ wide: { inlineSize: "100%" } })

const token = "aHR0cHM6Ly9leGFtcGxlLmNvbS9pbnZvaWNlcy85ZjhlN2Q2YzViNGEzZjJlMWQwYzliOGE3ZjZlNWQ0YzNiMmExZjBlOWQ4YzdiNmE1ZjRlM2QyYzFiMGE5Zjhl"
const minified = (v: number) => `export const config={workspace:"acme",region:"eu-central-1",retries:${v},token:"${token}",callback:"https://example.com/workspaces/acme/projects/q3-launch/hooks/9f8e7d6c5b4a"};`

const files: ReadonlyArray<ChangedFile> = [
	{
		path: "packages/design-system/src/components/navigation/sidebar/workspace-switcher/WorkspaceSwitcherMenuItemWithKeyboardShortcut.config.ts",
		from: "packages/design-system/src/components/navigation/sidebar/workspace-switcher/WorkspaceSwitcherMenuItem.config.ts",
		status: "renamed",
		before: `// generated\n${minified(3)}\n`,
		after: `// generated\n${minified(1284)}\n`,
		comments: [{ id: "after:2", side: "after", line: 2, count: 128 }],
	},
	{
		path: "locales/messages.ts",
		before: `export const sent = {\n  ar: "تم إرسال الفاتورة",\n  zh: "发票已发送",\n}\n`,
		after: `export const sent = {\n  ar: "تم إرسال الفاتورة إلى شركة نورثويند للصناعات القابضة",\n  zh: "发票已发送给王秀英 🧾",\n}\n`,
	},
	{ path: "VERSION", before: "1\n", after: "2\n" },
	{ path: "docs/old-guide.md", before: "# Old guide\n\nThis page moved.\n", after: "", status: "removed" },
	{
		path: "generated/regions.ts",
		before: "",
		after: Array.from({ length: 10_000 }, (_, i) => `export const region${i} = "R${i}"`).join("\n"),
		status: "added",
	},
]

const Message = UiSchema.TaggedEnum({ ChangedLayout: { layout: Schema.Literals(["unified", "split"]) } })

export const DiffWorstCase = Html.component({
	name: "DiffWorstCase",
	model: Schema.Struct({ layout: Schema.Literals(["unified", "split"]) }),
	message: Message,
}).make({
	init: () => ({ layout: "split" as const }),
	update: { ChangedLayout: ($, { layout }) => $.evolve({ layout }) },
	view: (h, model) =>
		h.div.attrs(sx(styles.wide)).children(
			ChangedFiles(h, {
				props: { id: "worst", agentId: "diff-worst", label: "Changes in #10482", files, layout: model.layout },
				onEmit: only({ RequestedLayout: ({ layout }) => Message.ChangedLayout({ layout }) }),
			}),
		),
})

export const example = { title: "Worst case", stage: "fill" }
