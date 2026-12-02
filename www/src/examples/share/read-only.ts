import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Share } from "../../../../src/kit/Share.ts"
import { sx } from "../../../../src/Sx.ts"
import { entries, generalOptions, link, roles } from "./people.ts"

// What someone with "Can view" sees: who has access and how wide it goes, with nothing to change.

const styles = stylex.create({ frame: { inlineSize: "min(100%, 34rem)" } })

export const SharedWithMe = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.frame)).children(
		Share(h, {
			props: {
				agentId: "share-read-only",
				objectName: "Checkout retries",
				title: "Who can see this page",
				roles,
				entries: entries.map((e) => ({ ...e, you: e.id === "scout" })),
				general: { value: "workspace", role: "comment", options: generalOptions },
				can: [],
				readOnlyReason: "Only people with full access can change sharing. Ask Ada Lovelace.",
				link,
			},
			onEmit: {
				RequestedAdd: () => undefined,
				RequestedInvite: () => undefined,
				RequestedRole: () => undefined,
				RequestedRemove: () => undefined,
				RequestedGeneral: () => undefined,
				RequestedInviteLink: () => undefined,
				RequestedClose: () => undefined,
			},
		}),
	)

export const example = {
	title: "Read-only",
	description: "Without `manage` in `can`, roles show as badges and `readOnlyReason` says who can change them.",
	order: 3,
}
