import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Share, type ShareCandidate, type ShareEntry } from "../../../../src/Share.ts"
import { sx } from "../../../../src/Sx.ts"
import { aleksandra, bot, christopher, fox, germanLabel, j, longEmail, longTitle, longUrl, ngocHan, xiuying } from "../_shared/worst-data.ts"
import { generalOptions, roles } from "./people.ts"

// A page named with a whole sentence, the longest names and an email with nowhere to break, one
// letter, emoji, Chinese and Arabic, a group of 1,284 members with a locked, inherited role, a whole
// domain, an agent, and a link with no spaces.

const styles = stylex.create({ frame: { inlineSize: "min(100%, 34rem)" } })

const entries: ReadonlyArray<ShareEntry> = [
	{ id: aleksandra.id, name: aleksandra.name, detail: "aleksandra.wisniewska-kowalczyk@northwind-industries-holdings.example.com", kind: "person", role: "full", lockedReason: "Owner", you: true },
	{ id: christopher.id, name: christopher.name, detail: longEmail, kind: "person", role: "edit" },
	{ id: j.id, name: j.name, kind: "person", role: "view" },
	{ id: fox.id, name: fox.name, detail: "fox@example.com", kind: "person", role: "comment" },
	{ id: xiuying.id, name: xiuying.name, detail: "xiuying@example.com", kind: "person", role: "edit" },
	{ id: "everyone", name: "Everyone at Northwind Industries Holdings", detail: "1,284 members", kind: "group", role: "comment", source: `Inherited from ${germanLabel}`, lockedReason: `Change it on ${germanLabel}` },
	{ id: "domain", name: "northwind-industries-holdings.example.com", kind: "domain", role: "view" },
	{ id: bot.id, name: bot.name, detail: "Agent · acts with this access", kind: "agent", role: "view" },
]

const candidates: ReadonlyArray<ShareCandidate> = [
	{ id: ngocHan.id, name: ngocHan.name, detail: "ngoc.han@example.com", kind: "person" },
	{ id: "layla", name: "ليلى عبد الرحمن الهاشمي", detail: "layla@example.com", kind: "person" },
	{ id: "all", name: "All staff", detail: "10,000 members", kind: "group" },
]

export const SharingWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.frame)).children(
		Share(h, {
			props: {
				agentId: "share-worst",
				objectName: longTitle,
				roles,
				maxRole: "full",
				defaultRole: "view",
				entries,
				candidates,
				inviteEmails: true,
				general: { value: "link", role: "view", options: generalOptions },
				can: ["manage"],
				link: longUrl,
				layout: "inline",
			},
		}),
	)

export const example = { title: "Worst case" }
