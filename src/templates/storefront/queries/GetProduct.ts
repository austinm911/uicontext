import { Query } from "effect/ui"
import { Schema } from "effect"
import { CatalogTag, ProductDetail, StoreNotFound } from "../domain/Store.ts"
import { Store } from "../services/Store.ts"
import { Unreachable } from "../../shared/sample.ts"

/** A product by its handle, with its reviews and what goes with it. */
export class GetProduct extends Query.Service<GetProduct>()("store/GetProduct", {
	args: { handle: Schema.String },
	success: ProductDetail,
	error: Schema.Union([StoreNotFound, Unreachable]),
	staleTime: "30 seconds",
	tags: [CatalogTag],
}) {
	static readonly layer = this.toLayer(Store.useSync((store) => ({ handle }) => store.product(handle)))
}
