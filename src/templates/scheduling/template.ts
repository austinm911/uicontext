import type { TemplateManifest } from "../../../scripts/starters.ts"

export const template = {
	slug: "scheduling",
	order: 75,
	title: "Scheduling",
	description: "A team calendar and public booking pages: a week of everyone's events to drag and resize, a time that works across time zones, and links people book you on.",
	dir: "scheduling",
	entry: "SchedulingTemplate",
	screens: [
		{ path: "/", title: "Calendar", description: "A day, week, month or agenda of the calendars you pick, with a second time zone. Drag to add, move and resize, with Undo." },
		{ path: "/find-a-time", title: "Find a time", description: "Everyone's hours and busy time side by side, and the times that work for all, in each person's clock." },
		{ path: "/bookings", title: "Bookings", description: "What people booked on your pages, with links to move or cancel." },
		{ path: "/booking", title: "Booking pages", description: "One page per kind of meeting: its lengths, place and link, on or off." },
		{ path: "/availability", title: "Availability", description: "Weekly hours, date overrides, buffers, notice and how far ahead, with the next open times beside them." },
		{ path: "/book/:host/:type", title: "Booking page", description: "The public page: a month of open days in the visitor's zone, the times, a short form and Add to calendar." },
		{ path: "/bookings/:id/reschedule", title: "Reschedule", description: "The same page with the old time crossed out." },
		{ path: "/bookings/:id/cancel", title: "Cancel", description: "The booking, a reason, and the button." },
	],
	backend: { file: "services/Scheduling.ts", service: "Scheduling", sample: "services/seed.ts" },
	remove: ["services/seed.ts, and Scheduling.sample in services/Scheduling.ts", "The meet.example.com links a new booking gets in services/Scheduling.ts: your video service makes them"],
	preview: { fixtures: ["worst", "empty"] },
} as const satisfies TemplateManifest
