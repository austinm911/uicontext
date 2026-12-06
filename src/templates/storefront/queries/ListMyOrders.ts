import { Query } from "effect/ui"
import { Schema } from "effect"
import { AccountTag, Order } from "../domain/Store.ts"
import { Store } from "../services/Store.ts"
import { Unreachable } from "../../shared/sample.ts"

/** The shopper's orders, newest first. */
export class ListMyOrders extends Query.Service<ListMyOrders>()("store/ListMyOrders", {
	success: Schema.Array(Order),
	error: Unreachable,
	staleTime: "30 seconds",
	tags: [AccountTag],
}) {
	static readonly layer = this.toLayer(Store.useSync((store) => () => store.myOrders))
}
