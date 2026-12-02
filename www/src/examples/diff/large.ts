import type { Html } from "@effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Diff } from "../../../../src/kit/Diff.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"

// A generated lockfile and a long migration: big files wait for "Load the diff", and a long diff
// draws 500 lines at a time.

const styles = stylex.create({ column: { display: "flex", flexDirection: "column", gap: space.xl, inlineSize: "100%", maxInlineSize: 880 } })

const packages = Array.from({ length: 2400 }, (_, i) => `package-${String(i).padStart(4, "0")}`)
const lockBefore = packages.map((name, i) => `${name}@1.${i % 9}.${i % 13}`).join("\n")
const lockAfter = packages.map((name, i) => `${name}@1.${i % 9}.${i % 13 + (i % 5 === 0 ? 1 : 0)}`).join("\n")

const migration = Array.from({ length: 900 }, (_, i) => `INSERT INTO regions (code, name) VALUES ('R${i}', 'Region ${i}');`).join("\n")

export const LargeChanges = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.column)).children(
		Diff(h, { key: "lock", props: { id: "lockfile", agentId: "diff-lockfile", title: "lockfile.txt", before: lockBefore, after: lockAfter, collapsible: true } }),
		Diff(h, { key: "migration", props: { id: "migration", agentId: "diff-migration", title: "db/migrations/0042_regions.sql", before: "", after: migration, collapsible: true } }),
	)

export const example = {
	title: "Large changes",
	description: "Past `largeLines` (4,000 by default) a diff waits for Load the diff; a long one draws 500 lines at a time. `collapsible` folds a file away.",
	order: 3,
}
