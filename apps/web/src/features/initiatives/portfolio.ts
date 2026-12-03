import { queryOptions } from "@tanstack/react-query";

import { apiClient } from "@/lib/api-client";
import type { SuccessEnvelope } from "@/lib/api-error";

export const initiativePlugin = "com.nkmakes.initiatives";
export const initiativePage = `/plugin-pages/${initiativePlugin}/initiatives`;

export function initiativeURL(id: string) {
	return `${initiativePage}?initiative=${encodeURIComponent(id)}`;
}

export interface InitiativeDelivery {
	id: string;
	project_id: string;
	key: string;
	direct: boolean;
	done: boolean;
}

export interface Initiative {
	id: string;
	project_id: string;
	title: string;
	goal: string;
	state: "draft" | "active" | "paused" | "done";
	tasks: InitiativeDelivery[];
}

export function initiativePortfolioOptions() {
	return queryOptions({
		queryKey: ["initiatives", "portfolio"],
		queryFn: async () => {
			const { data } = await apiClient.instance.get<
				SuccessEnvelope<Initiative[]>
			>(`/plugins/${initiativePlugin}/initiatives`);
			return data.data;
		},
		retry: false,
	});
}

export const INITIATIVE_PROJECT_KIND = "initiatives";
