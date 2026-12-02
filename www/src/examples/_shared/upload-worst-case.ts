import type { UploadItem } from "../../../../src/domain/Upload.ts"

// The worst realistic uploads: a hundred photos at once, a 2 GB video, a 120-character name, an
// empty file and one of a type nobody takes. The browser tests render the upload components with
// them at 320px. Test data only: no page of the site shows it.

export const longName = "Quarterly reconciliation of every vendor invoice received between July and September with late adjustments v12.pdf"

export const worstUploads: ReadonlyArray<UploadItem> = [
	{ id: "long", name: longName, size: 18_400_000, type: "application/pdf", loaded: 6_100_000, rate: 2_400_000, outcome: { _tag: "Pending", request: "long" } },
	{ id: "huge", name: "drone-survey-north-field.mov", size: 2 * 1024 * 1024 * 1024, type: "video/quicktime", loaded: 0 },
	{ id: "empty", name: "notes.txt", size: 0, type: "text/plain", loaded: 0, outcome: { _tag: "Accepted", request: "empty" } },
	{
		id: "failed",
		name: "Contrato de prestação de serviços — versão final assinada.pdf",
		size: 412_000,
		type: "application/pdf",
		loaded: 200_000,
		outcome: { _tag: "Refused", request: "failed", reason: "The server stopped answering partway through. Check your connection and try again." },
	},
	...Array.from({ length: 100 }, (_, i): UploadItem => ({
		id: `photo-${i}`,
		name: `IMG_${4000 + i}.HEIC`,
		size: 2_800_000 + i * 1_000,
		type: "image/heic",
		loaded: i < 40 ? 2_800_000 + i * 1_000 : 0,
		...(i < 40 ? { outcome: { _tag: "Accepted" as const, request: `photo-${i}` } } : {}),
	})),
]

/** What a person drops by mistake, as plain facts for the rules. */
export const worstDrops = [
	{ name: longName, size: 2_000_000, type: "application/pdf" },
	{ name: "blank.pdf", size: 0, type: "application/pdf" },
	{ name: "Logo.tiff", size: 84_000, type: "image/tiff" },
	{ name: "site-walkthrough.mov", size: 2 * 1024 * 1024 * 1024, type: "video/quicktime" },
] as const
