import type { Html } from "@effect/ui/html"
import { CopyButton } from "../../../../src/CopyButton.ts"

export const CopyInviteLink = <M>(h: Html.H<M>, link: string) =>
	CopyButton(h, { props: { value: link, label: "Copy link", accessibleName: "Copy the invitation link" } })
