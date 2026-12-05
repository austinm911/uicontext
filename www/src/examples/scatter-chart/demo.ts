import type { Html } from "effect/ui/html"
import { ScatterChart } from "../../../../src/charts/Scatter.ts"

// accounts by seats and yearly revenue, split by plan: who pays more than their size suggests
const accounts: ReadonlyArray<readonly [string, string, number, number]> = [
	["northwind", "Northwind", 42, 18_400], ["globex", "Globex", 120, 61_000], ["initech", "Initech", 18, 6_200],
	["umbrella", "Umbrella", 260, 148_000], ["hooli", "Hooli", 85, 29_500], ["vandelay", "Vandelay", 12, 3_900],
	["stark", "Stark Industries", 310, 205_000], ["wayne", "Wayne Enterprises", 190, 96_000], ["acme", "Acme", 64, 34_800],
	["soylent", "Soylent", 28, 9_100], ["tyrell", "Tyrell", 150, 118_000], ["cyberdyne", "Cyberdyne", 96, 41_200],
	["oscorp", "Oscorp", 220, 102_500], ["wonka", "Wonka", 8, 2_600], ["dunder", "Dunder Mifflin", 34, 8_700],
	["pied", "Pied Piper", 22, 12_900], ["massive", "Massive Dynamic", 270, 171_000], ["gringotts", "Gringotts", 58, 39_600],
]

const plan = (seats: number) => (seats >= 150 ? "enterprise" : seats >= 50 ? "business" : "team")

export const AccountsBySize = <M>(h: Html.H<M>) =>
	ScatterChart(h, {
		props: {
			label: "Accounts by seats and revenue",
			x: { label: "Seats", zero: true },
			y: { label: "Yearly revenue", format: { style: "currency", currency: "USD" } },
			series: [
				{ id: "team", label: "Team", points: [] as Array<{ id: string; label: string; x: number; y: number }> },
				{ id: "business", label: "Business", points: [] as Array<{ id: string; label: string; x: number; y: number }> },
				{ id: "enterprise", label: "Enterprise", points: [] as Array<{ id: string; label: string; x: number; y: number }> },
			].map((s) => ({ ...s, points: accounts.filter(([, , seats]) => plan(seats) === s.id).map(([id, label, x, y]) => ({ id, label, x, y })) })),
		},
		onEmit: { Highlighted: () => undefined, Selected: () => undefined, RequestedRetry: () => undefined },
	})

export const example = { title: "Accounts by plan" }
