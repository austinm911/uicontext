import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { QrCode } from "../../../../src/QrCode.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { longUrl } from "../_shared/worst-case.ts"

// a long link with its caption, emoji and other scripts (several bytes a letter), one character,
// a 1,200-character setup key at the highest level, and text too long for any code
const styles = stylex.create({
	grid: { display: "flex", flexWrap: "wrap", alignItems: "start", gap: space.xl, inlineSize: "min(100%, 40rem)" },
})

const setupKey = `otpauth://totp/Northwind%20Industries%20Holdings:bartholomew?secret=${"JBSWY3DPEHPK3PXP".repeat(73)}&issuer=Northwind`

export const QrCodeWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.grid)).children(
		QrCode(h, { value: longUrl, label: "Comment link", caption: true, size: 200 }),
		QrCode(h, { value: "🎟️ 王秀英 · نور الهدى · Row 12, seat 7", label: "Ticket", caption: true }),
		QrCode(h, { value: "X", label: "Locker" }),
		QrCode(h, { value: setupKey, label: "Authenticator setup key", level: "H", size: 240 }),
		QrCode(h, { value: "x".repeat(4000), label: "Contract text" }),
	)

export const example = { title: "Worst case" }
