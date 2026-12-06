import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { InlineNotice } from "../../../../src/InlineNotice.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { germanLabel, longEmail, longFile } from "../_shared/worst-case.ts"

// a narrow column: a long error with a link, an address and a file name with nowhere to break, a
// huge count, Arabic and Chinese, a German word, and an empty notice waiting for its first message
const styles = stylex.create({
	wrap: { display: "grid", gap: space.md, inlineSize: "min(100%, 240px)" },
})

export const InlineNoticeWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.wrap)).children(
		InlineNotice(h, {
			tone: "danger",
			text: `Couldn't send the invite to ${longEmail}. The address bounced 3 times since January 1, 2099.`,
			action: h.a.attrs({ href: "#retry" }).children("Try another address"),
		}),
		InlineNotice(h, { tone: "warning", text: `1,284 rows skipped in “${longFile}”.` }),
		InlineNotice(h, { tone: "success", text: `${germanLabel} gespeichert.` }),
		InlineNotice(h, { tone: "info", text: "تم الحفظ قبل دقيقتين." }),
		InlineNotice(h, { tone: "neutral", size: "sm", text: "已保存 ✓" }),
		InlineNotice(h, { tone: "danger", text: "" }),
	)

export const example = { title: "Worst case" }
