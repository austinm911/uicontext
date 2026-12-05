import type { Html } from "effect/ui/html"
import { OrgChart, type OrgPerson } from "../../../../src/OrgChart.ts"
import { only } from "../../../../src/Emit.ts"

export const People = <M>(h: Html.H<M>, people: ReadonlyArray<OrgPerson>, open: (id: string) => M) =>
	OrgChart(h, {
		props: { label: "Company", people },
		onEmit: only({ RequestedOpen: ({ id }) => open(id) }),
	})
