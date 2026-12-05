import type { Html } from "effect/ui/html"
import { sx } from "../../../../Sx.ts"
import { frame, PageBar } from "../../../../kit/AppFrame.ts"
import { CustomerCard } from "../../components/CustomerCard.ts"
import { company } from "../../domain/Dashboard.ts"
import { DashboardRoute } from "../../routes.ts"

// `/customers/:id`: one account in a tab of its own, its details beside its notes. The side panel
// shows the same card, narrow, for whichever account is picked.

export const CustomerPage = <M>(h: Html.H<M>, options: { readonly id: string; readonly name: string; readonly now: string }) =>
	h.div.attrs(sx(frame.page)).children(
		PageBar(h, {
			trail: [
				{ label: company.name, href: DashboardRoute.print(DashboardRoute.Overview()) },
				{ label: "Customers", href: DashboardRoute.print(DashboardRoute.Customers()) },
				{ label: options.name },
			],
		}),
		h.div.attrs(sx(frame.scroll)).children(CustomerCard(h, { key: `page:${options.id}`, props: { id: options.id, now: options.now, wide: true } })),
	)
