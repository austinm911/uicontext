import type { View } from "effect/ui"
import type { Html } from "effect/ui/html"
import { LocaleProvider } from "../../../../src/Locale.ts"
import { de } from "../../../../src/locale/de.ts"

// Pass the German labels to the provider; a key it lacks stays English.
export const German = <M>(h: Html.H<M>, app: View.Content<M>) =>
	LocaleProvider(h, { props: { locale: "de-DE", labels: de }, view: (l) => h.div.attrs({ lang: l.locale, dir: l.direction }).children(app) })
