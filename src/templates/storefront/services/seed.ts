import { sampleNow } from "../../shared/clock.ts"
import type { SampleTime } from "../../shared/sample.ts"
import { deliveryOptions, totalsOf } from "../domain/Shop.ts"
import type {
	Address, Cart, Collection, Customer, Discount, Kind, Order, OrderEvent, OrderLine, Product, ReturnRequest, Review, SavedAddress, Variant,
} from "../domain/Store.ts"

// The sample shop: 40 products in ten kinds, their reviews, a year of customers and a month of
// orders, discount codes, and the signed-in shopper's addresses, orders and a return. Everything is
// drawn from a fixed seed, so the demo reads the same on every load and in every test. Times are
// written against `sampleNow` and moved to today by the service.

export interface StoreState {
	readonly products: ReadonlyArray<Product>
	readonly collections: ReadonlyArray<Collection>
	readonly reviews: ReadonlyArray<Review>
	readonly customers: ReadonlyArray<Omit<Customer, "orders" | "spent" | "lastOrder">>
	readonly orders: ReadonlyArray<Order>
	readonly discounts: ReadonlyArray<Discount>
	readonly cart: Cart
	readonly addresses: ReadonlyArray<SavedAddress>
	readonly returns: ReadonlyArray<ReturnRequest>
	/** visits a day, for the conversion chart; the newest last */
	readonly sessions: ReadonlyArray<number>
}

/** The signed-in shopper. */
export const shopper = { id: "c1", name: "Lucía Romero", email: "lucia.romero@example.com" }

/** The merchant's team, who fulfill and refund. */
export const staff = "Jonah Reyes"

/** A seeded generator: the same numbers in the same order every time. */
const prng = (seed: number) => {
	let a = seed >>> 0
	return () => {
		a = (a + 0x6d2b79f5) >>> 0
		let t = a
		t = Math.imul(t ^ (t >>> 15), t | 1)
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
		return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296
	}
}

const DAY = 86_400_000
/** A time `days` before `sampleNow`, at `hour` UTC. */
const ago = (days: number, hour = 15, minute = 0) => {
	const d = new Date(Date.parse(sampleNow) - days * DAY)
	d.setUTCHours(hour, minute, 0, 0)
	return d.toISOString()
}

const apparel = ["XS", "S", "M", "L", "XL", "XXL"]
const slug = (title: string) => title.toLowerCase().replaceAll("&", "and").replaceAll(/[^a-z0-9]+/gu, "-").replaceAll(/^-|-$/gu, "")

interface Spec {
	readonly title: string
	readonly kind: Kind
	readonly price: number
	readonly compareAt?: number
	readonly colors: ReadonlyArray<string>
	readonly sizes?: ReadonlyArray<string>
	/** a size's price over the base, in dollars */
	readonly upcharge?: Readonly<Record<string, number>>
	readonly description: string
	readonly details: ReadonlyArray<string>
	/** variants with nothing left, as "size/color" ("*" for any) */
	readonly soldOut?: ReadonlyArray<string>
	/** variants with one to three left */
	readonly low?: ReadonlyArray<string>
	/** pairs that aren't made */
	readonly notMade?: ReadonlyArray<string>
	readonly tags?: ReadonlyArray<string>
	readonly status?: Product["status"]
	readonly age: number
}

