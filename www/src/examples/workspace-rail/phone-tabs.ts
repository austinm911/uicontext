import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { TabBar } from "../../../../src/kit/WorkspaceRail.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner } from "../../../../src/tokens.stylex.ts"

const styles = stylex.create({
	frame: { inlineSize: "min(100%, 24rem)", overflow: "hidden", borderWidth: 1, borderStyle: "solid", borderColor: color.line, borderRadius: corner.card },
})

// On a phone the places sit along the bottom, over the home indicator; 99+ past a hundred
export const PhoneTabs = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.frame)).children(TabBar(h, {
		label: "Sections",
		current: "activity",
		places: [
			{ id: "home", label: "Home", href: "#home", icon: "home" },
			{ id: "dms", label: "DMs", href: "#dms", icon: "dms", count: 1284 },
			{ id: "activity", label: "Activity", href: "#activity", icon: "activity", count: 5 },
			{ id: "you", label: "You", href: "#you", icon: "you" },
		],
	}))

export const example = { title: "Phone tabs" }
