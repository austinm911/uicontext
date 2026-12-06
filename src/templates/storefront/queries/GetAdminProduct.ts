import { Query } from "effect/ui"
import { Schema } from "effect"
import { CatalogTag, Product, StoreNotFound } from "../domain/Store.ts"
import { Store } from "../services/Store.ts"
import { Unreachable } from "../../shared/sample.ts"

/** A product by id, for the editor. */
export class GetAdminProduct extends Query.Service<GetAdminProduct>()("store/GetAdminProduct", {
	args: { id: Schema.String },
	success: Product,
	error: Schema.Union([StoreNotFound, Unreachable]),
	staleTime: "30 seconds",
	tags: [CatalogTag],
}) {
	static readonly layer = this.toLayer(Store.useSync((store) => ({ id }) => store.productById(id)))
}
