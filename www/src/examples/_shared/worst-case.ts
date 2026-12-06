// The same shape as an Actor (src/domain/Actor.ts), so examples of pieces that don't install it can
// use these people too.
interface Actor {
	readonly id: string
	readonly name: string
	readonly kind: "person" | "agent"
}

// The worst realistic data: the longest names and emails people really have, one-letter names,
// emoji and non-Latin names, missing optional fields, and counts of 0, 1 and 1,284. The browser
// tests render the record, people and conversation components with it at their real width, at
// 320px and at 200% zoom, and the Worst case switch on their demos shows it.

const person = (id: string, name: string): Actor => ({ id, name, kind: "person" })

export const aleksandra = person("aleksandra", "Aleksandra Wiśniewska-Kowalczyk")
export const christopher = person("christopher", "Christopher Alexander Montgomery III")
export const jo = person("jo", "Jo")
export const j = person("j", "J")
export const fox = person("fox", "🦊 Fox")
export const xiuying = person("xiuying", "王秀英")
export const ngocHan = person("ngoc-han", "Đặng Thị Ngọc Hân")
export const konstantin = person("konstantin", "Konstantin Oberhauser-Wettstein")
export const bot: Actor = { id: "relay", name: "Relay Customer Escalations Assistant", kind: "agent" }

export const worstActors: ReadonlyArray<Actor> = [aleksandra, christopher, jo, j, fox, xiuying, ngocHan, konstantin, bot]

export const longEmail = "bartholomew.fitzgerald@northwind-industries-holdings.example.com"
export const longUrl = "https://example.com/workspaces/acme/projects/q3-launch/docs/9f8e7d6c5b4a?tab=comments&filter=unresolved"
export const longFile = "Q3 Board Deck — FINAL (revised) v12 [approved by legal].pdf"
export const cameraFile = "IMG_20250914_183022_HDR_portrait_edited_edited.HEIC"
export const longTitle =
	"Invoice PDF cuts off long company names when the customer's legal entity includes a parenthetical registration number"
export const germanLabel = "Benachrichtigungseinstellungen"

/** "Today" for the worst case, so relative times read the same on every run. */
export const worstNow = "2026-12-01T12:00:00Z"

/** People as a `person` property's options. */
export const worstPeople = worstActors.map((a) => ({
	value: a.id,
	label: a.name,
	glyph: { _tag: "Person" as const, id: a.id, name: a.name, agent: a.kind === "agent" },
}))
