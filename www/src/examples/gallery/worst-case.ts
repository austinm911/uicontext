import { UiSchema } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Schema } from "effect"
import { Gallery } from "../../../../src/Gallery.ts"
import type { Item } from "../../../../src/Property.ts"
import { only } from "../../../../src/Emit.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { picture } from "../_shared/pictures.ts"
import { germanLabel, longTitle, longUrl, worstPeople } from "../_shared/worst-data.ts"
import { accountFields } from "./accounts.ts"

const styles = stylex.create({ stack: { display: "grid", gap: space.lg, inlineSize: "100%" } })

// owners with long, one-letter, emoji and Chinese names, and an agent
const fields = accountFields.map((f) => (f.key === "owner" ? { ...f, options: worstPeople } : f))

// a cover that fails to load
const broken = "data:image/png;base64,AAAA"

// a name longer than the card, a url and a German word with nowhere to break, Arabic and Japanese, one
// letter, no cover, a broken one, one far taller than its box, ARR of zero and of billions, every field empty; then 54 more cards
const accounts: ReadonlyArray<Item> = [
	{ id: "w1", title: longTitle, values: { cover: [picture(160, 90, 0)], tier: "enterprise", owner: "christopher", arr: 9_999_999_999, website: longUrl, health: 5 } },
	{ id: "w2", title: germanLabel, values: { cover: [broken], tier: "growth", owner: "j", arr: 0, website: null, health: 1 } },
	{ id: "w3", title: "شركة الخليج للتوريدات", values: { cover: [], tier: "starter", owner: "relay", arr: 48_000, website: "https://example.com", health: 3 } },
	{ id: "w4", title: "株式会社アクメ 🏯", values: { cover: [picture(90, 400, 2)], tier: "enterprise", owner: "xiuying", arr: 1_284_000, website: null, health: 4 } },
	{ id: "w5", title: "X", values: { cover: [], tier: null, owner: null, arr: null, website: null, health: null } },
	...Array.from({ length: 54 }, (_, i): Item => ({
		id: `a${i}`,
		title: `Acme account ${i + 1}`,
		values: { cover: [picture(160, 90, i)], tier: "growth", owner: worstPeople[i % worstPeople.length]!.value, arr: 1000 * (i + 1), website: null, health: (i % 5) + 1 },
	})),
]

const Message = UiSchema.TaggedEnum({ RequestedOpenAccount: { item: Schema.String } })

export const GalleryWorstCase = Html.component({
	name: "GalleryWorstCase",
	model: Schema.Struct({ opened: Schema.NullOr(Schema.String) }),
	message: Message,
}).make({
	init: () => ({ opened: null }),
	update: { RequestedOpenAccount: ($, { item }) => $.evolve({ opened: item }) },
	view: (h) =>
		h.div.attrs(sx(styles.stack)).children(
			Gallery(h, {
				props: {
					label: "Accounts",
					agentId: "gallery:worst",
					records: accounts,
					fields,
					view: { cover: "cover" },
					cardFields: 4,
					create: "New account",
					locale: "en-US",
				},
				onEmit: only({ RequestedOpen: ({ item }) => Message.RequestedOpenAccount({ item }) }),
			}),
		),
})

export const example = { title: "Worst case", stage: "fill" }
