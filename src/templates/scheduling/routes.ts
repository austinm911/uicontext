import { Route } from "effect/ui"
import { Schema } from "effect"

// Every screen has a URL. The calendar, finding a time and the booking settings are the team's;
// `/book/...` and `/bookings/...` are public pages a visitor opens from a link, drawn without the
// app's sidebar. Build links with `SchedulingRoute.print`, never by hand.
export const SchedulingRoute = Route.union({
	/** the team calendar */
	Calendar: Route.make("/"),
	FindTime: Route.make("/find-a-time"),
	/** booking pages: the event types */
	EventTypes: Route.make("/booking"),
	Availability: Route.make("/availability"),
	Bookings: Route.make("/bookings"),
	/** the public page for one event type */
	Book: Route.make("/book/:host/:type", { params: { host: Schema.String, type: Schema.String } }),
	Reschedule: Route.make("/bookings/:id/reschedule", { params: { id: Schema.String } }),
	Cancel: Route.make("/bookings/:id/cancel", { params: { id: Schema.String } }),
	NotFound: Route.make("/*"),
})
export type SchedulingRoute = typeof SchedulingRoute.Type

export const bookHref = (host: string, type: string) => SchedulingRoute.print(SchedulingRoute.Book({ params: { host, type } }))
export const rescheduleHref = (id: string) => SchedulingRoute.print(SchedulingRoute.Reschedule({ params: { id } }))
export const cancelHref = (id: string) => SchedulingRoute.print(SchedulingRoute.Cancel({ params: { id } }))

/** The routes a visitor reaches from a link: no sidebar, no sign-in. */
export const isPublic = (route: SchedulingRoute) => route._tag === "Book" || route._tag === "Reschedule" || route._tag === "Cancel"

/** the sidebar's id: each page's header row draws its button on a phone */
export const SIDEBAR = "scheduling-sidebar"
