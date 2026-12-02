import type { Html } from "@effect/ui/html"
import { Gallery } from "../../../../src/kit/Gallery.ts"
import { accountFields } from "./accounts.ts"

// No records match: the gallery says so and what to try next.

export const EmptyGallery = <M>(h: Html.H<M>) =>
	Gallery(h, {
		key: "empty",
		props: {
			label: "Churned accounts",
			agentId: "gallery:empty",
			records: [],
			fields: accountFields,
			view: { cover: "cover" },
			empty: { title: "No churned accounts", hint: "Accounts move here when their stage is Churned." },
		},
		onEmit: {
			RequestedOpen: () => undefined,
			RequestedCreate: () => undefined,
			RequestedEdit: () => undefined,
			RequestedAction: () => undefined,
			RequestedReorder: () => undefined,
			RequestedView: () => undefined,
			Selected: () => undefined,
		},
	})

export const example = { title: "Empty", description: "What the gallery says when no card is left to show.", order: 2 }
