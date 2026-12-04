import { Effect, Layer } from "effect"
import { describe, expect, it } from "vitest"
import { addDays } from "../../src/dates/DateMath.ts"
import { toCsv } from "../../src/templates/analytics/components/csv.ts"
import { AnalyticsRoute } from "../../src/templates/analytics/routes.ts"
import { Analytics, AnalyticsFixture } from "../../src/templates/analytics/services/Analytics.ts"
import { funnelsOf, overviewOf } from "../../src/templates/analytics/services/generate.ts"
import { SampleLatency } from "../../src/templates/shared/sample.ts"

// The analytics sample service and its generator: steady numbers, segments that narrow them, the
// period before beside every period, and the workspace settings a backend must enforce.

const run = <A, E>(effect: Effect.Effect<A, E, Analytics>, fixture: "sample" | "worst" | "empty" = "sample") =>
	Effect.runPromise(effect.pipe(Effect.provide(Analytics.sample.pipe(Layer.provide(Layer.mergeAll(Layer.succeed(SampleLatency, 0), Layer.succeed(AnalyticsFixture, fixture)))))))

const today = "2026-11-30"
const month = { start: addDays(today, -29), end: today }

describe("analytics: generated numbers", () => {
	it("are the same on every call, and a segment is a share of the whole", () => {
		const all = overviewOf(month, today, [], true)
		expect(overviewOf(month, today, [], true)).toEqual(all)
		expect(all.days.length).toBe(30)
		// a whole month compares with the whole month before
	expect(all.previous.length).toBe(31)
		const mobile = overviewOf(month, today, [{ dimension: "device", values: ["Mobile"] }], true)
		expect(mobile.totals.visitors).toBeLessThan(all.totals.visitors * 0.45)
		expect(mobile.totals.visitors).toBeGreaterThan(all.totals.visitors * 0.28)
		// free users pay nothing
		expect(overviewOf(month, today, [{ dimension: "plan", values: ["Free"] }], true).totals.revenue).toBe(0)
	})

	it("reads a single day by the hour, with the day's totals", () => {
		const day = overviewOf({ start: today, end: today }, today, [], true)
		const whole = overviewOf({ start: addDays(today, -1), end: today }, today, [], true)
		expect(day.days.length).toBe(24)
		expect(day.days[0]!.date).toBe(`${today}T00:00:00.000Z`)
		expect(day.totals.visitors).toBe(whole.days[1]!.visitors)
	})

	it("lists sources by visitors, only those in the segment", () => {
		const o = overviewOf(month, today, [{ dimension: "source", values: ["Email", "Ads"] }], true)
		expect(o.sources.map((s) => s.source).sort()).toEqual(["Ads", "Email"])
		const all = overviewOf(month, today, [], true).sources
		expect(all.map((s) => s.visitors)).toEqual([...all.map((s) => s.visitors)].sort((a, b) => b - a))
	})

	it("narrows the funnel at every step, and retention has no weeks still ahead", () => {
		const f = funnelsOf(month, today, [], true)
		for (let i = 1; i < f.steps.length; i++) expect(f.steps[i]!.users).toBeLessThan(f.steps[i - 1]!.users)
		expect(f.cohorts.length).toBe(8)
		expect(f.cohorts.at(-1)!.retained.filter((r) => r !== null).length).toBe(1)
		expect(f.cohorts[0]!.retained.every((r) => r !== null)).toBe(true)
	})
})

describe("analytics: sample service", () => {
	it("pages, searches and filters users", () =>
		run(Effect.gen(function* () {
			const analytics = yield* Analytics
			const first = yield* analytics.users({ query: "", page: 1, pageSize: 25, segment: [], sort: "lastSeen" })
			expect([first.rows.length, first.total]).toEqual([25, 1284])
			const last = yield* analytics.users({ query: "", page: 52, pageSize: 25, segment: [], sort: "lastSeen" })
			expect(last.rows.length).toBe(1284 - 51 * 25)
			const germany = yield* analytics.users({ query: "", page: 1, pageSize: 100, segment: [{ dimension: "country", values: ["Germany"] }], sort: "revenue" })
			expect(germany.rows.every((u) => u.country === "Germany")).toBe(true)
			expect(germany.rows.map((u) => u.revenue)).toEqual([...germany.rows.map((u) => u.revenue)].sort((a, b) => b - a))
			const search = yield* analytics.users({ query: "ADAEZE OKAFOR", page: 1, pageSize: 25, segment: [], sort: "lastSeen" })
			expect(search.rows.every((u) => u.name === "Adaeze Okafor")).toBe(true)
			const detail = yield* analytics.user(first.rows[0]!.id)
			expect(detail.activity.length).toBe(28)
			expect((yield* Effect.flip(analytics.user("nobody")))._tag).toBe("AnalyticsNotFound")
		})))

	it("never shows a user seen after now", () =>
		run(Effect.gen(function* () {
			const analytics = yield* Analytics
			const page = yield* analytics.users({ query: "", page: 1, pageSize: 100, segment: [], sort: "lastSeen" })
			const now = new Date().toISOString()
			expect(page.rows.every((u) => u.lastSeen <= now && u.signedUp <= u.lastSeen)).toBe(true)
		})))

	it("has no data in a new project", () =>
		run(Effect.gen(function* () {
			const analytics = yield* Analytics
			const o = yield* analytics.overview({ range: month, segment: [] })
			expect([o.hasData, o.totals.visitors, o.pages.length]).toEqual([false, 0, 0])
			expect((yield* analytics.users({ query: "", page: 1, pageSize: 25, segment: [], sort: "lastSeen" })).total).toBe(0)
		}), "empty"))

	it("enforces seats and owners in the workspace, and shows a new key once", () =>
		run(Effect.gen(function* () {
			const analytics = yield* Analytics
			expect((yield* Effect.flip(analytics.removeMember("sienna"))).reason).toContain("can’t remove yourself")
			expect((yield* Effect.flip(analytics.invite("marcus@larkspur.studio", "member"))).reason).toContain("already in the workspace")
			const secret = yield* analytics.createKey("Warehouse sync", "read", "90")
			expect(secret.startsWith("lk_live_")).toBe(true)
			const w = yield* analytics.workspace
			expect(w.keys[0]).toMatchObject({ name: "Warehouse sync", prefix: secret.slice(0, 12), expires: "Expires in 90 days" })
			expect(JSON.stringify(w)).not.toContain(secret)
			yield* analytics.setCancelled(true)
			expect((yield* analytics.workspace).plan.cancelsOn).toBe("March 3, 2027")
		})))

	it("writes CSV and routes every screen", () => {
		expect(toCsv(["Date", "Visitors"], [["2026-11-30", 5021]])).toBe("Date,Visitors\r\n2026-11-30,5021\r\n")
		for (const route of [AnalyticsRoute.Overview(), AnalyticsRoute.User({ params: { id: "u3" } }), AnalyticsRoute.Event({ params: { name: "signed_up" } }), AnalyticsRoute.SettingsTab({ params: { tab: "keys" } })]) {
			const parsed = AnalyticsRoute.parse(AnalyticsRoute.print(route))
			expect(parsed._tag === "Some" ? parsed.value._tag : "None").toBe(route._tag)
		}
	})
})
