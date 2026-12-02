import type { Html } from "@effect/ui/html"
import { AuthScreen, arrivalOf } from "../../../../src/kit/Session.ts"

// The screen calls your auth routes itself (see the routes in Session.ts); provide an HttpClient.
export const SignInPage = <M>(h: Html.H<M>, link: { readonly join?: { readonly id: string; readonly code: string } }, claimed: boolean) =>
	AuthScreen(h, {
		props: {
			arrival: arrivalOf(link),
			claimed,
			methods: ["password", "link"],
		},
	})
