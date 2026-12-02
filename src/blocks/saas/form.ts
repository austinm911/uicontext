import { Schema } from "effect"
import type { Outcome } from "../../domain/Outcome.ts"

// The checks the app screens' forms share. Each returns the sentence to show under the field, or
// undefined when the value is fine. They run as the person types once a submit was tried, so a
// field never scolds before anyone asked it to be right.

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/u

export const isEmail = (value: string) => EMAIL.test(value.trim())

export const emailProblem = (value: string): string | undefined =>
	value.trim() === "" ? "Enter your email." : isEmail(value) ? undefined : "Enter an email like name@company.com."

export const requiredProblem = (value: string, sentence: string): string | undefined =>
	value.trim() === "" ? sentence : undefined

/** The app's answer to one of the screen's requests, or null. */
export const outcomeOf = (outcome: Outcome | null | undefined, request: string) =>
	outcome?.request === request ? outcome : null

/** A request of this screen's is in flight. */
export const isPending = (outcome: Outcome | null | undefined, request?: string) =>
	outcome?._tag === "Pending" && (request === undefined || outcome.request === request)

/** Why the app refused a request, or null. */
export const refusal = (outcome: Outcome | null | undefined, request?: string) =>
	outcome?._tag === "Refused" && (request === undefined || outcome.request === request) ? outcome.reason : null

/** A sign-in method beyond email: a passkey, the company's single sign-on, or a provider of the app's. */
export const AuthProvider = Schema.Struct({
	id: Schema.String,
	/** the button's words: "Continue with a passkey" */
	label: Schema.String,
	icon: Schema.Literals(["passkey", "building", "key", "globe"]),
})
export type AuthProvider = typeof AuthProvider.Type
