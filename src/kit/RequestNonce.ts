let fallbackSequence = 0

/** A request prefix for a new instance or a history snapshot. Updates can derive IDs from the Model. */
export const makeRequestNonce = () =>
	globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${(++fallbackSequence).toString(36)}`