const specs: ReadonlyArray<Spec> = [
	// tees
	{ title: "Everyday Crew Tee", kind: "tee", price: 34, colors: ["Bone", "Ink", "Sage", "Clay"], sizes: apparel, upcharge: { XXL: 4 }, age: 70,
		description: "A midweight cotton tee cut a little long, with a collar that keeps its shape wash after wash.",
		details: ["180 gsm combed cotton", "Pre-shrunk; true to size", "Machine wash cold"], low: ["M/Clay", "S/Sage"], soldOut: ["XS/Clay"], tags: ["bestseller"] },
	{ title: "Heavyweight Pocket Tee", kind: "tee", price: 42, colors: ["Oat", "Charcoal", "Forest"], sizes: apparel, upcharge: { XXL: 4 }, age: 12,
		description: "Thick, dense cotton with a single chest pocket and a boxy fit that drapes rather than clings.",
		details: ["260 gsm cotton jersey", "Boxy fit; size down for a closer fit", "Garment dyed"], soldOut: ["L/Oat", "XL/Oat"] },
	{ title: "Slub Linen Tee", kind: "tee", price: 48, compareAt: 58, colors: ["Cream", "Sky", "Rose"], sizes: apparel, age: 40,
		description: "Linen and cotton with a soft slub texture, for warm days and layering under an open shirt.",
		details: ["55% linen, 45% cotton", "Relaxed fit", "Wash cold, hang dry"], low: ["M/Sky"], notMade: ["XXL/Rose"] },
	{ title: "Long-Sleeve Rib Tee", kind: "tee", price: 46, colors: ["Ink", "Bone", "Plum"], sizes: apparel, age: 6,
		description: "A fitted rib knit with long sleeves and a narrow crew neck. Wears alone or under a sweater.",
		details: ["2×2 rib cotton with a little stretch", "Slim fit", "Machine wash cold"], soldOut: ["S/Plum"] },
	// sweaters
	{ title: "Merino Crewneck", kind: "sweater", price: 128, colors: ["Oat", "Navy", "Moss"], sizes: apparel, age: 55,
		description: "Fine-gauge merino that's warm without bulk, with rib cuffs and a clean, classic crew.",
		details: ["100% extra-fine merino wool", "Regular fit", "Hand wash or wool cycle"], low: ["L/Navy"], tags: ["bestseller"] },
	{ title: "Brushed Fleece Sweatshirt", kind: "sweater", price: 88, colors: ["Fog", "Charcoal", "Sage", "Rust"], sizes: apparel, upcharge: { XXL: 6 }, age: 30,
		description: "Loopback cotton brushed soft inside, with a raglan sleeve and a hem that sits at the hip.",
		details: ["400 gsm brushed cotton fleece", "Relaxed fit", "Machine wash cold"], soldOut: ["*/Rust"] },
	{ title: "Fisherman Cable Knit", kind: "sweater", price: 168, compareAt: 198, colors: ["Cream", "Ochre"], sizes: apparel, age: 90,
		description: "A heavy cable knit in undyed wool, made to be worn for decades and handed down after that.",
		details: ["100% lambswool", "Generous fit", "Dry clean or hand wash"], soldOut: ["XS/Cream"], low: ["M/Ochre"] },
	{ title: "Waffle Knit Half-Zip", kind: "sweater", price: 108, colors: ["Ink", "Clay"], sizes: apparel, age: 3,
		description: "A thermal waffle knit with a short zip at the neck, for cold mornings and long walks.",
		details: ["Cotton and recycled polyester", "Regular fit", "Machine wash cold"] },
	// beanies
	{ title: "Ribbed Merino Beanie", kind: "beanie", price: 32, colors: ["Ochre", "Ink", "Rust", "Fog"], sizes: ["One size"], age: 48,
		description: "A close-fitting rib knit with a deep fold, in merino that stays warm when it's damp.",
		details: ["100% merino wool", "Fits most adults", "Hand wash"], low: ["One size/Rust"], tags: ["gift"] },
	{ title: "Chunky Fold Beanie", kind: "beanie", price: 38, colors: ["Cream", "Moss"], sizes: ["One size"], age: 20,
		description: "Thick, slouchy and soft, with a double fold for extra warmth over the ears.",
		details: ["Wool and alpaca blend", "Slouchy fit", "Hand wash"] },
	{ title: "Fisherman Watch Cap", kind: "beanie", price: 28, compareAt: 36, colors: ["Navy", "Clay"], sizes: ["One size"], age: 120,
		description: "The short, shallow cap dockworkers wore, sitting just above the ears.",
		details: ["Recycled wool blend", "Shallow fit", "Hand wash"], soldOut: ["One size/Clay"] },
	{ title: "Alpaca Blend Beanie", kind: "beanie", price: 44, colors: ["Rose", "Charcoal"], sizes: ["One size"], age: 8,
		description: "Brushed alpaca with a soft halo, light on the head and remarkably warm.",
		details: ["60% alpaca, 40% wool", "Relaxed fit", "Hand wash cold"], tags: ["gift"] },
	// caps
	{ title: "Washed Cotton Cap", kind: "cap", price: 36, colors: ["Sage", "Navy", "Bone"], sizes: ["One size"], age: 65,
		description: "A soft, unstructured cap washed for a lived-in feel, with a brass buckle at the back.",
		details: ["Cotton twill", "Adjustable strap", "Spot clean"] },
	{ title: "Six-Panel Corduroy Cap", kind: "cap", price: 40, colors: ["Rust", "Forest"], sizes: ["One size"], age: 25,
		description: "Fine-wale corduroy in six panels, with a curved brim and a low crown.",
		details: ["Cotton corduroy", "Adjustable strap", "Spot clean"], low: ["One size/Forest"] },
	{ title: "Nylon Camp Cap", kind: "cap", price: 42, colors: ["Ink", "Sky"], sizes: ["One size"], age: 10,
		description: "A light, quick-drying cap with a flat brim and a mesh lining for hot days on the trail.",
		details: ["Recycled ripstop nylon", "Adjustable", "Packs flat"] },
	{ title: "Waxed Canvas Cap", kind: "cap", price: 45, compareAt: 52, colors: ["Ochre", "Charcoal"], sizes: ["One size"], age: 140,
		description: "Waxed cotton that shrugs off a shower and darkens with wear.",
		details: ["Waxed cotton canvas", "Adjustable strap", "Re-wax yearly"] },
	// totes
	{ title: "Market Canvas Tote", kind: "tote", price: 38, colors: ["Bone", "Ink"], age: 80,
		description: "Heavy canvas with long handles and an inside pocket, sized for a week of groceries.",
		details: ["18 oz cotton canvas", "15 × 16 × 6 in", "Spot clean"], tags: ["bestseller"] },
	{ title: "Waxed Shopper Tote", kind: "tote", price: 72, colors: ["Moss", "Rust"], age: 35,
		description: "Waxed canvas with leather handles that soften and darken with use.",
		details: ["Waxed cotton, leather handles", "16 × 14 × 5 in", "Wipe clean"] },
	{ title: "Everyday Zip Tote", kind: "tote", price: 86, colors: ["Navy", "Clay"], age: 15,
		description: "A tote that closes: a full zip, a laptop sleeve and a key clip.",
		details: ["Recycled nylon twill", "Fits a 15-inch laptop", "Wipe clean"], low: ["*/Clay"] },
	{ title: "Mini Crossbody Tote", kind: "tote", price: 54, colors: ["Rose", "Oat"], age: 4,
		description: "A small tote with a long strap that clips off, for the essentials and nothing else.",
		details: ["Cotton canvas", "9 × 8 × 3 in", "Removable strap"] },
	// backpacks
	{ title: "Daypack 18L", kind: "backpack", price: 128, colors: ["Ink", "Forest", "Clay"], age: 60,
		description: "A clean, everyday pack with a padded laptop sleeve and a quick-access front pocket.",
		details: ["18 liters", "Recycled nylon, water-resistant", "Fits a 16-inch laptop"], tags: ["bestseller"], low: ["*/Forest"] },
	{ title: "Roll-Top Commuter Pack", kind: "backpack", price: 164, colors: ["Charcoal", "Ochre"], age: 28,
		description: "A roll-top that grows from 20 to 26 liters and keeps the rain out on the ride in.",
		details: ["20–26 liters", "Waterproof tarpaulin", "Reflective details"] },
	{ title: "Canvas Rucksack", kind: "backpack", price: 142, compareAt: 168, colors: ["Oat", "Navy"], age: 100,
		description: "A drawstring rucksack under a buckled flap, in canvas and leather.",
		details: ["22 liters", "Waxed canvas, leather trim", "Padded back"], soldOut: ["*/Oat"] },
	{ title: "Packable Trail Pack", kind: "backpack", price: 68, colors: ["Sky", "Rust"], age: 2,
		description: "A light pack that folds into its own pocket, for travel days and summit pushes.",
		details: ["16 liters", "Ripstop nylon", "Weighs 9 oz"] },
	// mugs
	{ title: "Stoneware Mug, 12 oz", kind: "mug", price: 24, colors: ["Bone", "Sage", "Clay", "Ink"], age: 75,
		description: "A thrown stoneware mug with a thumb-rest handle and a glaze that pools at the base.",
		details: ["Holds 12 oz", "Dishwasher and microwave safe", "Each glaze varies"], tags: ["gift", "bestseller"] },
	{ title: "Speckled Latte Mug", kind: "mug", price: 28, colors: ["Cream", "Fog"], age: 18,
		description: "A wide, low mug with a speckled glaze, for a latte with room for the foam.",
		details: ["Holds 14 oz", "Dishwasher safe", "Made by hand"] },
	{ title: "Enamel Camp Mug", kind: "mug", price: 22, colors: ["Navy", "Forest", "Bone"], age: 110,
		description: "Enamelled steel that goes from the stove to the table to the tent.",
		details: ["Holds 12 oz", "Stovetop safe", "Hand wash"], soldOut: ["*/Forest"] },
	{ title: "Diner Mug Set of Two", kind: "mug", price: 36, colors: ["Oat", "Rose"], age: 7,
		description: "Thick-walled mugs that keep coffee hot, in a pair.",
		details: ["Holds 10 oz each", "Dishwasher safe", "Set of two"], tags: ["gift"] },
	// bottles
	{ title: "Insulated Bottle, 20 oz", kind: "bottle", price: 38, colors: ["Sage", "Ink", "Clay", "Fog"], age: 50,
		description: "Double-wall steel keeps water cold for a day and coffee hot all morning.",
		details: ["Holds 20 oz", "Cold 24 h, hot 12 h", "Hand wash"], tags: ["bestseller"] },
	{ title: "Insulated Bottle, 32 oz", kind: "bottle", price: 46, colors: ["Navy", "Moss"], age: 22,
		description: "The big one, for long days out, with a wide mouth that takes ice.",
		details: ["Holds 32 oz", "Cold 24 h, hot 12 h", "Hand wash"] },
	{ title: "Glass Carafe", kind: "bottle", price: 42, colors: ["Sky"], age: 85,
		description: "Thin glass with a cup that doubles as the lid, for water by the bed.",
		details: ["Holds 34 oz", "Borosilicate glass", "Dishwasher safe"], soldOut: ["*/*"] },
	{ title: "Steel Travel Flask", kind: "bottle", price: 34, compareAt: 40, colors: ["Charcoal", "Rust"], age: 130,
		description: "A narrow flask that slips into a bag's side pocket and doesn't leak.",
		details: ["Holds 16 oz", "Leakproof lid", "Hand wash"] },
	// candles
	{ title: "Cedar & Smoke Candle", kind: "candle", price: 32, colors: ["Charcoal", "Bone"], sizes: ["8 oz", "14 oz"], upcharge: { "14 oz": 16 }, age: 45,
		description: "Cedarwood, vetiver and a thread of smoke, poured into a reusable stoneware vessel.",
		details: ["Coconut and soy wax", "Burns 50 h (8 oz) or 90 h (14 oz)", "Cotton wick"], tags: ["gift"] },
	{ title: "Fig Leaf Candle", kind: "candle", price: 32, colors: ["Sage"], sizes: ["8 oz", "14 oz"], upcharge: { "14 oz": 16 }, age: 14,
		description: "Green fig and crushed leaves, fresh and a little sweet.",
		details: ["Coconut and soy wax", "Burns 50 h (8 oz) or 90 h (14 oz)", "Cotton wick"], low: ["14 oz/Sage"] },
	{ title: "Orange Grove Candle", kind: "candle", price: 32, colors: ["Ochre"], sizes: ["8 oz", "14 oz"], upcharge: { "14 oz": 16 }, age: 5,
		description: "Bitter orange, neroli and warm wood.",
		details: ["Coconut and soy wax", "Burns 50 h (8 oz) or 90 h (14 oz)", "Cotton wick"], soldOut: ["8 oz/Ochre"] },
	{ title: "Sea Salt Candle", kind: "candle", price: 28, compareAt: 32, colors: ["Sky", "Bone"], sizes: ["8 oz", "14 oz"], upcharge: { "14 oz": 14 }, age: 95,
		description: "Salt air, driftwood and a hint of sage.",
		details: ["Coconut and soy wax", "Burns 50 h (8 oz) or 90 h (14 oz)", "Cotton wick"] },
	// vases
	{ title: "Bud Vase", kind: "vase", price: 32, colors: ["Bone", "Clay", "Ink"], age: 58,
		description: "A small stoneware vase for one stem, or three.",
		details: ["5 in tall", "Watertight glaze inside", "Made by hand"], tags: ["gift"] },
	{ title: "Ribbed Ceramic Vase", kind: "vase", price: 58, colors: ["Sage", "Oat"], age: 26,
		description: "Fine vertical ribs catch the light around a full, rounded body.",
		details: ["9 in tall", "Watertight", "Made by hand"], low: ["*/Sage"] },
	{ title: "Tall Cylinder Vase", kind: "vase", price: 72, colors: ["Fog", "Rust"], age: 11,
		description: "A tall, straight vase for branches and long stems.",
		details: ["14 in tall", "Watertight", "Made by hand"] },
	{ title: "Low Bowl Vase", kind: "vase", price: 64, compareAt: 78, colors: ["Cream", "Moss"], age: 150,
		description: "A wide, shallow vessel with a flower frog, for an arrangement that sits low on the table.",
		details: ["4 in tall, 10 in across", "Brass flower frog included", "Made by hand"], status: "active" },
]

