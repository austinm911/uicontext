import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { AvatarUpload } from "../../../../src/upload/AvatarUpload.ts"
import { portrait } from "../_shared/uploads.ts"

const styles = stylex.create({ stack: { display: "grid", gap: space.xl, inlineSize: "min(100%, 30rem)" } })

// initials from a long name, an emoji, Arabic and one letter; a refused save; a locked logo; a tiny size
const cases = [
	{ id: "long", name: "Christopher Alexander Montgomery III", src: null, label: "Profile photo", size: 72 },
	{ id: "fox", name: "🦊 Fox", src: null, label: "Profile photo" },
	{ id: "arabic", name: "ليلى الحسيني", src: null, label: "صورة الملف الشخصي" },
	{
		id: "refused",
		name: "J",
		src: portrait,
		label: "Profile photo",
		size: 24,
		outcome: { _tag: "Refused" as const, request: "save", reason: "We couldn't save this picture: the storage for Northwind Industries Holdings is full. Ask an admin to free some space." },
	},
	{
		id: "logo",
		name: "Northwind Industries Holdings International",
		src: null,
		label: "Workspace logo",
		shape: "square" as const,
		size: 96,
		disabledReason: "Only the workspace owners can change the logo.",
	},
]

export const AvatarUploadWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.stack)).children(
		cases.map((props) => AvatarUpload(h, { key: props.id, props })),
	)

export const example = { title: "Worst case" }
