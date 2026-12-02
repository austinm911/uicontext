import assert from "node:assert/strict"

// A fake session server on the app's own routes (`auth: { paths: "/auth" }`): signed out until the
// right password arrives, then signed in as Ana.
const server = { member: null, asked: [] }
const ana = { id: "u1", name: "Ana", email: "ana@example.com", role: "owner" }

export async function setup({ page }) {
	await page.route("**/auth/**", async (route) => {
		const request = route.request()
		const path = new URL(request.url()).pathname
		server.asked.push(`${request.method()} ${path}`)
		const json = (status, body) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) })
		if (path === "/auth/me") return json(200, { claimed: true, member: server.member })
		if (path === "/auth/sign-in") {
			const { email, password } = request.postDataJSON()
			if (email !== ana.email || password !== "correct horse") return json(401, { error: "Wrong email or password." })
			server.member = ana
			return json(200, {})
		}
		return json(404, { error: "Not found." })
	})
}

export async function run({ page }) {
	const form = page.getByRole("form", { name: "Log in" })
	await form.waitFor()
	assert.match(await form.innerText(), /Sign in to the consumer workspace\./u)
	assert.equal(await page.getByRole("navigation").count(), 0, "Signed out, the app's shell stays hidden.")

	await page.getByLabel("Email").fill(ana.email)
	await page.getByLabel("Password").fill("correct horse")
	await page.getByRole("button", { name: "Continue" }).click()
	await page.getByRole("heading", { name: "Hello, Ana" }).waitFor()
	await page.getByRole("link", { name: "Projects" }).waitFor()
	assert.equal(await form.count(), 0)
	assert.deepEqual(server.asked, ["GET /auth/me", "POST /auth/sign-in", "GET /auth/me"])

	// the app's root follows the page's color scheme, so a reader's light or dark pick on <html> sticks
	const schemes = await page.evaluate(() => ({
		root: getComputedStyle(document.querySelector("#app > div")).colorScheme,
		page: getComputedStyle(document.documentElement).colorScheme,
	}))
	assert.equal(schemes.root, schemes.page)

	await page.getByRole("link", { name: "Projects" }).click()
	await page.getByRole("heading", { name: "Projects" }).waitFor()
	return {
		journeys: [
			{ name: "signed out shows sign-in on the app's own session routes", passed: true },
			{ name: "signing in shows the shell and the page for the route", passed: true },
			{ name: "the router moves between pages inside the shell", passed: true },
		],
	}
}
