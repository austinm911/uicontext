import type { Html } from "@effect/ui/html"
import { PersonaAvatar } from "../../../../src/kit/Persona.ts"

// the face follows what the agent is doing: it bobs while it works, and a dot asks for you
export const InboxFace = <M>(h: Html.H<M>, working: boolean) =>
	PersonaAvatar(h, { persona: { shape: "drop", color: "blue" }, size: "md", state: working ? "working" : "idle" })
