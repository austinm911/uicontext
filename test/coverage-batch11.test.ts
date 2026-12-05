import { describe, expect, it } from "vitest"
import { Html } from "effect/ui/html"
import { Schema } from "effect"
import { EnvEditor, envProblems, parseDotenv } from "../src/EnvEditor.ts"
import { countryFromDial, flagOf, formatPhone, isValidPhone, nationalDigits, parsePhone, PhoneInput, phoneCountries, toE164 } from "../src/PhoneInput.ts"
import { PromptTemplate, renderTemplate, templateParts, templateVariables } from "../src/PromptTemplate.ts"
import { ssr, textOf } from "./kit-harness.ts"

const page = (view: (h: Html.H<never>) => unknown) =>
	Html.component({ name: "Page", model: Schema.Struct({}), message: Schema.Never }).make({ init: () => ({}), update: ($) => $.model, view: (h) => view(h as never) as never })

const country = (code: string) => phoneCountries.find((c) => c.code === code)!

describe("phone input", () => {
	it("drops a home prefix and spaces the number the country's way", () => {
		expect(nationalDigits("07700 900123", country("GB"))).toBe("7700900123")
		expect(formatPhone("7700900123", country("GB"))).toBe("7700 900123")
		expect(formatPhone("4155550142", country("US"))).toBe("(415) 555-0142")
		expect(nationalDigits("1 415 555 0142", country("US"))).toBe("4155550142")
		expect(formatPhone("415", country("US"))).toBe("(415")
		expect(formatPhone("612345678", country("FR"))).toBe("6 12 34 56 78")
	})

	it("fits a shorter number to a longer pattern, and keeps extra digits", () => {
		expect(formatPhone("3012345678", country("DE"))).toBe("3012 345678")
		expect(formatPhone("15123456789", country("DE"))).toBe("1512 3456789")
		expect(formatPhone("41555501429", country("US"))).toBe("(415) 555-0142 9")
	})

	it("reads a calling code typed or pasted, preferring the current country when codes are shared", () => {
		expect(parsePhone("+44 7700 900123", country("US"), phoneCountries)).toMatchObject({ country: { code: "GB" }, digits: "7700900123" })
		expect(parsePhone("0033 6 12 34 56 78", country("US"), phoneCountries)).toMatchObject({ country: { code: "FR" }, digits: "612345678" })
		expect(countryFromDial("14165550199", phoneCountries, "CA")!.code).toBe("CA")
		expect(countryFromDial("353861234567", phoneCountries)!.code).toBe("IE")
		expect(parsePhone("(415) 555-0142", country("US"), phoneCountries).digits).toBe("4155550142")
	})

	it("hands over E.164 and checks the length", () => {
		expect(toE164("7700900123", country("GB"))).toBe("+447700900123")
		expect(toE164("", country("GB"))).toBe("")
		expect(isValidPhone("7700900123", country("GB"))).toBe(true)
		expect(isValidPhone("77009001", country("GB"))).toBe(false)
		expect(flagOf("gb")).toBe("🇬🇧")
	})

	it("draws a saved number in its country, with the picker named", async () => {
		const html = await ssr(page((h) => PhoneInput(h, { props: { label: "Mobile", value: "+4915123456789", countries: ["DE", "AT"], locale: "en" } })), {})
		expect(html).toContain("value=\"1512 3456789\"")
		expect(html).toContain("aria-label=\"Country calling code: Germany +49\"")
		expect(html.match(/<option/g)?.length).toBe(2)
		expect(html).toContain("type=\"tel\"")
	})
})

describe("prompt template", () => {
	const text = "Hi {{ customer.name }}, re {{ticket.subject}}. Thanks, {{customer.name}}. {{not a var}}"

	it("splits text and variables, and lists each variable once", () => {
		expect(templateParts("a {{x}} b")).toEqual([{ text: "a " }, { text: "{{x}}", variable: "x" }, { text: " b" }])
		expect(templateVariables(text)).toEqual(["customer.name", "ticket.subject"])
	})

	it("fills in what has a value and leaves the rest as written", () => {
		expect(renderTemplate(text, { "customer.name": "Ada" })).toBe("Hi Ada, re {{ticket.subject}}. Thanks, Ada. {{not a var}}")
	})

	it("marks variables, flags unknown ones and previews with samples", async () => {
		const html = await ssr(page((h) => PromptTemplate(h, { props: { label: "Instructions", value: "Hi {{name}}, from {{agnt}}", variables: [{ name: "name", sample: "Ada" }] } })), {})
		const plain = textOf(html)
		expect(plain).toContain("Unknown: {{agnt}} isn't a variable the app fills in")
		expect(plain).toMatch(/Hi Ada\s*, from \{\{agnt\}\}/)
		expect(plain).toContain("Used 1 time")
		expect(html).toContain("aria-label=\"Insert {{name}}\"")
		expect(html.match(/<mark/g)?.length).toBe(3)
	})
})

describe("env editor", () => {
	it("reads a .env file: comments, export, quotes and inline comments", () => {
		const vars = parseDotenv("# settings\nexport API_TOKEN=\"abc 123\"\n\nPORT=8080 # web\nMOTD='hi # there'\nNOT A LINE\nMULTI=\"a\\nb\"")
		expect(vars).toEqual([
			{ key: "API_TOKEN", value: "abc 123", secret: true },
			{ key: "PORT", value: "8080" },
			{ key: "MOTD", value: "hi # there" },
			{ key: "MULTI", value: "a\nb" },
		])
	})

	it("marks repeated names, bad names and values with no name", () => {
		expect(envProblems([{ key: "A", value: "1" }, { key: "A", value: "2" }, { key: "B-C", value: "" }, { key: "", value: "x" }, { key: "", value: "" }, { key: "1X", value: "" }])).toEqual([
			"A is set more than once.",
			"A is set more than once.",
			"Use letters, digits and _ only, not starting with a digit.",
			"Give this value a name.",
			null,
			"Use letters, digits and _ only, not starting with a digit.",
		])
	})

	it("hides secrets and counts what's set", async () => {
		const html = await ssr(page((h) => EnvEditor(h, { props: { label: "Production", value: [{ key: "DB_PASSWORD", value: "x", secret: true }, { key: "PORT", value: "80" }] } })), {})
		expect(html.match(/type="password"/g)?.length).toBe(1)
		expect(textOf(html)).toContain("2 variables · 1 secret")
		expect(html).toContain("aria-label=\"Show DB_PASSWORD\"")
	})
})
