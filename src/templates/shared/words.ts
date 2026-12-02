/** "Inbox's", "Accounts'": a name that owns something. */
export const possessive = (name: string) => (/s$/iu.test(name) ? `${name}'` : `${name}'s`)
