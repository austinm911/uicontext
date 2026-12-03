import { expect, it } from "vitest"
import { page, userEvent } from "vitest/browser"
import { ContactPreview } from "../../www/src/block-previews/marketing/Content.ts"
import { FeatureTabsPreview } from "../../www/src/block-previews/marketing/Features.ts"
import { HeroEmailPreview } from "../../www/src/block-previews/marketing/Hero.ts"
import { NavMegaMenuPreview, NavMobilePreview } from "../../www/src/block-previews/marketing/Nav.ts"
import { mount } from "./harness.ts"

// The marketing blocks by real keys and clicks: a header's panels and phone menu, an email form's
// answers, a contact form's checks, and a tour's tabs.

it("header panels: Enter opens one, Tab walks in, Escape closes it and focus goes home", async () => {
	const { dispose } = mount(NavMegaMenuPreview, {}, { width: 1200, height: 500 })
	try {
		const product = page.getByRole("button", { name: "Product" })
		await userEvent.click(product)
		await expect.element(product).toHaveAttribute("aria-expanded", "true")
		await expect.element(page.getByRole("link", { name: /Automations/ })).toBeVisible()
		await userEvent.keyboard("{Escape}")
		await expect.element(product).toHaveAttribute("aria-expanded", "false")
		await userEvent.keyboard("{Enter}")
		await expect.element(product).toHaveAttribute("aria-expanded", "true")
		await userEvent.keyboard("{Tab}")
		await expect.element(page.getByRole("link", { name: /^Issues/ })).toHaveFocus()
		await userEvent.keyboard("{Escape}")
		await expect.element(product).toHaveFocus()
		await expect.element(product).toHaveAttribute("aria-expanded", "false")
	} finally {
		dispose()
	}
})

it("phone menu: the Menu button opens a sheet of every link, and a link closes it", async () => {
	const { dispose } = mount(NavMobilePreview, {}, { width: 390, height: 700 })
	try {
		await page.getByRole("button", { name: "Menu", exact: true }).click()
		const sheet = page.getByRole("dialog", { name: "Menu" })
		await expect.element(sheet).toBeVisible()
		await expect.element(sheet.getByRole("link", { name: "Pricing" })).toHaveAttribute("aria-current", "page")
		await sheet.getByRole("link", { name: "Automations" }).click()
		await expect.element(sheet).not.toBeInTheDocument()
	} finally {
		dispose()
	}
})

it("email form: an empty send points at the field, a refusal shows, then a good address says what's next", async () => {
	const { dispose } = mount(HeroEmailPreview, {}, { width: 1000, height: 700 })
	try {
		await page.getByRole("button", { name: "Start free" }).click()
		await expect.element(page.getByText("Enter your email.")).toBeVisible()
		await expect.element(page.getByLabelText("Work email")).toHaveFocus()
		await userEvent.keyboard("ada@taken.example{Enter}")
		await expect.element(page.getByText(/already has an account/u)).toBeVisible()
		await userEvent.clear(page.getByLabelText("Work email"))
		await userEvent.type(page.getByLabelText("Work email"), "ada@larkspur.example{Enter}")
		await expect.element(page.getByText(/Check ada@larkspur\.example/u)).toBeVisible()
		await page.getByRole("button", { name: "Use another email" }).click()
		await expect.element(page.getByLabelText("Work email")).toHaveFocus()
	} finally {
		dispose()
	}
})

it("contact form: an empty send lands on the name, and a sent message thanks the person by name", async () => {
	const { dispose } = mount(ContactPreview, {}, { width: 1000, height: 1000 })
	try {
		await page.getByRole("button", { name: "Send message" }).click()
		await expect.element(page.getByLabelText(/^Name/u)).toHaveFocus()
		await expect.element(page.getByText("Write a few words about what you need.")).toBeVisible()
		await userEvent.keyboard("Ada Lovelace")
		await userEvent.type(page.getByLabelText(/Work email/u), "ada@larkspur.example")
		await userEvent.selectOptions(page.getByLabelText("What it’s about"), "Security review")
		await expect.element(page.getByLabelText("What it’s about")).toHaveValue("Security review")
		await userEvent.type(page.getByLabelText(/^Message/u), "We have 40 people and want single sign-on.")
		await page.getByRole("button", { name: "Send message" }).click()
		await expect.element(page.getByText("Thanks, Ada.")).toBeVisible()
	} finally {
		dispose()
	}
})

it("tour: the arrow keys move between tabs and show each screen", async () => {
	const { dispose } = mount(FeatureTabsPreview, {}, { width: 1200, height: 900 })
	try {
		await page.getByRole("tab", { name: "Issues" }).click()
		await userEvent.keyboard("{ArrowRight}")
		await expect.element(page.getByRole("tab", { name: "Automations" })).toHaveAttribute("aria-selected", "true")
		await expect.element(page.getByRole("heading", { name: "Runs you can read and replay" })).toBeVisible()
	} finally {
		dispose()
	}
})
