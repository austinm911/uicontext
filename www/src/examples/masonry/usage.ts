import type { Html } from "effect/ui/html"
import { Masonry } from "../../../../src/Masonry.ts"

interface Photo {
	readonly id: string
	readonly url: string
	readonly alt: string
	readonly width: number
	readonly height: number
}

export const Photos = <M>(h: Html.H<M>, photos: ReadonlyArray<Photo>) =>
	Masonry(h, {
		label: "Photos",
		items: photos.map((p) => ({ key: p.id, ratio: p.height / p.width })),
		item: (_, i) => h.img.attrs({ src: photos[i]!.url, alt: photos[i]!.alt }),
	})
