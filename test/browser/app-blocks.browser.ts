import { expect, it } from "vitest"
import { page, userEvent } from "vitest/browser"
import { CheckoutPreview } from "../../www/src/block-previews/saas/Billing.ts"
import { SignInPreview } from "../../www/src/block-previews/saas/SignIn.ts"
import { TwoFactorChallengePreview } from "../../www/src/block-previews/saas/Auth.ts"
import { WorkspaceSetupPreview } from "../../www/src/block-previews/saas/Onboarding.ts"
import { mount } from "./harness.ts"

// The app blocks by real keys and clicks: what a person sees after an empty or wrong submit, a
// pasted code, a pasted list of emails, and a card typed digit by digit.

it("sign-in: an empty submit points at the email, and a refusal clears once the person edits", async () => {
	const { dispose } = mount(SignInPreview, {}, { height: 900 })
	try {
		await page.getByRole("button", { name: "Sign in", exact: true }).click()
		await expect.element(page.getByText("Enter your email.")).toBeVisible()
		await expect.element(page.getByLabelText("Email")).toHaveFocus()
		await userEvent.keyboard("ada@larkspur.studio")
		await expect.element(page.getByText("Enter your email.")).not.toBeInTheDocument()
		await userEvent.click(page.getByLabelText("Password", { exact: true }))
		await userEvent.keyboard("short{Enter}")
		await expect.element(page.getByText(/or reset your password/)).toBeVisible()
		await userEvent.keyboard("er-than-eight")
		await expect.element(page.getByRole("alert")).not.toBeInTheDocument()
	} finally {
		dispose()
	}
})

it("two-step challenge: a code typed with a space checks itself, and a wrong one says so", async () => {
	const { dispose } = mount(TwoFactorChallengePreview, {}, { height: 900 })
	try {
		await userEvent.click(page.getByLabelText("6-digit code"))
		await userEvent.keyboard("123 450")
		await expect.element(page.getByLabelText("6-digit code")).toHaveValue("123450")
		await expect.element(page.getByText(/Enter the one showing in your app now/)).toBeVisible()
	} finally {
		dispose()
	}
})

it("workspace setup: a pasted list becomes people to invite, and a bad entry stays to fix", async () => {
	const { dispose } = mount(WorkspaceSetupPreview, {}, { height: 900 })
	try {
		await userEvent.click(page.getByLabelText("Workspace name"))
		await userEvent.keyboard("Larkspur Studio")
		await expect.element(page.getByLabelText(/Address/)).toHaveValue("larkspur-studio")
		await userEvent.keyboard("{Enter}")
		await page.getByRole("radio", { name: "Client work" }).click()
		await page.getByRole("button", { name: /Continue/ }).click()
		await userEvent.click(page.getByLabelText("Emails"))
		await userEvent.keyboard("ana@larkspur.studio, nope, ben@larkspur.studio ")
		await expect.element(page.getByRole("button", { name: "Remove ana@larkspur.studio" })).toBeVisible()
		await expect.element(page.getByRole("button", { name: "Remove ben@larkspur.studio" })).toBeVisible()
		await expect.element(page.getByRole("button", { name: "Remove nope" })).toBeVisible()
		await expect.element(page.getByText(/“nope” isn’t an email/u)).toBeVisible()
		await expect.element(page.getByRole("button", { name: "Create and invite 2 people" })).toBeVisible()
		await page.getByRole("button", { name: "Remove nope" }).click()
		await expect.element(page.getByText(/isn’t an email/u)).not.toBeInTheDocument()
	} finally {
		dispose()
	}
})

it("checkout: card fields format as typed, and an empty pay lands on the first field on screen", async () => {
	const { dispose } = mount(CheckoutPreview, {}, { width: 1100, height: 1200 })
	try {
		await page.getByRole("button", { name: /^Pay / }).click()
		await expect.element(page.getByLabelText("Card number")).toHaveFocus()
		await userEvent.keyboard("4242424242424242")
		await expect.element(page.getByLabelText("Card number")).toHaveValue("4242 4242 4242 4242")
		await userEvent.click(page.getByLabelText("Expiry"))
		await userEvent.keyboard("1125")
		await expect.element(page.getByLabelText("Expiry")).toHaveValue("11 / 25")
		await page.getByRole("button", { name: "Add a seat" }).click()
		await expect.element(page.getByRole("textbox", { name: "Seats" })).toHaveValue("13")
	} finally {
		dispose()
	}
})
