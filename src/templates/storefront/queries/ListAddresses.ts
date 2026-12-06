import { Query } from "effect/ui"
import { Schema } from "effect"
import { AccountTag, SavedAddress } from "../domain/Store.ts"
import { Store } from "../services/Store.ts"
import { Unreachable } from "../../shared/sample.ts"

/** The shopper's saved addresses. */
export class ListAddresses extends Query.Service<ListAddresses>()("store/ListAddresses", {
	success: Schema.Array(SavedAddress),
	error: Unreachable,
	staleTime: "30 seconds",
	tags: [AccountTag],
}) {
	static readonly layer = this.toLayer(Store.useSync((store) => () => store.addresses))
}