const matches = (rules: ReadonlyArray<string> | undefined, size: string | null, color: string | null) =>
	(rules ?? []).some((rule) => {
		const [s, c] = rule.split("/")
		return (s === "*" || s === (size ?? "*")) && (c === "*" || c === (color ?? "*"))
	})

const skuPart = (text: string) => text.replaceAll(/[^A-Za-z0-9]/gu, "").slice(0, 3).toUpperCase()

const buildProduct = (spec: Spec, index: number, random: () => number): Product => {
	const id = `p${index + 1}`
	const sizes = spec.sizes ?? []
	const colors = spec.colors
	const variants: Array<Variant> = []
	for (const color of colors.length === 0 ? [null] : colors) {
		for (const size of sizes.length === 0 ? [null] : sizes) {
			const extra = size === null ? 0 : (spec.upcharge?.[size] ?? 0)
			const out = matches(spec.soldOut, size, color)
			const low = matches(spec.low, size, color)
			variants.push({
				id: `${id}-${variants.length + 1}`,
				sku: [skuPart(spec.title), color === null ? null : skuPart(color), size === null ? null : skuPart(size)].filter(Boolean).join("-"),
				size,
				color,
				price: (spec.price + extra) * 100,
				compareAt: spec.compareAt === undefined ? null : (spec.compareAt + extra) * 100,
				stock: out ? 0 : low ? 1 + Math.floor(random() * 3) : 6 + Math.floor(random() * 40),
				offered: !matches(spec.notMade, size, color),
			})
		}
	}
	return {
		id,
		handle: slug(spec.title),
		title: spec.title,
		kind: spec.kind,
		description: spec.description,
		details: spec.details,
		status: spec.status ?? "active",
		sizes,
		colors,
		variants,
		media: [],
		rating: 0,
		reviews: 0,
		createdAt: ago(spec.age, 9),
		tags: spec.tags ?? [],
		cost: Math.round(spec.price * 100 * (0.34 + random() * 0.12)),
		seo: { title: `${spec.title} | Fernwood Supply`, description: spec.description },
	}
}

