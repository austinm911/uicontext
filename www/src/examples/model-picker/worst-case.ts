import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { ModelPicker } from "../../../../src/chat/ModelPicker.ts"
import type { ChatModel } from "../../../../src/domain/Chat.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	frame: { display: "grid", gap: space.lg, justifyItems: "start", inlineSize: "min(100%, 24rem)" },
	row: { display: "grid", gap: space.xs, justifyItems: "start", inlineSize: "100%" },
	label: { margin: 0, color: color.muted, fontSize: font.sm },
})

// a name with nowhere to break and every capability, ten million tokens and a steep price, no price
// at all, a long reason it can't be picked, Chinese and Arabic names, and 48 more in 12 families
const models: ReadonlyArray<ChatModel> = [
	{
		id: "long",
		name: "Northwind-Enterprise-Reasoning-Large-2026-12-01-preview-experimental",
		group: "Northwind Industries Holdings Research Laboratory",
		description: "Careful answers across whole codebases, contracts and spreadsheets with thousands of rows",
		capabilities: ["vision", "reasoning", "fast", "tools", "files"],
		context: 10_000_000,
		price: { input: 1_284, output: 9_999.99 },
	},
	{ id: "free", name: "X", group: "Acme", capabilities: [], context: 512 },
	{
		id: "locked",
		name: "Acme Vision Pro",
		group: "Acme",
		capabilities: ["vision"],
		context: 64_000,
		price: { input: 1, output: 4 },
		unavailable: "Needs the Enterprise plan, and an admin to turn on models that send data outside the European Union",
	},
	{ id: "cjk", name: "通义快速模型", group: "开放模型", description: "快速回答日常问题", capabilities: ["fast"], context: 128_000, price: { input: 0.1, output: 0.4 } },
	{ id: "rtl", name: "نموذج المساعد العربي", group: "نماذج مفتوحة", description: "إجابات سريعة باللغة العربية", capabilities: ["fast", "tools"], context: 32_000, price: { input: 0.5, output: 1.5 } },
	...Array.from({ length: 48 }, (_, i): ChatModel => ({
		id: `m${i}`,
		name: `Model ${i + 1}`,
		group: `Family ${Math.floor(i / 4) + 1}`,
		capabilities: i % 2 === 0 ? ["fast"] : ["reasoning"],
		context: 8_000 * (i + 1),
		price: { input: i / 10, output: i },
	})),
]

const Message = UiSchema.TaggedEnum({ PickedModel: { model: Schema.String }, SavedDefault: { model: Schema.String } })

export const ModelPickerWorstCase = Html.component({
	name: "ModelPickerWorstCase",
	model: Schema.Struct({ model: Schema.String, fallback: Schema.String }),
	message: Message,
}).make({
	init: () => ({ model: "long", fallback: "free" }),
	update: {
		PickedModel: ($, { model }) => $.evolve({ model }),
		SavedDefault: ($, { model }) => $.evolve({ fallback: model }),
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.frame)).children(
			h.div.attrs(sx(styles.row)).children(
				h.p.attrs(sx(styles.label)).children("53 models, the longest picked"),
				ModelPicker(h, {
					key: "worst",
					props: { models, value: model.model, defaultModel: model.fallback, agentId: "model-picker-worst:many" },
					onEmit: { RequestedChange: ({ model: picked }) => Message.PickedModel({ model: picked }), RequestedDefault: ({ model: picked }) => Message.SavedDefault({ model: picked }) },
				}),
			),
			h.div.attrs(sx(styles.row)).children(
				h.p.attrs(sx(styles.label)).children("A model that no longer exists"),
				ModelPicker(h, { key: "gone", props: { models, value: "retired-2024", agentId: "model-picker-worst:gone" } }),
			),
			h.div.attrs(sx(styles.row)).children(
				h.p.attrs(sx(styles.label)).children("No models"),
				ModelPicker(h, { key: "none", props: { models: [], value: "", agentId: "model-picker-worst:none" } }),
			),
		),
})

export const example = { title: "Worst case" }
