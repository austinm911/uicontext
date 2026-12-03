import { Query } from "@effect/ui"
import { Schema } from "effect"
import { AccountTag, ReturnRequest } from "../domain/Store.ts"
import { Store } from "../services/Store.ts"

/** The shopper's returns, newest first. */
export class ListReturns extends Query.Service<ListReturns>()("store/ListReturns", {
	success: Schema.Array(ReturnRequest),
	staleTime: "30 seconds",
	tags: [AccountTag],
}) {
	static readonly layer = this.toLayer(Store.useSync((store) => () => store.returns))
}
