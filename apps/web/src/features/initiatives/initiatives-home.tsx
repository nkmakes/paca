import { useQuery } from "@tanstack/react-query";

import { myPermissionsQueryOptions } from "@/lib/admin-api";
import { hasPermission } from "@/lib/permissions";
import {
	initiativePage,
	initiativePortfolioOptions,
	initiativeURL,
} from "./portfolio";

export function InitiativesHome() {
	const { data: permissions = [] } = useQuery(myPermissionsQueryOptions);
	const { data } = useQuery({
		...initiativePortfolioOptions(),
		enabled: hasPermission(permissions, "plugins:write"),
	});
	if (!data) return null;
	const active = data.filter((item) => item.state === "active");
	return (
		<section className="rounded-xl border bg-card p-4">
			<div className="flex items-center justify-between gap-4">
				<h2 className="text-sm font-semibold">Initiatives in progress</h2>
				<a className="text-sm underline" href={initiativePage}>
					All initiatives
				</a>
			</div>
			{active.length === 0 ? (
				<p className="mt-2 text-sm text-muted-foreground">
					No active initiatives.
				</p>
			) : (
				<ul className="mt-3 space-y-3">
					{active.slice(0, 5).map((item) => {
						const deliveries = item.tasks.filter((task) => task.direct);
						return (
							<li className="flex justify-between gap-4 text-sm" key={item.id}>
								<a className="underline" href={initiativeURL(item.id)}>
									{item.title}
								</a>
								<span className="shrink-0 text-muted-foreground">
									{deliveries.filter((task) => task.done).length}/
									{deliveries.length} done
								</span>
							</li>
						);
					})}
				</ul>
			)}
		</section>
	);
}
