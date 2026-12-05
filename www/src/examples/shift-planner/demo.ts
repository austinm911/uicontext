import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { type Shift, ShiftPlanner } from "../../../../src/ShiftPlanner.ts"
import { sx } from "../../../../src/Sx.ts"

const styles = stylex.create({ wrap: { inlineSize: "100%" } })

const days = ["2026-03-02", "2026-03-03", "2026-03-04", "2026-03-05", "2026-03-06", "2026-03-07", "2026-03-08"]

const people = [
	{ id: "ada", name: "Ada Okafor", role: "Shift lead" },
	{ id: "tomas", name: "Tomás García", role: "Barista" },
	{ id: "priya", name: "Priya Raman", role: "Barista" },
	{ id: "wei", name: "Wei Chen", role: "Kitchen" },
	{ id: "lena", name: "Lena Fischer", role: "Weekend" },
]

const open = { start: "06:30", end: "14:30" }
const late = { start: "11:00", end: "19:00" }

// a café's week: an early and a late shift most days, more people at the weekend
const value: ReadonlyArray<Shift> = [
	...days.slice(0, 5).map((day, i) => ({ id: `a${i}`, person: "ada", day, ...open })),
	...days.slice(0, 4).map((day, i) => ({ id: `t${i}`, person: "tomas", day, ...late })),
	{ id: "t5", person: "tomas", day: days[5]!, ...open },
	...days.slice(2, 7).map((day, i) => ({ id: `p${i}`, person: "priya", day, ...late })),
	...[0, 1, 3, 4].map((d, i) => ({ id: `w${i}`, person: "wei", day: days[d]!, start: "08:00", end: "16:00" })),
	{ id: "w5", person: "wei", day: days[5]!, start: "15:00", end: "19:00" },
	{ id: "l0", person: "lena", day: days[5]!, start: "09:00", end: "17:00" },
	{ id: "l1", person: "lena", day: days[6]!, start: "09:00", end: "17:00" },
]

// press an empty cell to add a shift; arrows, Enter, Delete and Alt+arrows work in the grid
export const CafeRota = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.wrap)).children(
		ShiftPlanner(h, {
			key: "rota",
			props: { label: "Week of 2 March", days, people, value, needs: { "2026-03-07": 5, "2026-03-08": 3 }, defaultShift: open, locale: "en-GB" },
		}),
	)

export const example = { title: "A café's week" }
