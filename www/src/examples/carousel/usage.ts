import type { Html } from "@effect/ui/html"
import { Carousel } from "../../../../src/Carousel.ts"

const photos = [
	{ id: "front", src: "/photos/front.jpg", alt: "The chair from the front" },
	{ id: "side", src: "/photos/side.jpg", alt: "The chair from the side" },
]

export const ProductPhotos = <M>(h: Html.H<M>) =>
	Carousel(h, {
		label: "Product photos",
		items: photos,
		itemKey: (p) => p.id,
		slide: (p) => h.img.attrs({ src: p.src, alt: p.alt }),
	})
