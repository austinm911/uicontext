import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { ProfileCard, StatusPicker } from "../../../../src/Presence.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, elevation, space } from "../../../../src/tokens.stylex.ts"
import { bot, christopher, j, longUrl, worstNow } from "../_shared/worst-data.ts"

const styles = stylex.create({
	stack: { display: "grid", gap: space.xl },
	row: { display: "flex", flexWrap: "wrap", alignItems: "flex-start", gap: space.lg },
	picker: { inlineSize: "min(100%, 20rem)", padding: space.lg, borderWidth: 1, borderStyle: "solid", borderColor: color.line, borderRadius: corner.card, backgroundColor: color.panel },
	card: { borderWidth: 1, borderStyle: "solid", borderColor: color.line, borderRadius: corner.card, backgroundColor: color.overlay, boxShadow: elevation.raised },
})

const longStatus = { emoji: "🏖️", text: "Out of office until the end of January — for anything urgent on the Northwind renewal ask Aleksandra", until: "2027-01-31T17:00:00Z" }

// a status set at the longest, away, and notifications paused into next year at a phone's width;
// then cards with a long name and status, a URL for a status, a one-letter name with nothing else,
// an Arabic name right to left, and an agent
export const StatusAndPresenceWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.stack)).children(
		h.div.key("picker").attrs(sx(styles.picker)).children(StatusPicker(h, {
			key: "picker",
			props: { status: longStatus, away: true, pausedUntil: "2027-01-02T08:00:00Z", now: worstNow, timeZone: "Pacific/Chatham", agentId: "status:worst" },
		})),
		h.div.key("cards").attrs(sx(styles.row)).children(
			h.div.key("long").attrs(sx(styles.card)).children(ProfileCard(h, {
				person: { id: christopher.id, name: christopher.name, title: "Principal staff engineer, platform reliability and incident response (EMEA and APAC)" },
				presence: "dnd",
				status: longStatus,
				timeZone: "Pacific/Kiritimati",
				now: worstNow,
				message: "#dm-christopher",
				call: (button) => button,
			})),
			h.div.key("url").attrs(sx(styles.card)).children(ProfileCard(h, {
				person: { id: "ngoc-han", name: "Đặng Thị Ngọc Hân", title: "Designer" },
				presence: "away",
				status: { emoji: "🔗", text: longUrl },
				timeZone: "Asia/Ho_Chi_Minh",
				now: worstNow,
			})),
			h.div.key("j").attrs(sx(styles.card)).children(ProfileCard(h, { person: { id: j.id, name: j.name }, now: worstNow })),
			h.div.key("ar").attrs({ dir: "rtl", ...sx(styles.card) }).children(ProfileCard(h, {
				person: { id: "mohammed", name: "محمد عبد الرحمن", title: "مدير التسويق" },
				presence: "offline",
				status: { emoji: "🌙", text: "في إجازة" },
				timeZone: "Asia/Riyadh",
				now: worstNow,
				message: "#dm-mohammed",
			})),
			h.div.key("bot").attrs(sx(styles.card)).children(ProfileCard(h, {
				person: { id: bot.id, name: bot.name, title: "Answers escalations around the clock", agent: true },
				presence: "active",
				now: worstNow,
				message: "#dm-relay",
			})),
		),
	)

export const example = { title: "Worst case" }