export const collections: ReadonlyArray<Collection> = [
	{ id: "all", title: "Shop all", blurb: "Everything we make, in one place.", kinds: [], cover: { kind: "tote", color: "Bone" } },
	{ id: "new", title: "New arrivals", blurb: "Just in for the season.", kinds: [], cover: { kind: "sweater", color: "Clay" } },
	{ id: "apparel", title: "Apparel", blurb: "Tees, knits and hats in natural fibers.", kinds: ["tee", "sweater", "beanie", "cap"], cover: { kind: "sweater", color: "Oat" } },
	{ id: "bags", title: "Bags", blurb: "Totes and packs for every day.", kinds: ["tote", "backpack"], cover: { kind: "backpack", color: "Forest" } },
	{ id: "home", title: "Home", blurb: "Candles and vases, made by hand.", kinds: ["candle", "vase"], cover: { kind: "vase", color: "Sage" } },
	{ id: "kitchen", title: "Kitchen", blurb: "Mugs and bottles for the table and the road.", kinds: ["mug", "bottle"], cover: { kind: "mug", color: "Clay" } },
	{ id: "sale", title: "Sale", blurb: "Last of the season, while they last.", kinds: [], cover: { kind: "cap", color: "Ochre" } },
]

const firstNames = ["Maya", "Theo", "Priya", "Lucas", "Amara", "Kenji", "Sofia", "Daniel", "Ines", "Owen", "Leila", "Mateo", "Hana", "Felix", "Zara", "Noah", "Elif", "Samir", "Grace", "Tomás", "Yuki", "Aaliyah", "Ravi", "Clara", "Jonas"]
const lastNames = ["Okafor", "Lindqvist", "Raman", "Moreau", "Nwosu", "Watanabe", "Rossi", "Kim", "Duarte", "Byrne", "Haddad", "Silva", "Sato", "Becker", "Ahmed", "Walsh", "Yılmaz", "Khan", "Osei", "Herrera", "Tanaka", "Brooks", "Iyer", "Weber", "Nilsen"]
const places: ReadonlyArray<Omit<Address, "name" | "phone">> = [
	{ line1: "2210 SE Ankeny St", line2: "", city: "Portland", region: "OR", postal: "97214", country: "US" },
	{ line1: "88 Wythe Ave", line2: "Apt 4F", city: "Brooklyn", region: "NY", postal: "11249", country: "US" },
	{ line1: "1450 Mission St", line2: "", city: "San Francisco", region: "CA", postal: "94103", country: "US" },
	{ line1: "301 E 6th St", line2: "Unit 12", city: "Austin", region: "TX", postal: "78701", country: "US" },
	{ line1: "77 Queen St W", line2: "", city: "Toronto", region: "ON", postal: "M5H 2N2", country: "CA" },
	{ line1: "14 Clerkenwell Rd", line2: "Flat 3", city: "London", region: "", postal: "EC1M 5PA", country: "GB" },
	{ line1: "Torstraße 109", line2: "", city: "Berlin", region: "", postal: "10119", country: "DE" },
	{ line1: "41 Lygon St", line2: "", city: "Melbourne", region: "VIC", postal: "3053", country: "AU" },
	{ line1: "3-12-4 Jingumae", line2: "", city: "Shibuya", region: "Tokyo", postal: "150-0001", country: "JP" },
	{ line1: "1208 Pike St", line2: "", city: "Seattle", region: "WA", postal: "98101", country: "US" },
	{ line1: "55 Elm St", line2: "", city: "Burlington", region: "VT", postal: "05401", country: "US" },
	{ line1: "920 N Michigan Ave", line2: "Suite 300", city: "Chicago", region: "IL", postal: "60611", country: "US" },
]

