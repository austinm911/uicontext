import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { type BrowserTab, BrowserPanel } from "../../../../src/Browser.ts"
import { ComputerView } from "../../../../src/Computer.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, font, space } from "../../../../src/tokens.stylex.ts"
import { aleksandra, bot, longTitle, longUrl } from "../_shared/worst-case.ts"
import { screen } from "./screen.ts"

const styles = stylex.create({
	column: { display: "grid", gap: space.xl, inlineSize: "min(100%, 40rem)" },
	browser: { height: 320, borderRadius: corner.card, overflow: "hidden", borderWidth: 1, borderStyle: "solid", borderColor: color.line },
	page: { margin: 0, padding: space.xl, color: color.muted, fontSize: font.sm, overflowWrap: "anywhere" },
})

const unbroken = "https://portal.northwind-industries-holdings.example.com/a/9f8e7d6c5b4a3f2e1d0c9b8a7f6e5d4c3b2a1f0e9d8c7b6a5f4e3d2c1b0a9f8e7d6c5b4a3f2e1d0c"

// tabs with long titles, an address with nowhere to break, Chinese and Arabic, one loading, one with
// no mark, and twelve open at once
const tabs: ReadonlyArray<BrowserTab> = [
	{ id: "long", title: longTitle, url: longUrl, mark: { letter: "A", tone: "indigo" } },
	{ id: "unbroken", title: "Supplier portal", url: unbroken, mark: { letter: "N", tone: "green" }, loading: true },
	{ id: "cjk", title: "請求書一覧 — 株式会社サンプル", url: "https://example.jp/請求書/2026/12", mark: { letter: "請", tone: "red" } },
	{ id: "rtl", title: "الفواتير المستحقة", url: "https://example.com/ar/الفواتير", mark: { letter: "ف", tone: "orange" } },
	{ id: "bare", title: "", url: "http://192.168.0.1:8080/" },
	...Array.from({ length: 7 }, (_, i): BrowserTab => ({ id: `tab-${i}`, title: `Invoice ${4410 + i}`, url: `https://ledger.example.com/invoices/${4410 + i}`, mark: { letter: "L", tone: "blue" } })),
]

export const ComputerWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.column)).children(
		ComputerView(h, {
			props: {
				id: "worst",
				agentId: "computer-worst",
				label: `${bot.name}'s browser`,
				state: "live",
				stateLabel: "Live: working through 1,284 invoices",
				source: { _tag: "Image", src: screen(true) },
				url: unbroken,
				activity: `${bot.name} is working for ${aleksandra.name}`,
				control: "offered",
				controlNote: "Sign in to the supplier portal with the finance team's hardware key. It asks for a code from the phone on the desk by the window, then a second code from your email. I'll carry on with the October, November and December invoices when you're done.",
				recording: { state: "recording", endsAt: "2027-01-31T23:59:00Z", note: "Drafting a skill from what you showed: signing in with a hardware key and a second code" },
				actions: [
					{ id: "update", label: "Update" },
					{ id: "restart", label: "Restart the browser and reopen every tab" },
					{ id: "reset", label: "Reset computer", confirm: { title: "Reset this computer?", description: "It removes every file, sign-in and download on it. The 1,284 invoices it fetched are kept in the task." } },
					{ id: "snapshot", label: "Save a snapshot", disabled: "Snapshots are off for the Customer Escalations workspace." },
				],
				can: ["take", "return", "record"],
				timeZone: "Pacific/Chatham",
			},
		}),
		h.div.attrs(sx(styles.browser)).children(
			BrowserPanel(h, {
				label: `${bot.name}'s browser`,
				tabs,
				current: "unbroken",
				children: [h.p.attrs(sx(styles.page)).children(unbroken)],
			}),
		),
	)

export const example = { title: "Worst case" }
