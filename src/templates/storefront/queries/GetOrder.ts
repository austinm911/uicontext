import { Query } from "effect/ui"
import { Schema } from "effect"
import { Order, OrdersTag, StoreNotFound } from "../domain/Store.ts"
import { Store } from "../services/Store.ts"
import { Unreachable } from "../../shared/sample.ts"

/** One order, for the admin. */
export class GetOrder extends Query.Service<GetOrder>()("store/GetOrder", {
	args: { id: Schema.String },
	success: Order,
	error: Schema.Union([StoreNotFound, Unreachable]),
	staleTime: "30 seconds",
	tags: [OrdersTag],
}) {
	static readonly layer = this.toLayer(Store.useSync((store) => ({ id }) => store.order(id)))
}
