import type { Html } from "@effect/ui/html"
import { TurnFooter, type TurnFooterFile } from "../../../../src/kit/TurnFooter.ts"

// your app measures the turn; the footer formats it. Leave `at` out while the turn still runs.
export const Footer = <M>(h: Html.H<M>, turn: { readonly id: string; readonly ms: number; readonly endedAt: string; readonly tokens: number; readonly cost: number; readonly answer: string; readonly files: ReadonlyArray<TurnFooterFile> }) =>
	TurnFooter(h, { key: turn.id, elapsed: turn.ms, at: turn.endedAt, tokens: turn.tokens, cost: turn.cost, copy: turn.answer, files: turn.files })
