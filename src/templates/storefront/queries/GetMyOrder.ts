import { Query } from "@effect/ui"
import { Schema } from "effect"
import { AccountTag, Order, StoreNotFound } from "../domain/Store.ts"
import { Store } from "../services/Store.ts"

/** One of the shopper's orders. */
export class GetMyOrder extends Query.Service<GetMyOrder>()("store/GetMyOrder", {
	args: { id: Schema.String },
	success: Order,
	error: StoreNotFound,
	staleTime: "30 seconds",
	tags: [AccountTag],
}) {
	static readonly layer = this.toLayer(Store.useSync((store) => ({ id }) => store.myOrder(id)))
}
