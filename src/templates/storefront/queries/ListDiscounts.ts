import { Query } from "effect/ui"
import { Schema } from "effect"
import { Discount, DiscountsTag } from "../domain/Store.ts"
import { Store } from "../services/Store.ts"
import { Unreachable } from "../../shared/sample.ts"

/** Every discount code. */
export class ListDiscounts extends Query.Service<ListDiscounts>()("store/ListDiscounts", {
	success: Schema.Array(Discount),
	error: Unreachable,
	staleTime: "30 seconds",
	tags: [DiscountsTag],
}) {
	static readonly layer = this.toLayer(Store.useSync((store) => () => store.discounts))
}
