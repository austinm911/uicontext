import type { View } from "effect/ui"
import type { Html } from "effect/ui/html"
import { LocaleProvider } from "../../../../src/Locale.ts"

// Around the app: every piece inside reads its labels, formats and direction from here. A piece's own
// `locale` prop still wins for its formats. Install german-labels for German labels.
export const LocalizedApp = <M>(h: Html.H<M>, labels: Readonly<Record<string, string>>, app: View.Content<M>) =>
	LocaleProvider(h, {
		props: { locale: "de-DE", currency: "EUR", timeZone: "Europe/Berlin", labels },
		view: (l) => h.div.attrs({ lang: l.locale, dir: l.direction }).children(app),
	})
