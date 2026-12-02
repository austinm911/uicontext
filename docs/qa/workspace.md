# QA: Workspace

Sign-in, Settings, Setting List, Inherited Settings, Members, Connections, Secrets, Audit Log,
Usage and Upgrade Prompt. Tried in Chrome through Playwright at 1280 and 390 (touch), light and
dark, by pointer and keyboard. Scripts: `session.mjs`, `settings.mjs`, `connect.mjs`,
`secret.mjs`, `admin.mjs` (kept outside the repo). None of the ten had a docs examples folder; all
ten have one now.

## Sign-in (`src/kit/Session.ts`)

| Tried | Result | Fix |
| --- | --- | --- |
| Ways in | password only | `methods`: password, email link, passkey; the first is shown first, the others below "or" |
| Wrong password ×3 | the server's reason each time | — |
| Fourth try (429, `Retry-After: 300`) | said nothing useful | "Too many attempts. Try again in 5 minutes." (`rateLimitReason`) |
| Email me a sign-in link | — | "Check your email" with Send again and Use a different email; the same words whether or not the account exists (`SendSignInLink`) |
| Sign in with a passkey | — | WebAuthn against `GET`/`POST /api/auth/passkey`; no browser support, no passkey, cancel and timeout each say what to do (`SignInWithPasskey`) |
| Show password | — | Show/Hide toggle beside the field, `aria-pressed` |
| `getByLabel("Password")` | the Show button made the label "PasswordShow" | the button sits outside the `<label>` (`for` / `id`) |
| Busy button | "…" | "Signing in…" / "Sending…" |

## Settings (`src/kit/Settings.ts`)

| Tried | Result | Fix |
| --- | --- | --- |
| "a save bar" (catalog) | there was none | `SettingsSaveBar`: shows while there are changes, counts them, Discard and Save, Saving…, Saved, the refusal as an alert with Try again |
| Close the tab with changes | — | the browser asks first while the bar has unsaved changes (`GuardUnsavedChanges`) |
| Enter in a field | submits the form | the bar's Save is the submit button |
| Refusal | stays with the field and the bar; edits kept | example |
| 390 | 48px side padding | the column narrows its padding and gaps in a container under 560px |

## Setting List (`src/kit/SettingList.ts`)

| Tried | Result | Fix |
| --- | --- | --- |
| Switch a row | asks at once, row busy | — (this is the save-at-once pattern) |
| Server refuses | — | example shows the optimistic change rolled back with the reason |
| Read-only row | says who can change it | — |

## Inherited Settings (`src/kit/Scope.ts`)

| Tried | Result | Fix |
| --- | --- | --- |
| Override, then Inherit | value and its source update | — |
| Enforced from above | read-only, names the level | — |
| Locked option | shown with the reason | — |
| Docs | no examples | `scope/` example: retention and review, one enforced |

## Members (`src/kit/Members.ts`)

| Tried | Result | Fix |
| --- | --- | --- |
| 240 members | one long list | search over name, email and role from 8 people, pages of 50 with Show more; "0 of 240 match" |
| Pending invitations | not shown | `invitations` with Resend and Revoke; expired ones say so |
| Remove, Escape | confirm closed, focus back on Remove | `PressedConfirmKey` |
| Confirm button | "Remove" | names the person: "Remove Bo" |

## Connections (`src/kit/Connect.ts`)

| Tried | Result | Fix |
| --- | --- | --- |
| Connect | Connecting… until the app reports | — |
| Expired | Reconnect, with what's paused | — |
| Disconnect | inline confirm with what stops | — |
| Escape in the confirm | ignored | keeps the connection and returns focus to Disconnect (`Connect.ts`, confirm group `keydown`) |

## Secrets (`src/kit/Secret.ts`)

| Tried | Result | Fix |
| --- | --- | --- |
| Reveal a saved value | not possible, by design: values are write-only | a new or rotated value shows once in `ShownOnce`, with Copy |
| Rotate | — | `can: ["rotate"]`, inline confirm with `rotateWarning`, `RequestedRotate`; the app shows the new value once |
| Copy the new value | clipboard holds it | — |
| Scopes, expiry | — | `scopes` as chips, `expires` with `expired` in red |
| Escape in the confirm | ignored; focus fell to the page when the item had no Replace | keeps it; focus returns to the button that asked (`RotateButton`, `RemoveItemButton`) |

## Audit Log (`src/kit/Audit.ts`)

| Tried | Result | Fix |
| --- | --- | --- |
| Filters (who, outcome), search | narrow the list; "Showing 25 of 300" | — |
| Export CSV / JSON | downloads `audit-log.csv` | — |
| 390 | entries stack; no overflow | — |
| Load older | "Load older entries" | — |

## Usage (`src/kit/Usage.ts`) and Upgrade Prompt (`src/kit/Gate.ts`)

| Tried | Result | Fix |
| --- | --- | --- |
| Meters near, at and over the limit | said in words as well as color; when it resets; what happens at the limit | — |
| Billing period | — | example: plan, period and renewal above the meters |
| Spend limit | edit, remove, out-of-range refused, Saving… then saved | example |
| Limit reached | sentence with used of limit, the next step, then "requested" | example; banner and inline layouts |
| 390 dark | card and actions wrap | — |

## Not done

- Sign-in has no "forgot password" flow; the email link covers getting in without one.
- Leaving with unsaved changes inside the app (a link, not the tab) is the app's router's to guard;
  the save bar guards the browser's own navigation.