const reviewText: Record<"wear" | "carry" | "home", ReadonlyArray<readonly [string, string]>> = {
	wear: [
		["My new favorite", "Soft from the first wear and it hasn’t shrunk after a dozen washes. Bought a second color."],
		["Runs a touch big", "Lovely fabric. I sized down and it’s perfect; my usual size was roomy through the shoulders."],
		["Exactly as pictured", "The color is true to the photos and the stitching is neat. Arrived in two days."],
		["Good, not great", "Nice weight, but the neckline stretched a little after a month."],
		["Worth the price", "Feels like something that will last for years. The fit is spot on."],
		["Gift that landed", "Bought it for my partner and they’ve worn it every weekend since."],
		["Warm and light", "Wore it on a cold morning hike and didn’t need a jacket until the summit."],
		["Color is richer in person", "Deeper and warmer than on my screen, which I prefer."],
		["Washes well", "Cold wash, hang dry, and it looks the same as the day it came."],
		["Fits my long arms", "Sleeves that actually reach my wrists. Hard to find."],
		["Second one ordered", "Liked the first so much I bought it in another color the next week."],
		["Itchy at first", "Softened up after two washes. Now I wear it all the time."],
		["Great for layering", "Thin enough under a jacket, warm enough on its own in the fall."],
		["Holds its shape", "No bagging at the elbows or the hem after a season of wear."],
	],
	carry: [
		["Fits more than it looks", "Laptop, lunch, a sweater and a book, with room left over."],
		["Sturdy", "The straps and stitching feel built to last. Six months of daily use and no wear."],
		["Great everyday bag", "Comfortable on the shoulder and the pockets are in the right places."],
		["Wish it had one more pocket", "Love it overall, but a small zip pocket inside would help with keys."],
		["Handles rain well", "Got caught in a downpour and everything inside stayed dry."],
		["Looks better with age", "The canvas has softened and picked up a nice patina."],
		["Carry-on approved", "Fits under the seat on a short flight with a day’s worth of clothes."],
		["Straps could be wider", "Comfortable for an hour; on longer walks I’d like more padding."],
		["Exactly the size I wanted", "Not too big to look sloppy, not too small to be useful."],
		["Zips are solid", "Smooth, no snagging, and the pulls are easy to grab with gloves."],
		["My daily bag now", "Retired my old one the day this arrived."],
		["Bigger than it looks", "Swallowed a laptop, a jacket and groceries on the way home."],
	],
	home: [
		["Beautiful glaze", "Each one is a little different, which I love. Sits perfectly on the shelf."],
		["Lovely gift", "Packed with care and arrived without a scratch."],
		["Daily use", "I reach for this one every morning. Holds heat well."],
		["Smaller than expected", "Well made, but check the size before you order."],
		["Fills the room", "The scent is clear without being heavy, and it burns evenly."],
		["Simple and well made", "Does exactly what it should, and looks good doing it."],
		["Heavier than expected", "In a good way: it feels solid and doesn’t tip over."],
		["Bought three", "One for me and two as gifts. Everyone asked where they came from."],
		["Color matches the photos", "The glaze is exactly the shade shown, maybe a touch warmer."],
		["Keeps drinks hot", "Coffee stays warm through the whole morning meeting."],
		["Arrived chipped", "Customer service sent a replacement the same day. Very happy now."],
		["A small luxury", "Makes an ordinary morning feel a little more considered."],
	],
}
const mixed = new Set(["Runs a touch big", "Good, not great", "Itchy at first", "Wish it had one more pocket", "Straps could be wider", "Smaller than expected", "Arrived chipped"])
const groupOf = (kind: Kind): "wear" | "carry" | "home" =>
	kind === "tee" || kind === "sweater" || kind === "beanie" || kind === "cap" ? "wear" : kind === "tote" || kind === "backpack" ? "carry" : "home"

