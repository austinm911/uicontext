// A template's browser entry builds the app with `createApp`. With sign-in on, each page gets the
// signed-in member as `me`; the template's frame shows who that is. With sign-in off there is no
// `me`, and the frame shows the sample person.

/** The sidebar's account line for the signed-in member, if there is one. */
export const accountOf = (context: object): { readonly name: string; readonly meta: string } | undefined => {
	if (!("me" in context)) return undefined
	const me = context.me as { readonly name: string; readonly email: string }
	return { name: me.name, meta: me.email }
}
