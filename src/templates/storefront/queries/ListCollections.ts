import { Query } from "@effect/ui"
import { Schema } from "effect"
import { CatalogTag, Collection } from "../domain/Store.ts"
import { Store } from "../services/Store.ts"

/** The shop's collections. */
export class ListCollections extends Query.Service<ListCollections>()("store/ListCollections", {
	success: Schema.Array(Collection),
	staleTime: "30 seconds",
	tags: [CatalogTag],
}) {
	static readonly layer = this.toLayer(Store.useSync((store) => () => store.collections))
}
