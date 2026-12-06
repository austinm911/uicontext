import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Callout } from "../../../../src/Callout.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { germanLabel, longEmail, longFile, longTitle, longUrl } from "../_shared/worst-data.ts"

// a narrow column: a long title, an address and a URL with nowhere to break, a huge count, Arabic,
// a German link, and a callout with no title at all
const styles = stylex.create({ stack: { display: "grid", gap: space.lg, inlineSize: "min(100%, 280px)" } })

export const AlertWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.stack)).children(
		Callout(h, { tone: "danger", title: longTitle },
			`1,284 invoices failed to send to ${longEmail}. The last one was “${longFile}”.`),
		Callout(h, { tone: "warning", title: "Rate limit reached", href: longUrl, linkLabel: germanLabel },
			"Syncing pauses until 3:00 AM on January 1, 2099."),
		Callout(h, { tone: "info", title: "تمت مزامنة الفواتير" }, "تظهر التغييرات في دفتر الحسابات هنا خلال ساعة."),
		Callout(h, {}, "✅"),
	)

export const example = { title: "Worst case" }
