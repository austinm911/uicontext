import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { ScrollArea } from "../../../../src/ScrollArea.ts"

const styles = stylex.create({ box: { maxBlockSize: 240 } })

export const Channels = <M>(h: Html.H<M>, names: ReadonlyArray<string>) =>
	ScrollArea(h, { label: "Channels", style: styles.box, children: [h.ul.children(names.map((n) => h.li.key(n).children(n)))] })
