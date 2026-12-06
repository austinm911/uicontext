import { Query } from "effect/ui"
import { Cart, CartTag } from "../domain/Store.ts"
import { Store } from "../services/Store.ts"
import { Unreachable } from "../../shared/sample.ts"

/** The shopper's bag, at today's prices and stock. */
export class GetCart extends Query.Service<GetCart>()("store/GetCart", {
	success: Cart,
	error: Unreachable,
	staleTime: "30 seconds",
	tags: [CartTag],
}) {
	static readonly layer = this.toLayer(Store.useSync((store) => () => store.cart))
}
