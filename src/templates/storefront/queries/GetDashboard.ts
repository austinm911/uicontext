import { Query } from "effect/ui"
import { Dashboard, OrdersTag } from "../domain/Store.ts"
import { Store } from "../services/Store.ts"
import { Unreachable } from "../../shared/sample.ts"

/** Thirty days of sales, orders and visits, the best sellers and what's running low. */
export class GetDashboard extends Query.Service<GetDashboard>()("store/GetDashboard", {
	success: Dashboard,
	error: Unreachable,
	staleTime: "30 seconds",
	tags: [OrdersTag],
}) {
	static readonly layer = this.toLayer(Store.useSync((store) => () => store.dashboard))
}
