/** A request prefix for a new instance or a history snapshot. Updates can derive IDs from the Model. */
export const makeRequestNonce = () => {
	const bytes = globalThis.crypto.getRandomValues(new Uint8Array(16))
	return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("")
}
