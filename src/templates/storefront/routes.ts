import { Route } from "effect/ui"
import { Effect, Schema } from "effect"

// Every screen of the shop has a URL, the shopper's at the top and the merchant's under /admin.
// Build links with `StoreRoute.print`, never by hand. A collection's filters, sort and page live in
// its search, so a filtered list is a link you can share, and the server renders it as it is.

export const Sort = Schema.Literals(["featured", "newest", "price-asc", "price-desc", "rating"])
export type Sort = typeof Sort.Type

const page = Schema.Int.check(Schema.isGreaterThanOrEqualTo(1)).pipe(Schema.withDecodingDefaultKey(Effect.succeed(1)))

export const StoreRoute = Route.union({
	Home: Route.make("/"),
	Collection: Route.make("/collections/:id", {
		params: { id: Schema.String },
		search: {
			sort: Sort.pipe(Schema.withDecodingDefaultKey(Effect.succeed("featured" as const))),
			/** sizes, comma separated: "S,M" */
			size: Schema.optional(Schema.String),
			color: Schema.optional(Schema.String),
			/** whole dollars */
			min: Schema.optional(Schema.Int),
			max: Schema.optional(Schema.Int),
			stock: Schema.optional(Schema.Literals(["1"])),
			q: Schema.optional(Schema.String),
			page,
		},
	}),
	Product: Route.make("/products/:handle", { params: { handle: Schema.String }, search: { variant: Schema.optional(Schema.String) } }),
	Cart: Route.make("/cart"),
	Checkout: Route.make("/checkout"),
	Confirmation: Route.make("/checkout/thank-you/:id", { params: { id: Schema.String } }),
	Account: Route.make("/account"),
	AccountOrder: Route.make("/account/orders/:id", { params: { id: Schema.String } }),
	Addresses: Route.make("/account/addresses"),
	Returns: Route.make("/account/returns"),
	Dashboard: Route.make("/admin"),
	Orders: Route.make("/admin/orders", {
		search: {
			status: Schema.optional(Schema.Literals(["unfulfilled", "fulfilled", "in_transit", "delivered", "canceled", "refunded"])),
			q: Schema.optional(Schema.String),
			page,
		},
	}),
	AdminOrder: Route.make("/admin/orders/:id", { params: { id: Schema.String } }),
	Products: Route.make("/admin/products"),
	NewProduct: Route.make("/admin/products/new"),
	ProductEditor: Route.make("/admin/products/:id", { params: { id: Schema.String } }),
	Customers: Route.make("/admin/customers"),
	Discounts: Route.make("/admin/discounts"),
	NotFound: Route.make("/*"),
})
export type StoreRoute = typeof StoreRoute.Type
export type CollectionRoute = Extract<StoreRoute, { readonly _tag: "Collection" }>
export type OrdersRoute = Extract<StoreRoute, { readonly _tag: "Orders" }>

export const href = (route: StoreRoute) => StoreRoute.print(route)
export const collectionHref = (id: string) => href(StoreRoute.Collection({ params: { id }, search: { sort: "featured", page: 1 } }))
export const productHref = (handle: string, variant?: string) =>
	href(StoreRoute.Product({ params: { handle }, search: variant === undefined ? {} : { variant } }))
export const accountOrderHref = (id: string) => href(StoreRoute.AccountOrder({ params: { id } }))
export const adminOrderHref = (id: string) => href(StoreRoute.AdminOrder({ params: { id } }))
export const ordersHref = (status?: OrdersRoute["search"]["status"]) => href(StoreRoute.Orders({ search: { page: 1, ...(status === undefined ? {} : { status }) } }))
export const productEditorHref = (id: string) => href(StoreRoute.ProductEditor({ params: { id } }))

/** The merchant's screens: they draw the admin frame instead of the shop's. */
export const isAdmin = (route: StoreRoute) =>
	route._tag === "Dashboard" || route._tag === "Orders" || route._tag === "AdminOrder" || route._tag === "Products" || route._tag === "NewProduct" ||
	route._tag === "ProductEditor" || route._tag === "Customers" || route._tag === "Discounts"

/** the sidebar's id: each page's header row draws its button on a phone */
export const SIDEBAR = "storefront-sidebar"
