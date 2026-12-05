import type { ArtifactKind } from "../domain/Chat.ts"
import { formatNumber } from "../../../domain/Format.ts"

// The sample assistant's artifacts: a web page, a chart, a document and a component, each written
// from the prompt's words, and each revised by a follow-up ("make it dark", "as a line chart",
// "shorter"). A revision is the next version of the same artifact, so the panel can step back to
// the first. Delete this file once a model writes them.

/** What an answer makes, as it's first written or as its next version. */
export interface Made {
	readonly kind: ArtifactKind
	readonly title: string
	readonly language: string
	readonly source: string
}

/** An artifact the conversation already has: its latest version, for a follow-up to revise. */
export interface Existing extends Made {
	readonly id: string
}

const capital = (s: string) => (s === "" ? s : s[0]!.toUpperCase() + s.slice(1))

/** "called Morning Ritual" → "Morning Ritual"; else the thing after "for". */
const nameIn = (prompt: string, fallback: string) =>
	/(?:called|named)\s+[“"']?([A-Z][\w&' -]{1,40}?)[”"']?(?:[.,!?]|$)/u.exec(prompt)?.[1]?.trim() ?? fallback

// --- a web page ------------------------------------------------------------------------------------

interface PageLook { readonly dark: boolean; readonly accent: string; readonly faq: boolean }

const pageSource = (name: string, product: string, look: PageLook) => {
	const bg = look.dark ? "#14110f" : "#fbf8f4"
	const fg = look.dark ? "#f4efe9" : "#221c17"
	const muted = look.dark ? "#b7aca1" : "#6b5f55"
	const card = look.dark ? "#1f1a17" : "#ffffff"
	const line = look.dark ? "#2e2622" : "#ece4da"
	return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${name}</title>
<style>
  :root { --bg: ${bg}; --fg: ${fg}; --muted: ${muted}; --card: ${card}; --line: ${line}; --accent: ${look.accent}; }
  * { box-sizing: border-box; }
  body { margin: 0; font: 16px/1.6 ui-sans-serif, system-ui, sans-serif; background: var(--bg); color: var(--fg); }
  .wrap { max-width: 960px; margin: 0 auto; padding: 0 24px; }
  nav { display: flex; align-items: center; justify-content: space-between; padding: 20px 0; }
  .logo { font: 600 18px/1 ui-serif, Georgia, serif; letter-spacing: -0.01em; }
  .hero { padding: 72px 0 56px; text-align: center; }
  h1 { margin: 0 auto 16px; max-width: 14ch; font: 600 clamp(36px, 7vw, 60px)/1.05 ui-serif, Georgia, serif; letter-spacing: -0.02em; }
  .lede { margin: 0 auto 28px; max-width: 34rem; color: var(--muted); font-size: 18px; }
  .button { display: inline-block; padding: 12px 22px; border-radius: 999px; background: var(--accent); color: #fff; font-weight: 600; text-decoration: none; }
  .plans { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px; padding: 24px 0 64px; }
  .plan { padding: 24px; border: 1px solid var(--line); border-radius: 16px; background: var(--card); }
  .plan.best { border-color: var(--accent); box-shadow: 0 0 0 1px var(--accent); }
  .plan h3 { margin: 0 0 4px; font-size: 18px; }
  .price { margin: 8px 0 12px; font: 600 32px/1 ui-serif, Georgia, serif; font-variant-numeric: tabular-nums; }
  .price small { color: var(--muted); font: 400 14px ui-sans-serif, system-ui, sans-serif; }
  .plan ul { margin: 0; padding-left: 18px; color: var(--muted); font-size: 15px; }
  .steps { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 24px; padding: 8px 0 64px; }
  .step b { display: block; margin-bottom: 4px; }
  .step p { margin: 0; color: var(--muted); font-size: 15px; }
  h2 { margin: 0 0 20px; font: 600 28px/1.2 ui-serif, Georgia, serif; }
  details { padding: 16px 0; border-top: 1px solid var(--line); }
  summary { cursor: pointer; font-weight: 600; }
  details p { margin: 8px 0 0; color: var(--muted); }
  footer { padding: 40px 0; color: var(--muted); font-size: 14px; border-top: 1px solid var(--line); margin-top: 48px; }
</style>
</head>
<body>
  <div class="wrap">
    <nav><span class="logo">${name}</span><a class="button" href="#plans">Start</a></nav>
    <section class="hero">
      <h1>${capital(product)}, delivered when you need it</h1>
      <p class="lede">Pick a plan, skip a month whenever you like, and cancel in two clicks. No contracts, no surprises.</p>
      <a class="button" href="#plans">See the plans</a>
    </section>
    <section id="plans" class="plans">
      <article class="plan"><h3>Taster</h3><p class="price">$14<small> / month</small></p><ul><li>One bag a month</li><li>Skip any month</li></ul></article>
      <article class="plan best"><h3>Regular</h3><p class="price">$26<small> / month</small></p><ul><li>Two bags a month</li><li>Free shipping</li><li>Pick your roast</li></ul></article>
      <article class="plan"><h3>Household</h3><p class="price">$48<small> / month</small></p><ul><li>Four bags a month</li><li>Free shipping</li><li>A gift bag every quarter</li></ul></article>
    </section>
    <h2>How it works</h2>
    <section class="steps">
      <div class="step"><b>1. Choose</b><p>Tell us how you brew and how much you drink.</p></div>
      <div class="step"><b>2. Receive</b><p>Roasted to order and at your door within three days.</p></div>
      <div class="step"><b>3. Adjust</b><p>Change, pause or skip from your account at any time.</p></div>
    </section>${look.faq ? `
    <h2>Questions</h2>
    <details open><summary>Can I skip a month?</summary><p>Yes. Skip from your account up to two days before it ships.</p></details>
    <details><summary>Where do you ship?</summary><p>Anywhere in the country, free on Regular and Household.</p></details>
    <details><summary>How do I cancel?</summary><p>Two clicks in your account. No calls, no forms.</p></details>` : ""}
    <footer>© ${name}. Made with care.</footer>
  </div>
</body>
</html>
`
}

const pageLookOf = (source: string): PageLook => ({
	dark: /--bg: #14110f/u.test(source),
	accent: /--accent: (#[0-9a-f]{6})/u.exec(source)?.[1] ?? "#b4532a",
	faq: source.includes("<h2>Questions</h2>"),
})

export const page = (prompt: string): Made => {
	const product = /for\s+(?:an?\s+)?([a-z][\w -]{2,40}?)(?:\s+(?:called|named)\b|[.,!?]|$)/iu.exec(prompt)?.[1]?.trim() ?? "your product"
	const name = nameIn(prompt, capital(product.split(" ").slice(-2).join(" ")))
	return { kind: "page", title: `${name} landing page`, language: "html", source: pageSource(name, product, { dark: false, accent: "#b4532a", faq: false }) }
}

// --- a chart ---------------------------------------------------------------------------------------

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
export const signups = [1240, 1380, 1515, 1490, 1720, 1960, 2105, 2240, 2480, 2615, 2890, 3120]

const chartSource = (title: string, style: "bar" | "line", goal: boolean) => {
	const width = 720, height = 360, left = 56, right = 16, top = 24, bottom = 40
	const max = 3500
	const x = (i: number) => left + ((width - left - right) / months.length) * (i + 0.5)
	const y = (v: number) => top + (height - top - bottom) * (1 - v / max)
	const ticks = [0, 500, 1000, 1500, 2000, 2500, 3000, 3500]
	const band = (width - left - right) / months.length
	const marks = style === "bar"
		? signups.map((v, i) => `    <rect x="${(x(i) - band * 0.32).toFixed(1)}" y="${y(v).toFixed(1)}" width="${(band * 0.64).toFixed(1)}" height="${(y(0) - y(v)).toFixed(1)}" rx="4" class="mark"><title>${months[i]}: ${formatNumber(v, "en-US")} signups</title></rect>`).join("\n")
		: `    <path d="${signups.map((v, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(" ")}" class="line"/>\n${signups.map((v, i) => `    <circle cx="${x(i).toFixed(1)}" cy="${y(v).toFixed(1)}" r="4" class="dot"><title>${months[i]}: ${formatNumber(v, "en-US")} signups</title></circle>`).join("\n")}`
	return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<style>
  body { margin: 0; padding: 24px; font: 14px/1.5 ui-sans-serif, system-ui, sans-serif; color: #18181b; background: #fff; }
  h1 { margin: 0; font-size: 18px; font-weight: 600; }
  p { margin: 4px 0 16px; color: #5c5c66; }
  svg { width: 100%; height: auto; overflow: visible; }
  .grid { stroke: #ececef; }
  .axis { fill: #66666f; font-size: 12px; font-variant-numeric: tabular-nums; }
  .mark { fill: #4f46e5; }
  @media (hover: hover) and (pointer: fine) { .mark:hover, .dot:hover { fill: #3730a3; } }
  .line { fill: none; stroke: #4f46e5; stroke-width: 2.5; stroke-linejoin: round; }
  .dot { fill: #4f46e5; stroke: #fff; stroke-width: 2; }
  .goal { stroke: #c4302b; stroke-dasharray: 4 4; }
  .goal-label { fill: #c4302b; font-size: 12px; }
</style>
</head>
<body>
  <h1>${title}</h1>
  <p>${formatNumber(signups.reduce((a, b) => a + b, 0), "en-US")} signups this year, up ${Math.round((signups.at(-1)! / signups[0]! - 1) * 100)}% from January to December.</p>
  <svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${title}">
${ticks.map((t) => `    <line x1="${left}" x2="${width - right}" y1="${y(t).toFixed(1)}" y2="${y(t).toFixed(1)}" class="grid"/>\n    <text x="${left - 8}" y="${(y(t) + 4).toFixed(1)}" text-anchor="end" class="axis">${formatNumber(t, "en-US")}</text>`).join("\n")}
${months.map((m, i) => `    <text x="${x(i).toFixed(1)}" y="${height - bottom + 20}" text-anchor="middle" class="axis">${m}</text>`).join("\n")}
${marks}${goal ? `\n    <line x1="${left}" x2="${width - right}" y1="${y(2500).toFixed(1)}" y2="${y(2500).toFixed(1)}" class="goal"/>\n    <text x="${width - right}" y="${(y(2500) - 6).toFixed(1)}" text-anchor="end" class="goal-label">Goal: 2,500 a month</text>` : ""}
  </svg>
</body>
</html>
`
}

export const chart = (prompt: string): Made => {
	const style = /\bline\b|trend/iu.test(prompt) ? "line" : "bar"
	return { kind: "chart", title: "Monthly signups, 2026", language: "html", source: chartSource("Monthly signups, 2026", style, false) }
}

// --- a document ------------------------------------------------------------------------------------

type Tone = "plain" | "short" | "formal" | "warm"

const documentSource = (product: string, tone: Tone, next: boolean) => {
	const body: Record<Tone, string> = {
		plain: `# Introducing ${product}\n\nToday we're launching **${product}**, so your team can keep its work moving from wherever you are.\n\n## What's new\n\n- **Everything in one place.** Your projects, files and conversations, in sync with the desktop app.\n- **Fast capture.** Add a note, a photo or a voice memo in two taps; it lands where it belongs.\n- **Works offline.** Keep working on a plane. Changes sync the moment you're back online.\n\n## Why we built it\n\nHalf of our customers told us they check in on their phones before they open a laptop. ${product} makes that first look useful: what changed, what needs you, and a quick way to answer.\n\n## Get it\n\n${product} is free for every plan, starting today. Search for it in your phone's app store, sign in, and you're set.`,
		short: `# Introducing ${product}\n\n**${product}** is out today: your projects, files and conversations on your phone, in sync and working offline.\n\nCapture a note in two taps, answer what needs you, and pick up on the desktop where you left off.\n\nFree on every plan. Sign in from your phone's app store today.`,
		formal: `# Announcing ${product}\n\nWe are pleased to announce the general availability of **${product}**.\n\n## Overview\n\n${product} provides secure access to projects, files and conversations from mobile devices, with full synchronization and offline support.\n\n## Key capabilities\n\n1. Complete parity with project data available on desktop.\n2. Rapid capture of notes, images and audio.\n3. Offline operation with automatic synchronization.\n\n## Availability\n\n${product} is included in all plans at no additional cost, effective immediately.`,
		warm: `# Say hello to ${product} 👋\n\nYou asked, and it's here: **${product}** puts your whole workspace in your pocket.\n\n## The good stuff\n\n- **It's all there.** Projects, files, chats, in sync.\n- **Catch ideas fast.** Two taps and it's saved, right where it belongs.\n- **No signal? No problem.** Keep going offline; we'll sync when you land.\n\nIt's free for everyone, starting now. Grab it, sign in, and tell us what you think.`,
	}
	return `${body[tone]}${next ? `\n\n## What's next\n\n- Widgets for your home screen, next month.\n- Shared inboxes for teams, this quarter.\n- Tell us what you'd like next: reply to this post.` : ""}\n`
}

export const document = (prompt: string): Made => {
	const product = nameIn(prompt, /mobile|phone|ios|android/iu.test(prompt) ? "Parley for mobile" : "our new release")
	return { kind: "document", title: "Launch announcement", language: "markdown", source: documentSource(product, "plain", false) }
}

// --- a component -----------------------------------------------------------------------------------

const componentSource = (withTests: boolean) => `import { useState } from "react"

type Plan = { id: string; name: string; monthly: number; features: string[]; best?: boolean }

const plans: Plan[] = [
  { id: "starter", name: "Starter", monthly: 0, features: ["3 projects", "Community support"] },
  { id: "team", name: "Team", monthly: 12, features: ["Unlimited projects", "Shared inbox", "Priority support"], best: true },
  { id: "business", name: "Business", monthly: 24, features: ["Everything in Team", "SSO and audit log", "Uptime SLA"] },
]

/** Three plans with a monthly or yearly price; yearly saves two months. */
export function PricingTable({ onPick }: { onPick: (plan: string, yearly: boolean) => void }) {
  const [yearly, setYearly] = useState(false)
  const price = (monthly: number) => (yearly ? monthly * 10 : monthly)
  return (
    <section aria-label="Plans">
      <label>
        <input type="checkbox" checked={yearly} onChange={(e) => setYearly(e.target.checked)} />
        Pay yearly (two months free)
      </label>
      <ul>
        {plans.map((plan) => (
          <li key={plan.id} data-best={plan.best}>
            <h3>{plan.name}</h3>
            <p>{price(plan.monthly) === 0 ? "Free" : \`$\${price(plan.monthly)} / \${yearly ? "year" : "month"}\`}</p>
            <ul>{plan.features.map((f) => <li key={f}>{f}</li>)}</ul>
            <button onClick={() => onPick(plan.id, yearly)}>Choose {plan.name}</button>
          </li>
        ))}
      </ul>
    </section>
  )
}
${withTests ? `
// --- tests ---------------------------------------------------------------

import { render, screen, fireEvent } from "@testing-library/react"

test("yearly prices are ten months of the monthly price", () => {
  render(<PricingTable onPick={() => {}} />)
  fireEvent.click(screen.getByLabelText(/pay yearly/i))
  expect(screen.getByText("$120 / year")).toBeTruthy()
})

test("choosing a plan reports it and the billing period", () => {
  const onPick = vi.fn()
  render(<PricingTable onPick={onPick} />)
  fireEvent.click(screen.getByText("Choose Team"))
  expect(onPick).toHaveBeenCalledWith("team", false)
})
` : ""}`

export const component = (): Made => ({ kind: "code", title: "Pricing table component", language: "tsx", source: componentSource(false) })

// --- revisions -------------------------------------------------------------------------------------

/** The next version of `existing`, as `prompt` asks, and a line that says what changed. */
export const revise = (existing: Existing, prompt: string): { readonly made: Made; readonly said: string } => {
	const ask = prompt.toLowerCase()
	switch (existing.kind) {
		case "page": {
			const look = pageLookOf(existing.source)
			const name = /<title>([^<]+)<\/title>/u.exec(existing.source)?.[1] ?? "Your product"
			const product = /<h1>(.+?), delivered/u.exec(existing.source)?.[1] ?? "your product"
			const next: PageLook = /\bdark/u.test(ask) ? { ...look, dark: true }
				: /\blight/u.test(ask) ? { ...look, dark: false }
					: /\bgreen/u.test(ask) ? { ...look, accent: "#2f7d4f" }
						: /\bblue/u.test(ask) ? { ...look, accent: "#2f5bd3" }
							: { ...look, faq: true }
			const said = next.dark !== look.dark ? (next.dark ? "Switched it to a dark palette; the accent stays the same." : "Back to the light palette.")
				: next.accent !== look.accent ? "Changed the accent color throughout: buttons, the featured plan and links."
					: "Added a questions section under How it works, with the three things people ask first."
			return { made: { ...existing, source: pageSource(name, product, next) }, said }
		}
		case "chart": {
			const asksGoal = /goal|target|threshold/u.test(ask)
			const asksLine = !asksGoal && /line chart|as a line|\bline\b|trend/u.test(ask)
			const asksBars = !asksGoal && /\bbars?\b/u.test(ask)
			const line = asksLine ? true : asksBars ? false : existing.source.includes('class="line"')
			const goal = asksGoal || existing.source.includes('class="goal"') || (!asksLine && !asksBars)
			const said = asksLine ? "Redrew it as a line chart, which shows the trend better than bars."
				: asksBars ? "Back to bars, one per month."
					: "Added the 2,500-a-month goal as a dashed line: signups have been above it since September."
			return { made: { ...existing, source: chartSource(existing.title, line ? "line" : "bar", goal) }, said }
		}
		case "document": {
			const product = /^# (?:Introducing|Announcing|Say hello to) (.+?)(?: 👋)?$/mu.exec(existing.source)?.[1] ?? "our new release"
			const next = existing.source.includes("## What's next")
			const tone: Tone = /short|concise|tight|brief/u.test(ask) ? "short" : /formal|professional/u.test(ask) ? "formal" : /casual|warm|friendly|fun|creative/u.test(ask) ? "warm" : "plain"
			const addNext = tone === "plain" && !/plain|simple/u.test(ask) ? true : next
			const said = tone === "short" ? "Cut it to three short paragraphs; the what, the why and how to get it."
				: tone === "formal" ? "Rewrote it in a formal register for a press audience."
					: tone === "warm" ? "Made it warmer and more playful, with the same three points."
						: "Added a What's next section with the next two things we're shipping."
			return { made: { ...existing, source: documentSource(product, tone, addNext) }, said }
		}
		default: {
			const withTests = /test/u.test(ask) || existing.source.includes("// --- tests")
			return { made: { ...existing, source: componentSource(true) }, said: withTests ? "Added two tests: yearly pricing, and the plan and period it reports." : "Added tests for the pricing math and the pick." }
		}
	}
}
