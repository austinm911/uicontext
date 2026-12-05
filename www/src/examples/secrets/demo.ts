import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Redacted, Schema } from "effect"
import { SecretField, SecretValues, ShownOnce, Vault, VaultItem } from "../../../../src/Secret.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { only } from "../../../../src/Emit.ts"

const styles = stylex.create({ frame: { inlineSize: "min(100%, 40rem)", display: "flex", flexDirection: "column", gap: space.xl } })

const Message = UiSchema.TaggedEnum({
	Rotated: { id: Schema.String },
	Removed: { id: Schema.String },
	Replaced: { id: Schema.String },
	Done: {},
	RequestedAddSecret: {},
	SavedNewSecret: { values: SecretValues },
	CancelledNewSecret: {},
})

const maya = { id: "maya", name: "Maya Chen", kind: "person" } as const
const seed: ReadonlyArray<VaultItem> = [
	{
		id: "billing", name: "BILLING_API_KEY", kind: "API key", scopes: ["Production"], expires: "Expires Jan 14, 2027",
		saved: { at: "2026-10-14T09:12:00Z", actor: maya, hint: "ends in 4f2a" }, usedBy: "Used by 3 workflows", can: ["rotate", "remove"],
		rotateWarning: "The old key keeps working for 24 hours, then the 3 workflows that use it need the new one.",
	},
	{
		id: "webhook", name: "WEBHOOK_SIGNING_SECRET", kind: "Signing secret", scopes: ["Production", "Preview"],
		saved: { at: "2026-11-02T16:40:00Z", actor: maya, hint: "ends in 91c0" }, can: ["replace", "rotate", "remove"],
	},
	{
		id: "legacy", name: "LEGACY_CRM_TOKEN", kind: "Token", scopes: ["Preview"], expires: "Expired Nov 28", expired: true,
		saved: { at: "2026-05-30T10:00:00Z", hint: "ends in 0b17" }, removeWarning: "Nothing uses it any more.", can: ["replace", "remove"],
	},
]

export const ProjectSecrets = Html.component({
	name: "ProjectSecrets",
	model: Schema.Struct({ items: Schema.Array(VaultItem), fresh: Schema.NullOr(Schema.String), adding: Schema.Boolean, added: Schema.Number }),
	message: Message,
}).make({
	init: () => ({ items: seed, fresh: null, adding: false, added: 0 }),
	update: {
		// a real app asks its server for the new value; here it's made up
		Rotated: ($, { id }) =>
			$.evolve({
				fresh: id,
				items: (items) => items.map((i) => (i.id === id ? { ...i, saved: { at: "2026-12-01T10:00:00Z", actor: maya, hint: "ends in 7d3e" } } : i)),
			}),
		Removed: ($, { id }) => $.evolve({ items: (items) => items.filter((i) => i.id !== id) }),
		Replaced: ($, { id }) => $.evolve({ items: (items) => items.map((i) => (i.id === id ? { ...i, saved: { at: "2026-12-01T10:00:00Z", actor: maya } } : i)) }),
		Done: ($) => $.evolve({ fresh: null }),
		RequestedAddSecret: ($) => $.evolve({ adding: true }),
		CancelledNewSecret: ($) => $.evolve({ adding: false }),
		// a real app sends the value to its vault and keeps only a hint; the name is plain text
		SavedNewSecret: ($, { values }) => {
			const name = values["name"] === undefined ? "" : Redacted.value(values["name"]).trim().toUpperCase()
			const value = values["value"] === undefined ? "" : Redacted.value(values["value"])
			return $.evolve({
				adding: false,
				added: (n) => n + 1,
				items: (items) => [
					{
						id: `new-${$.model.added + 1}`,
						name: name === "" ? "UNNAMED_SECRET" : name,
						kind: "API key",
						scopes: ["Production"],
						saved: { at: "2026-12-01T10:00:00Z", actor: maya, hint: `ends in ${value.slice(-4)}` },
						can: ["replace", "rotate", "remove"],
					},
					...items,
				],
			})
		},
	},
	view: (h, model) =>
		h.div.attrs(sx(styles.frame)).children(
			model.adding &&
				SecretField(h, {
					key: `new-${model.added}`,
					props: {
						agentId: "vault-demo-new",
						label: "New secret",
						saved: null,
						inputs: [
							{ name: "name", label: "Name", secret: false, placeholder: "STRIPE_API_KEY", autocomplete: "off" },
							{ name: "value", label: "Value" },
						],
						cancel: { label: "Cancel" },
					},
					onEmit: only({
						RequestedSave: ({ values }) => Message.SavedNewSecret({ values }),
						RequestedCancel: () => Message.CancelledNewSecret(),
					}),
				}),
			model.fresh !== null &&
				ShownOnce(h, {
					key: model.fresh,
					props: {
						label: `New ${model.items.find((i) => i.id === model.fresh)?.name ?? "value"}`,
						value: Redacted.make("bk_live_9f2c41aa07d34e1b8c55e0d17d3e"),
						description: "Copy it now and paste it where the old one was. It won’t be shown again.",
						doneLabel: "Done",
					},
					onEmit: { RequestedDone: () => Message.Done() },
				}),
			Vault(h, {
				props: { label: "Secrets", agentId: "vault-demo", items: model.items, addLabel: "Add secret", timeZone: "UTC" },
				onEmit: {
					RequestedAdd: () => Message.RequestedAddSecret(),
					RequestedReplace: ({ id }) => Message.Replaced({ id }),
					RequestedRemove: ({ id }) => Message.Removed({ id }),
					RequestedRotate: ({ id }) => Message.Rotated({ id }),
				},
			}),
		),
})

export const example = {
	title: "Rotate, replace and scope",
	description: "Values are never shown again. Rotate makes a new one, shown once to copy; scopes and expiry say where and how long each applies.",
}
