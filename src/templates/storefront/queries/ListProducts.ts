import { Query } from "effect/ui"
import { Schema } from "effect"
import { CatalogTag, Product } from "../domain/Store.ts"
import { Store } from "../services/Store.ts"
import { Unreachable } from "../../shared/sample.ts"

/** Every product, drafts and archived ones too, for the admin. */
export class ListProducts extends Query.Service<ListProducts>()("store/ListProducts", {
	success: Schema.Array(Product),
	error: Unreachable,
	staleTime: "30 seconds",
	tags: [CatalogTag],
}) {
	static readonly layer = this.toLayer(Store.useSync((store) => () => store.products))
}
