import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Members } from "../../../../src/kit/Members.ts"
import { sx } from "../../../../src/Sx.ts"
import { worstMembers } from "../_shared/worst-members.ts"

const styles = stylex.create({ frame: { inlineSize: "min(100%, 36rem)" } })

const others = worstMembers.slice(1).map((person) => person.id)

// long and one-letter names, an address with nowhere to break, no address at all, emoji, Chinese
export const MembersWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.frame)).children(
		Members(h, {
			props: {
				people: worstMembers,
				roles: [{ value: "admin", label: "Admin" }, { value: "member", label: "Member" }],
				me: worstMembers[0]?.id ?? "",
				editable: others,
				removable: others,
				invite: { roles: ["member", "admin"] },
				outcome: null,
			},
			onEmit: {
				RequestedRole: () => undefined,
				RequestedRemove: () => undefined,
				RequestedInvite: () => undefined,
				RequestedResend: () => undefined,
				RequestedRevoke: () => undefined,
			},
		}),
	)

export const example = { title: "Worst case" }
