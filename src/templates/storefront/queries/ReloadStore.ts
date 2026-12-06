import { Command, Component } from "effect/ui"
import { Effect, Option } from "effect"
import { AsyncResult } from "effect/reactivity"
import { GetAdminProduct } from "./GetAdminProduct.ts"
import { GetCart } from "./GetCart.ts"
import { GetDashboard } from "./GetDashboard.ts"
import { GetMyOrder } from "./GetMyOrder.ts"
import { GetOrder } from "./GetOrder.ts"
import { GetProduct } from "./GetProduct.ts"
import { ListAddresses } from "./ListAddresses.ts"
import { ListCatalog } from "./ListCatalog.ts"
import { ListCollections } from "./ListCollections.ts"
import { ListCustomers } from "./ListCustomers.ts"
import { ListDiscounts } from "./ListDiscounts.ts"
import { ListMyOrders } from "./ListMyOrders.ts"
import { ListOrders } from "./ListOrders.ts"
import { ListProducts } from "./ListProducts.ts"
import { ListReturns } from "./ListReturns.ts"

/** Whether a read failed because what it asked for isn't there, rather than because the shop couldn't be reached. */
export const isMissing = (result: AsyncResult.AsyncResult<unknown, { readonly _tag: string }>) =>
	AsyncResult.isFailure(result) && Option.exists(AsyncResult.error(result), (e) => e._tag === "StoreNotFound")

/** Asks for every read again: Try again after a failed load. */
export const ReloadStore = Command.make("store/ReloadStore", {}, () =>
	Effect.as(Effect.all([
		ListCatalog.invalidate(), ListCollections.invalidate(), GetProduct.invalidate(), GetCart.invalidate(),
		ListMyOrders.invalidate(), GetMyOrder.invalidate(), ListAddresses.invalidate(), ListReturns.invalidate(),
		GetDashboard.invalidate(), ListProducts.invalidate(), GetAdminProduct.invalidate(), ListOrders.invalidate(), GetOrder.invalidate(),
		ListCustomers.invalidate(), ListDiscounts.invalidate(),
	]), Component.noop))
