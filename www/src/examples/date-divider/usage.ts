import type { Html } from "effect/ui/html"
import { DateDivider, groupByDay } from "../../../../src/DateDivider.ts"

export const Feed = <M>(h: Html.H<M>, messages: ReadonlyArray<{ readonly id: string; readonly sentAt: string; readonly text: string }>, now: string) =>
	groupByDay(messages, (m) => m.sentAt, { now }).map(({ label, items }) => [DateDivider(h, { label }), ...items.map((m) => h.p.key(m.id).children(m.text))])
