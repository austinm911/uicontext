import type { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { sx } from "../../../../src/Sx.ts"
import { ThumbnailTile, type ThumbnailTileOptions } from "../../../../src/ThumbnailTile.ts"
import { space } from "../../../../src/tokens.stylex.ts"
import { cameraFile, longFile } from "../_shared/worst-data.ts"
import { longName } from "../_shared/upload-worst-case.ts"

const styles = stylex.create({
	grid: { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 9.5rem), 1fr))", gap: space.md, inlineSize: "100%", margin: 0, padding: 0, listStyle: "none" },
})

const files: ReadonlyArray<{ readonly id: string } & Pick<ThumbnailTileOptions<never>, "name" | "meta" | "image" | "type" | "selected">> = [
	{ id: "long", name: longName, meta: "18.4 MB · Edited by Christopher Alexander Montgomery III on 14 September 2031" },
	{ id: "camera", name: cameraFile, meta: "4.8 MB", image: { src: "/missing/IMG_20250914.jpg", alt: "" } },
	{ id: "deck", name: longFile, meta: "212 MB · Q3", selected: true },
	{ id: "none", name: "README", type: "Text" },
	{ id: "x", name: "x" },
	{ id: "rtl", name: "عقد الخدمات النهائي الموقع.pdf", meta: "1.2 ميغابايت · أمس" },
	{ id: "cjk", name: "第三季度财务报告（最终版）.xlsx", meta: "48 KB" },
]

// a 120-character name, a camera file name with no spaces, a picture that never loads, no extension, one letter, Arabic, Chinese
export const ThumbnailTileWorstCase = <M>(h: Html.H<M>) =>
	h.ul.attrs({ "aria-label": "Project files", ...sx(styles.grid) }).children(
		files.map(({ id, ...file }) => h.li.key(id).children(ThumbnailTile(h, { ...file, href: `#file-${id}` }))),
	)

export const example = { title: "Worst case", uses: "domain" }
