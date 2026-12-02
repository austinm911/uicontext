import { UiSchema } from "@effect/ui"
import type { Html } from "@effect/ui/html"
import { Schema } from "effect"
import { SecretValues, Vault, type VaultItem } from "../../../../src/kit/Secret.ts"

const Message = UiSchema.TaggedEnum({
	ReplacedSecret: { id: Schema.String, values: SecretValues },
	RotatedSecret: { id: Schema.String },
	RemovedSecret: { id: Schema.String },
})

export const Secrets = (h: Html.H<typeof Message.Type>, items: ReadonlyArray<VaultItem>) =>
	Vault(h, {
		props: { label: "Secrets", items },
		onEmit: {
			RequestedReplace: ({ id, values }) => Message.ReplacedSecret({ id, values }),
			RequestedRotate: ({ id }) => Message.RotatedSecret({ id }),
			RequestedRemove: ({ id }) => Message.RemovedSecret({ id }),
			RequestedAdd: () => undefined,
		},
	})