const buildReviews = (products: ReadonlyArray<Product>, random: () => number) => {
	const reviews: Array<Review> = []
	const rated = products.map((product, index) => {
		// a few products have no reviews yet, so the empty state shows
		const n = index % 9 === 8 ? 0 : 3 + Math.floor(random() * 26)
		const pool = reviewText[groupOf(product.kind)]
		let sum = 0
		for (let i = 0; i < n; i++) {
			const roll = random()
			const rating = roll < 0.58 ? 5 : roll < 0.83 ? 4 : roll < 0.93 ? 3 : roll < 0.97 ? 2 : 1
			// a three-star review reads like one: the mixed texts go with the lower ratings
			const fits = pool.filter(([t]) => mixed.has(t) === rating <= 3)
			const [title, body] = fits[Math.floor(random() * fits.length)]!
			sum += rating
			const first = firstNames[Math.floor(random() * firstNames.length)]!
			const last = lastNames[Math.floor(random() * lastNames.length)]!
			reviews.push({
				id: `r${reviews.length + 1}`, product: product.id, author: `${first} ${last[0]}.`, rating, title, body,
				date: ago(Math.floor(random() * 160) + 1, 12).slice(0, 10), verified: random() > 0.15,
				size: product.sizes.length > 1 ? product.sizes[Math.floor(random() * product.sizes.length)]! : null,
			})
		}
		return { ...product, rating: n === 0 ? 0 : Math.round((sum / n) * 10) / 10, reviews: n }
	})
	return { products: rated, reviews: reviews.sort((a, b) => b.date.localeCompare(a.date)) }
}

const lineOf = (product: Product, variant: Variant, quantity: number): OrderLine => ({
	variant: variant.id, product: product.id, handle: product.handle, title: product.title, kind: product.kind,
	size: variant.size, color: variant.color, sku: variant.sku, price: variant.price, quantity, refunded: 0,
})

const carriers = ["Parcelway", "Northline Post", "Swift Courier"]

const buildOrder = (o: {
	readonly n: number; readonly customer: string; readonly name: string; readonly email: string; readonly place: Omit<Address, "name" | "phone">
	readonly at: string; readonly lines: ReadonlyArray<OrderLine>; readonly stage: Order["fulfillment"]; readonly refundAll?: boolean; readonly express?: boolean
}): Order => {
	const address: Address = { ...o.place, name: o.name, phone: "" }
	const subtotal = o.lines.reduce((s, l) => s + l.price * l.quantity, 0)
	const delivery = deliveryOptions(address.country, subtotal)[o.express === true ? 1 : 0]!
	const totals = totalsOf(o.lines, null, delivery, address.country)
	const id = `o${1000 + o.n}`
	const step = (hours: number) => new Date(Date.parse(o.at) + hours * 3_600_000).toISOString()
	const events: Array<OrderEvent> = [
		{ id: `${id}-e1`, at: o.at, kind: "placed", text: `Order placed on the online store`, by: "Customer" },
		{ id: `${id}-e2`, at: step(0.01), kind: "paid", text: `Payment of ${(totals.total / 100).toFixed(2)} USD captured`, by: null },
	]
	const tracking = o.stage === "unfulfilled" || o.stage === "canceled" ? null : { carrier: carriers[o.n % carriers.length]!, number: `1Z${String(48_210_000 + o.n * 7919).padStart(10, "0")}` }
	if (o.stage !== "unfulfilled" && o.stage !== "canceled") events.push({ id: `${id}-e3`, at: step(20), kind: "fulfilled", text: `Fulfilled ${o.lines.reduce((s, l) => s + l.quantity, 0)} items via ${tracking!.carrier}`, by: staff })
	if (o.stage === "in_transit" || o.stage === "delivered") events.push({ id: `${id}-e4`, at: step(30), kind: "in_transit", text: "Picked up by the carrier", by: null })
	if (o.stage === "delivered") events.push({ id: `${id}-e5`, at: step(96), kind: "delivered", text: "Delivered", by: null })
	const refunded = o.refundAll === true ? totals.total : 0
	if (o.refundAll === true) events.push({ id: `${id}-e6`, at: step(120), kind: "refunded", text: `Refunded ${(refunded / 100).toFixed(2)} USD: Damaged in transit`, by: staff })
	return {
		id, number: `#${1000 + o.n}`, customer: o.customer, email: o.email, placedAt: o.at,
		lines: o.refundAll === true ? o.lines.map((l) => ({ ...l, refunded: l.quantity })) : o.lines,
		subtotal, discount: 0, discountCode: null, shipping: totals.shipping ?? 0, tax: totals.tax ?? 0, total: totals.total, refunded,
		address, delivery, payment: o.refundAll === true ? "refunded" : "paid", fulfillment: o.stage, tracking, events: events.sort((a, b) => b.at.localeCompare(a.at)),
	}
}

