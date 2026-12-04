// src/app.css imports Tailwind, then the theme. Vite's StyleX plugin puts UiContext in the
// `uicontext` layer (see Installation, Using Tailwind), so a utility beats a component's own style.
//
//   @layer theme, base, uicontext, components, utilities;
//   @import "tailwindcss";
//   @import "./base.css" layer(base);
//   @import "./ui/uicontext/tailwind-theme.css";
import type { Html } from "@effect/ui/html"
import { buttonStyle } from "../../../../src/Button.ts"
import { sx } from "../../../../src/Sx.ts"

// Your classes read the nearest theme, as the components do.
export const Card = <M>(h: Html.H<M>) => h.div.attr("class", "bg-surface text-muted rounded-card shadow-card p-4")

// A utility on a component wins, with no !important.
export const WideSave = <M>(h: Html.H<M>) => {
	const save = sx(...buttonStyle({ tone: "primary" }))
	return h.button.attrs({ type: "button", ...save, class: `${save.class ?? ""} px-6` }).children("Save")
}
