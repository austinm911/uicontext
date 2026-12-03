import { Query } from "@effect/ui"
import { AvailabilityByPerson, BookingTag } from "../domain/Scheduling.ts"
import { Scheduling } from "../services/Scheduling.ts"

/** Each person's weekly hours and booking rules, by their id. */
export class ListAvailability extends Query.Service<ListAvailability>()("scheduling/ListAvailability", {
	success: AvailabilityByPerson,
	staleTime: "1 minute",
	tags: [BookingTag],
}) {
	static readonly layer = this.toLayer(Scheduling.useSync((s) => () => s.availability))
}
