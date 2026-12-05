import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Avatar } from "../../../../src/Avatar.ts"
import { ScrollArea } from "../../../../src/ScrollArea.ts"
import { sx } from "../../../../src/Sx.ts"
import { color, corner, font, space, stroke } from "../../../../src/tokens.stylex.ts"
import { workspace } from "../_shared/people.ts"

const styles = stylex.create({
	box: { inlineSize: "min(100%, 18rem)", borderWidth: stroke.hairline, borderStyle: "solid", borderColor: color.line, borderRadius: corner.card, backgroundColor: color.panel },
	head: { paddingBlock: space.md, paddingInline: space.lg, fontSize: font.sm, fontWeight: 600, color: color.fg, borderBlockEndWidth: stroke.hairline, borderBlockEndStyle: "solid", borderBlockEndColor: color.line },
	scroll: { maxBlockSize: 280 },
	list: { margin: 0, padding: space.xs, listStyle: "none" },
	row: { display: "flex", alignItems: "center", gap: space.md, minBlockSize: 36, paddingInline: space.sm, fontSize: font.base, color: color.fg },
	name: { minInlineSize: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
})

const members = workspace.slice(0, 60)

// a channel's members: sixty people in a box the height of a few
export const ChannelMembers = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.box)).children(
		h.div.attrs(sx(styles.head)).children(`${members.length} members`),
		ScrollArea(h, {
			label: "Members",
			style: styles.scroll,
			children: [
				h.ul.attrs(sx(styles.list)).children(
					members.map((m) => h.li.key(m.id).attrs(sx(styles.row)).children(Avatar(h, { ...m, size: "xs", decorative: true }), h.span.attrs(sx(styles.name)).children(m.name))),
				),
			],
		}),
	)

export const example = { title: "A long list in a short box", uses: "avatar" }
