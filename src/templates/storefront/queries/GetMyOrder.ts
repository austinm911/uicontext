import { Query } from "effect/ui"
import { Schema } from "effect"
import { AccountTag, Order, StoreNotFound } from "../domain/Store.ts"
import { Store } from "../services/Store.ts"
import { Unreachable } from "../../shared/sample.ts"

/** One of the shopper's orders. */
export class GetMyOrder extends Query.Service<GetMyOrder>()("store/GetMyOrder", {
	args: { id: Schema.String },
	success: Order,
	error: Schema.Union([StoreNotFound, Unreachable]),
	staleTime: "30 seconds",
	tags: [AccountTag],
}) {
	static readonly layer = this.toLayer(Store.useSync((store) => ({ id }) => store.myOrder(id)))
}
