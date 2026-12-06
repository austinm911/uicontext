import { Query } from "effect/ui"
import { Schema } from "effect"
import { CatalogTag, Product } from "../domain/Store.ts"
import { Store } from "../services/Store.ts"
import { Unreachable } from "../../shared/sample.ts"

/** The products on sale. Collections filter and sort it on the client. */
export class ListCatalog extends Query.Service<ListCatalog>()("store/ListCatalog", {
	success: Schema.Array(Product),
	error: Unreachable,
	staleTime: "30 seconds",
	tags: [CatalogTag],
}) {
	static readonly layer = this.toLayer(Store.useSync((store) => () => store.catalog))
}
