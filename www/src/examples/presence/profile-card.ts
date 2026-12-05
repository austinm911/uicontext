import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { ProfileCard } from "../../../../src/kit/Presence.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, elevation, space } from "../../../../src/tokens.stylex.ts"
import { now } from "../_shared/chat.ts"

const styles = stylex.create({
	row: { display: "flex", flexWrap: "wrap", gap: space.lg },
	card: { borderWidth: 1, borderStyle: "solid", borderColor: color.line, borderRadius: corner.card, backgroundColor: color.overlay, boxShadow: elevation.raised },
})

// What opens on a name: presence, title, a status that clears itself, and the time where they are
export const ProfileCards = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.row)).children(
		h.div.attrs(sx(styles.card)).children(ProfileCard(h, {
			person: { id: "ben", name: "Ben Okafor", title: "Platform engineer" },
			presence: "active",
			status: { emoji: "📍", text: "Lisbon (UTC+0)" },
			timeZone: "Europe/Lisbon",
			now,
			message: "#dm-ben",
		})),
		h.div.attrs(sx(styles.card)).children(ProfileCard(h, {
			person: { id: "max", name: "Maximiliana Alexandra Featherstonehaugh-Worthington", title: "Principal staff engineer, platform reliability (EMEA)" },
			presence: "dnd",
			status: { emoji: "🎧", text: "Heads down on the billing ledger", until: "2026-12-01T17:00:00Z" },
			timeZone: "Pacific/Chatham",
			now,
			message: "#dm-max",
		})),
	)

export const example = { title: "Profile card", uses: "domain" }
