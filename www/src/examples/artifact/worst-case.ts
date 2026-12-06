import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { ArtifactCard } from "../../../../src/Artifact.ts"
import { sx } from "../../../../src/Sx.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { aleksandra, bot, cameraFile, germanLabel, longFile, longTitle, longUrl } from "../_shared/worst-data.ts"

const styles = stylex.create({
	stack: { display: "grid", gap: space.md, inlineSize: "min(100%, 30rem)" },
})

const none = { RequestedOpen: () => undefined, RequestedAction: () => undefined }

const actions = [
	{ id: "download", label: "Download" },
	{ id: "settings", label: germanLabel },
	{ id: "delete", label: "Delete for everyone in the workspace", consequential: true, tone: "danger" as const },
]

// a long title and an agent acting for a long name, a file name with nowhere to break, Arabic,
// a link as its origin, a missing preview and a one-letter title
const cards = [
	{
		key: "long",
		props: {
			kind: "report",
			title: longTitle,
			detail: "Version 128 · 1,284 pages · edited 3 years ago",
			attribution: { actor: bot, onBehalfOf: aleksandra },
			origin: { label: longUrl, href: longUrl },
			actions,
			pinned: true,
		},
	},
	{ key: "file", props: { kind: "file", title: cameraFile, status: "generating" as const, progress: 0.999, detail: "Uploading 4.2 GB" } },
	{ key: "rtl", props: { kind: "document", title: "تقرير الفواتير للربع الثالث", detail: "النسخة ٣", layout: "row" as const } },
	{ key: "tile", props: { kind: "image", title: longFile, layout: "tile" as const, preview: { src: "/missing/preview.png", alt: longFile } } },
	{
		key: "blocked",
		props: {
			kind: "Northwind Customer Relationship Database Export",
			title: "X",
			status: "blocked" as const,
			notice: "This export holds personal data for 10,000 customers. A workspace owner has to approve sharing it outside the European Union.",
		},
	},
]

export const ArtifactWorstCase = <M>(h: Html.H<M>) =>
	h.div.attrs(sx(styles.stack)).children(
		cards.map(({ key, props }) =>
			ArtifactCard(h, { key, props: { agentId: `artifact-worst:${key}`, id: `worst-${key}`, ...props }, onEmit: none })),
	)

export const example = { title: "Worst case" }