export const seedState = (time: SampleTime): StoreState => {
	const random = prng(20261130)
	const built = specs.map((spec, i) => buildProduct(spec, i, random))
	const { products, reviews } = buildReviews(built, random)
	const customers = firstNames.map((first, i) => {
		const place = places[i % places.length]!
		const name = i === 0 ? shopper.name : `${first} ${lastNames[i]!}`
		return {
			id: `c${i + 1}`, name, email: i === 0 ? shopper.email : `${first.toLowerCase().normalize("NFD").replaceAll(/[^a-z]/gu, "")}.${lastNames[i]!.toLowerCase().normalize("NFD").replaceAll(/[^a-z]/gu, "")}@example.com`,
			city: place.city, country: place.country, joined: time.instant(ago(30 + Math.floor(random() * 300), 10)), marketing: random() > 0.4,
		}
	})
	const pick = <A>(list: ReadonlyArray<A>) => list[Math.floor(random() * list.length)]!
	const orders: Array<Order> = []
	// a month of orders, busier on weekends and in the last week
	for (let day = 29; day >= 0; day--) {
		const weekday = new Date(Date.parse(sampleNow) - day * DAY).getUTCDay()
		const n = 2 + Math.floor(random() * 4) + (weekday === 0 || weekday === 6 ? 2 : 0) + (day < 7 ? 1 : 0)
		for (let k = 0; k < n; k++) {
			const c = 1 + Math.floor(random() * (customers.length - 1))
			const customer = customers[c]!
			const lines: Array<OrderLine> = []
			const count = random() < 0.6 ? 1 : random() < 0.8 ? 2 : 3
			for (let j = 0; j < count; j++) {
				const product = pick(products)
				const variant = pick(product.variants.filter((v) => v.offered))
				if (lines.some((l) => l.variant === variant.id)) continue
				lines.push(lineOf(product, variant, random() < 0.85 ? 1 : 2))
			}
			const hour = 8 + Math.floor(random() * 14)
			const at = ago(day, hour, Math.floor(random() * 60))
			if (day === 0 && Date.parse(at) > Date.parse(sampleNow)) continue
			const stage: Order["fulfillment"] = day <= 1 ? "unfulfilled" : day <= 3 ? (random() < 0.5 ? "fulfilled" : "in_transit") : day <= 6 ? "in_transit" : "delivered"
			orders.push(buildOrder({ n: orders.length + 1, customer: customer.id, name: customer.name, email: customer.email, place: places[(c + k) % places.length]!, at, lines, stage, refundAll: day > 8 && random() < 0.04, express: random() < 0.2 }))
		}
	}
	// the shopper's own: delivered, on its way and just placed
	const mine = [
		{ days: 21, stage: "delivered" as const, items: [[0, 2, 1], [24, 0, 1]] },
		{ days: 4, stage: "in_transit" as const, items: [[4, 7, 1]] },
		{ days: 0.2, stage: "unfulfilled" as const, items: [[20, 0, 1], [32, 1, 1]] },
	]
	for (const m of mine) {
		const lines = m.items.map(([p, v, q]) => lineOf(products[p!]!, products[p!]!.variants[v!]!, q!))
		const at = new Date(Date.parse(sampleNow) - m.days * DAY).toISOString()
		orders.push(buildOrder({ n: orders.length + 1, customer: shopper.id, name: shopper.name, email: shopper.email, place: places[0]!, at, lines, stage: m.stage }))
	}
	// numbered in the order they came in, so the newest has the highest number
	const sorted = orders.sort((a, b) => b.placedAt.localeCompare(a.placedAt)).map((o, i, all) => {
		const n = 1001 + all.length - 1 - i
		const id = `o${n}`
		return { ...o, id, number: `#${n}`, events: o.events.map((e, k) => ({ ...e, id: `${id}-e${k + 1}` })) }
	})
	const delivered = sorted.find((o) => o.customer === shopper.id && o.fulfillment === "delivered")!
	return {
		products: products.map((p) => ({ ...p, createdAt: time.instant(p.createdAt) })),
		collections,
		reviews: reviews.map((r) => ({ ...r, date: time.day(r.date) })),
		customers,
		orders: sorted.map((o) => ({ ...o, placedAt: time.instant(o.placedAt), events: o.events.map((e) => ({ ...e, at: time.instant(e.at) })) })),
		discounts: [
			{ id: "d1", code: "WELCOME10", kind: "percent", value: 10, minSubtotal: 0, startsAt: time.day("2026-01-01"), endsAt: null, usageLimit: null, used: 412, active: true },
			{ id: "d2", code: "FREESHIP", kind: "shipping", value: 0, minSubtotal: 5000, startsAt: time.day("2026-11-01"), endsAt: time.day("2026-12-24"), usageLimit: null, used: 88, active: true },
			{ id: "d3", code: "TAKE20", kind: "fixed", value: 2000, minSubtotal: 12_000, startsAt: time.day("2026-11-20"), endsAt: time.day("2026-12-08"), usageLimit: 500, used: 137, active: true },
			{ id: "d4", code: "SUMMER25", kind: "percent", value: 25, minSubtotal: 0, startsAt: time.day("2026-06-01"), endsAt: time.day("2026-08-31"), usageLimit: null, used: 1290, active: true },
			{ id: "d5", code: "FRIENDS15", kind: "percent", value: 15, minSubtotal: 0, startsAt: time.day("2026-10-01"), endsAt: null, usageLimit: 50, used: 50, active: true },
			{ id: "d6", code: "STAFF30", kind: "percent", value: 30, minSubtotal: 0, startsAt: time.day("2026-01-01"), endsAt: null, usageLimit: null, used: 23, active: false },
		],
		cart: { lines: [], promo: null },
		addresses: [
			{ id: "a1", label: "Home", isDefault: true, address: { ...places[0]!, name: shopper.name, phone: "503 555 0142" } },
			{ id: "a2", label: "Studio", isDefault: false, address: { line1: "1120 NW Couch St", line2: "Suite 210", city: "Portland", region: "OR", postal: "97209", country: "US", name: shopper.name, phone: "" } },
		],
		returns: [{
			id: "rt1", order: delivered.id, number: delivered.number, createdAt: time.instant(ago(14, 11)),
			lines: [{ variant: delivered.lines[0]!.variant, title: delivered.lines[0]!.title, quantity: 1 }], reason: "too_small", status: "label_sent",
		}],
		sessions: Array.from({ length: 30 }, (_, i) => {
			const day = 29 - i
			const orders = sorted.filter((o) => Math.floor((Date.parse(sampleNow) - Date.parse(o.placedAt)) / DAY) === day).length
			return Math.round(orders / (0.022 + random() * 0.012))
		}),
	}
}

