import type { Html } from "@effect/ui/html"
import { Gallery } from "../../../../src/kit/Gallery.ts"
import { accountFields, accounts } from "./accounts.ts"

// Small cards with the whole image shown, as a logo wall would, and two fields each.

export const LogoGallery = <M>(h: Html.H<M>) =>
	Gallery(h, {
		key: "logos",
		props: {
			label: "Accounts by logo",
			agentId: "gallery:logos",
			records: accounts,
			fields: accountFields,
			view: { cover: "cover", sort: [{ key: "arr", direction: "desc" }] },
			size: "small",
			fit: "contain",
			cardFields: 2,
			locale: "en-US",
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

export const example = {
	title: "Small cards",
	description: "`size: \"small\"` fits more in a row, `fit: \"contain\"` shows the whole image, and `cardFields` limits what a card says.",
	order: 1,
	stage: "fill",
}
