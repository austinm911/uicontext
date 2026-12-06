import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Shift, ShiftPlanner } from "../../../../src/ShiftPlanner.ts"
import { sx } from "../../../../src/Sx.ts"

// Two weeks for a hospital ward: long, one-letter, Chinese, Arabic and emoji names; a role that
// runs on and none at all; three shifts in one cell, two that overlap, nights past midnight, a
// week of 84 hours, a 24-hour shift; a weekend that needs 12 and gets 2, a day that needs 1,284;
// a person with no shifts.

const styles = stylex.create({ wrap: { inlineSize: "100%" } })

const days = Array.from({ length: 14 }, (_, i) => `2026-12-${String(7 + i).padStart(2, "0")}`)

const people = [
	{ id: "christopher", name: "Christopher Alexander Montgomery III", role: "Senior registered nurse, intensive care and high-dependency unit" },
	{ id: "aleksandra", name: "Aleksandra Wiśniewska-Kowalczyk", role: "Charge nurse" },
	{ id: "j", name: "J" },
	{ id: "xiuying", name: "王秀英", role: "护士" },
	{ id: "mohammed", name: "محمد عبد الرحمن الهاشمي", role: "ممرض" },
	{ id: "fox", name: "🦊 Fox", role: "Agency" },
	{ id: "konstantin", name: "Konstantin Oberhauser-Wettstein", role: "Krankenpflegehelfer" },
	{ id: "nobody", name: "Đặng Thị Ngọc Hân", role: "On leave" },
]

const night = { start: "19:00", end: "07:30" }
const day = { start: "07:00", end: "19:30" }

const value: ReadonlyArray<Shift> = [
	// seven twelve-hour days in a row, 84 hours a week
	...days.slice(0, 7).map((d, i) => ({ id: `c${i}`, person: "christopher", day: d, ...day })),
	// three in one day, two of them overlapping
	{ id: "a0", person: "aleksandra", day: days[1]!, start: "06:00", end: "10:00" },
	{ id: "a1", person: "aleksandra", day: days[1]!, start: "09:00", end: "13:00" },
	{ id: "a2", person: "aleksandra", day: days[1]!, start: "18:00", end: "23:45" },
	// nights past midnight
	...days.slice(2, 9).map((d, i) => ({ id: `x${i}`, person: "xiuying", day: d, ...night })),
	{ id: "j0", person: "j", day: days[0]!, start: "12:00", end: "12:15" },
	...days.slice(7).map((d, i) => ({ id: `m${i}`, person: "mohammed", day: d, ...day })),
	{ id: "f0", person: "fox", day: days[13]!, start: "00:00", end: "00:00" },
	...[3, 4, 10, 11].map((n, i) => ({ id: `k${i}`, person: "konstantin", day: days[n]!, start: "07:00", end: "15:30" })),
]

const Message = UiSchema.TaggedEnum({ Edited: { shifts: Schema.Array(Shift) } })

export const ShiftPlannerWorstCase = Html.component({
	name: "ShiftPlannerWorstCase",
	model: Schema.Struct({ shifts: Schema.Array(Shift) }),
	message: Message,
}).make({
	init: () => ({ shifts: value }),
	update: { Edited: ($, { shifts }) => $.evolve({ shifts }) },
	view: (h, model) =>
		h.div.attrs(sx(styles.wrap)).children(
			ShiftPlanner(h, {
				key: "ward",
				props: {
					label: "Ward 7B, 7 to 20 December",
					days,
					people,
					value: model.shifts,
					needs: { [days[5]!]: 12, [days[6]!]: 12, [days[0]!]: 1284 },
					maxHours: 48,
					defaultShift: day,
					id: "ward",
					locale: "en-GB",
				},
				onEmit: { RequestedChange: ({ value }) => Message.Edited({ shifts: value }) },
			}),
		),
})

export const example = { title: "Worst case" }