/** The stress case: names that wrap, a dozen colors, a 30-line cart, a product with nothing left. */
export const worstState = (time: SampleTime): StoreState => {
	const base = seedState(time)
	const long = base.products[0]!
	const colors = Object.keys({ Ink: 1, Bone: 1, Sage: 1, Clay: 1, Ochre: 1, Fog: 1, Moss: 1, Rose: 1, Navy: 1, Rust: 1, Oat: 1, Charcoal: 1 })
	const wide: Product = {
		...long, id: "p41", handle: "organic-cotton-heavyweight-oversized-garment-dyed-crewneck-tee-with-reinforced-shoulder-seams",
		title: "Organic Cotton Heavyweight Oversized Garment-Dyed Crewneck Tee with Reinforced Shoulder Seams and Side Splits",
		colors, sizes: ["XXS", ...apparel],
		variants: colors.flatMap((color, c) => ["XXS", ...apparel].map((size, s) => ({
			id: `p41-${c * 7 + s + 1}`, sku: `ORG-${color.slice(0, 3).toUpperCase()}-${size}`, size, color, price: 12_800 + s * 400, compareAt: null, stock: (c + s) % 5 === 0 ? 0 : 4, offered: true,
		}))),
		rating: 4.6, reviews: 1284,
	}
	const products = [wide, ...base.products]
	const lines = products.slice(0, 30).map((p) => {
		const v = p.variants.find((x) => x.offered && x.stock > 0) ?? p.variants[0]!
		return { variant: v.id, product: p.id, handle: p.handle, title: p.title, kind: p.kind, size: v.size, color: v.color, price: v.price, compareAt: v.compareAt, quantity: 1 + (p.title.length % 3), stock: v.stock }
	})
	return { ...base, products, cart: { lines: lines.filter((l) => l.stock > 0).map((l) => ({ ...l, quantity: Math.min(l.quantity, l.stock) })), promo: null } }
}

/** A shop with nothing in it yet. */
export const emptyState = (): StoreState => ({
	products: [], collections, reviews: [], customers: [], orders: [], discounts: [], cart: { lines: [], promo: null }, addresses: [], returns: [], sessions: Array.from({ length: 30 }, () => 0),
})
