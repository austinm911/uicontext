import type { Html } from "effect/ui/html"
import { type HttpRequest, type HttpResponse, RequestBuilder } from "../../../../src/RequestBuilder.ts"
import { only } from "../../../../src/Emit.ts"

export const ApiConsole = <M>(h: Html.H<M>, request: HttpRequest, response: HttpResponse | null, sending: boolean, onSend: (request: HttpRequest) => M) =>
	RequestBuilder(h, {
		props: { label: "Try it", value: request, response, sending, variables: { baseUrl: "https://api.example.com/v1" } },
		onEmit: only({ RequestedSend: ({ value }) => onSend(value) }),
	})
