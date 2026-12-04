import type { TemplateManifest } from "../../../scripts/starters.ts"

export const template = {
	slug: "storefront",
	order: 80,
	title: "Storefront",
	description: "A shop and its admin: browse, filter and buy with a bag that answers at once, a checkout that ships anywhere, and the orders, products and discounts behind it.",
	dir: "storefront",
	entry: "StorefrontTemplate",
	screens: [
		{ path: "/", title: "Home", description: "The hero, the collections and the best sellers, each with quick view." },
		{ path: "/collections/:id", title: "Collection", description: "A grid narrowed by price, size, color and stock, sorted, with Load more; every filter is in the URL." },
		{ path: "/products/:handle", title: "Product", description: "A gallery that swipes and zooms, color and size with what’s sold out, delivery dates, reviews and related products." },
		{ path: "/cart", title: "Bag", description: "Edit quantities, remove with Undo, apply a code and estimate shipping. The bag also slides over every page." },
		{ path: "/checkout", title: "Checkout", description: "Contact, an address that follows the country, delivery, and a slot for your payment provider; then review and place." },
		{ path: "/account", title: "Account", description: "Orders with tracking, addresses and returns." },
		{ path: "/admin", title: "Admin home", description: "Sales, orders and conversion over 30 days, what to fulfill and what’s running low." },
		{ path: "/admin/orders/:id", title: "Order", description: "Items, fulfill with tracking, refund by item, cancel, notes and the timeline." },
		{ path: "/admin/products/:id", title: "Product editor", description: "Pictures, sizes and colors with a variant grid for price and stock, and search listing." },
		{ path: "/admin/discounts", title: "Discounts", description: "Codes by percent, amount or free shipping, with limits and end dates." },
	],
	backend: { file: "services/Store.ts", service: "Store", sample: "services/seed.ts" },
	remove: ["services/seed.ts, and Store.sample in services/Store.ts", "components/ProductArt.ts once your products have photos: ProductImage shows them"],
	preview: { fixtures: ["worst", "empty"] },
} as const satisfies TemplateManifest
