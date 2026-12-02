import type { AvatarPerson } from "../../../../src/Avatar.ts"

// People for avatars, pickers and mentions. Pictures are drawn inline, a head and shoulders on a
// soft backdrop, so the examples need no image files.

const portrait = (backdrop: string, skin: string, shirt: string, hair: string) =>
	`data:image/svg+xml,${encodeURIComponent(
		`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="${backdrop}"/><path d="M10 64c2-13 11-19 22-19s20 6 22 19z" fill="${shirt}"/><circle cx="32" cy="27" r="12" fill="${skin}"/><path d="M19 26c0-9 6-14 13-14s13 5 13 14c-3-5-8-7-13-7s-10 2-13 7z" fill="${hair}"/></svg>`,
	)}`

export const ada: AvatarPerson = { id: "ada", name: "Ada Lovelace", image: portrait("#dbe7f7", "#f1c7a5", "#3b5b8c", "#4a2f22"), presence: "active" }
export const ben: AvatarPerson = { id: "ben", name: "Ben Okafor", image: portrait("#f3e3d3", "#8d5a3b", "#2f6b4f", "#1d1410"), presence: "away" }
export const mira: AvatarPerson = { id: "mira", name: "Mira Patel", presence: "dnd" }
export const sam: AvatarPerson = { id: "sam", name: "Sam Rivera", image: portrait("#e6e1f5", "#d9a57e", "#7a3e8c", "#2b1c14"), presence: "offline" }
export const kenji: AvatarPerson = { id: "kenji", name: "Kenji Watanabe" }
export const lena: AvatarPerson = { id: "lena", name: "Lena Fischer", image: portrait("#e3f1e8", "#f4d2b8", "#b0413e", "#c8a165") }
export const omar: AvatarPerson = { id: "omar", name: "Omar Haddad" }
export const priya: AvatarPerson = { id: "priya", name: "Priya Raman", presence: "active" }
export const scout: AvatarPerson = { id: "scout", name: "Scout", agent: true }

export const reviewers: ReadonlyArray<AvatarPerson> = [ada, ben, mira, sam, kenji, lena, omar]

/** Names that break layouts, and a picture that never loads. */
export const worstPeople: ReadonlyArray<AvatarPerson> = [
	{ id: "aleksandra", name: "Aleksandra Wiśniewska-Kowalczyk", presence: "active" },
	{ id: "christopher", name: "Christopher Alexander Montgomery III" },
	{ id: "j", name: "J" },
	{ id: "fox", name: "🦊 Fox" },
	{ id: "xiuying", name: "王秀英", presence: "away" },
	{ id: "ngoc-han", name: "Đặng Thị Ngọc Hân" },
	{ id: "broken", name: "Dana Whitfield", image: "/missing/dana.jpg" },
	{ id: "relay", name: "Relay Customer Escalations Assistant", agent: true },
]

/** A big workspace: 1,284 members. */
export const workspace: ReadonlyArray<AvatarPerson> = Array.from({ length: 1284 }, (_, i) => {
	const first = ["Ada", "Ben", "Mira", "Sam", "Kenji", "Lena", "Omar", "Priya", "Jo", "Rafael", "Ines", "Tomas"][i % 12]!
	const last = ["Lovelace", "Okafor", "Patel", "Rivera", "Watanabe", "Fischer", "Haddad", "Raman", "Kim", "Silva", "Novak", "Berg"][Math.floor(i / 12) % 12]!
	return { id: `m${i}`, name: `${first} ${last}` }
})
