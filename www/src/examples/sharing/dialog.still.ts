import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Share } from "../../../../src/Share.ts"
import { sx } from "../../../../src/Sx.ts"
import { candidates, entries, generalOptions, roles } from "./people.ts"
import { space } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({ frame: { inlineSize: "min(100%, 34rem)", marginTop: space.xl } })

export const ShareDialogStill = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.frame)).children(
		Share(h, {
			props: {
				agentId: "share-dialog-still",
				objectName: "Checkout retries",
				roles,
				defaultRole: "comment",
				entries,
				candidates,
				general: { value: "invited", role: "view", options: generalOptions },
				can: ["manage"],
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
