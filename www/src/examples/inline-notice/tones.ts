import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { InlineNotice } from "../../../../src/InlineNotice.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, font, space } from "../../../../src/tokens.stylex.ts"
import { touchArea } from "../../../../src/touch.stylex.ts"

const styles = stylex.create({
	stack: { display: "grid", gap: space.md, inlineSize: "min(100%, 30rem)" },
	// a finger gets 44px around the short link
	link: { position: "relative", "::after": { content: touchArea.content, position: "absolute", insetInline: touchArea.reach, insetBlock: touchArea.reach }, color: color.accent, fontSize: font.sm, fontWeight: 500, textDecoration: { default: "none", ":hover": { default: null, "@media (hover: hover) and (pointer: fine)": "underline" } } },
})

// what an import, a sync and a deploy say about themselves, one line each
export const ImportResults = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.stack)).children(
		InlineNotice(h, { text: "Last synced 2 minutes ago" }),
		InlineNotice(h, { tone: "info", text: "Imports over 10,000 rows run in the background; we'll email you when it's done." }),
		InlineNotice(h, { tone: "success", text: "Imported 1,208 contacts." }),
		InlineNotice(h, { tone: "warning", text: "14 rows skipped: no email address.", action: h.a.attrs({ href: "#skipped", ...sx(styles.link) }).children("See rows") }),
		InlineNotice(h, { tone: "danger", size: "sm", text: "Deploy failed at step 3 of 5: the build ran out of memory." }),
	)

export const example = { title: "Tones", description: "Plain for status, then info, success, warning and danger. `danger` is announced at once; the rest wait for a pause.", order: 1 }
