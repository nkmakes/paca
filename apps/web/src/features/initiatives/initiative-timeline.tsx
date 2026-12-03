import { useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";

import { GanttView } from "@/components/projects/interactions/gantt-view";
import { myPermissionsQueryOptions } from "@/lib/admin-api";
import {
	type GanttZoom,
	getTask,
	type Task,
	updateTask,
	type ViewConfig,
} from "@/lib/interaction-api";
import { hasPermission } from "@/lib/permissions";
import { myProjectPermissionsQueryOptions } from "@/lib/project-api";
import {
	initiativePage,
	initiativePortfolioOptions,
	initiativeURL,
} from "./portfolio";

interface Props {
	projectId: string;
	viewKey: string;
	viewConfig?: ViewConfig;
	onZoomChange?: (zoom: GanttZoom) => void;
}

export function InitiativeTimeline({
	projectId,
	viewKey,
	viewConfig,
	onZoomChange,
}: Props) {
	const queryClient = useQueryClient();
	const permissions = useQuery(myPermissionsQueryOptions);
	const allowed = hasPermission(permissions.data ?? [], "plugins:write");
	const portfolio = useQuery({
		...initiativePortfolioOptions(),
		enabled: allowed,
	});
	const initiatives =
		portfolio.data?.filter((item) => item.project_id === projectId) ?? [];
	const references = new Map(
		initiatives.flatMap((initiative) =>
			initiative.tasks.map((task) => [task.id, task] as const),
		),
	);
	const workProjects = [
		...new Set([...references.values()].map((task) => task.project_id)),
	];
	const projectPermissions = useQueries({
		queries: workProjects.map((id) => myProjectPermissionsQueryOptions(id)),
	});
	const editableProjects = new Set(
		workProjects.filter((_, index) =>
			hasPermission(projectPermissions[index]?.data ?? [], "tasks:write"),
		),
	);
	const taskQueries = useQueries({
		queries: [...references.values()].map((task) => ({
			queryKey: ["projects", task.project_id, "tasks", task.id],
			queryFn: () => getTask(task.project_id, task.id),
			retry: false,
			staleTime: 30_000,
		})),
	});
	if (
		permissions.isPending ||
		(allowed &&
			(portfolio.isPending || taskQueries.some((task) => task.isPending)))
	) {
		return (
			<p className="p-6 text-sm text-muted-foreground">
				Loading initiative timeline…
			</p>
		);
	}
	if (!allowed) {
		return (
			<p className="p-6 text-sm text-muted-foreground">
				Initiatives requires permission to administer plugins.
			</p>
		);
	}
	if (portfolio.isError) {
		return (
			<p className="p-6 text-sm text-muted-foreground">
				Enable the Initiatives plugin to open this timeline.
			</p>
		);
	}

	const work = new Map(
		taskQueries.flatMap(({ data }) => (data ? [[data.id, data] as const] : [])),
	);
	const unavailable = taskQueries.some(
		({ error }) =>
			error &&
			(!isAxiosError(error) ||
				![403, 404].includes(error.response?.status ?? 0)),
	);
	const children = new Map<string, Task[]>();
	const roots: Task[] = [];
	const rootIds = new Set<string>();
	for (const initiative of initiatives) {
		const members = new Set(initiative.tasks.map((task) => task.id));
		const groups = new Map<string, Task[]>();
		for (const ref of initiative.tasks) {
			const task = work.get(ref.id);
			if (!task) continue;
			const parentId = task.parent_task_id;
			const parent =
				!ref.direct && parentId && members.has(parentId) && work.has(parentId)
					? parentId
					: initiative.id;
			const group = groups.get(parent) ?? [];
			group.push(task);
			groups.set(parent, group);
		}
		const dates = initiative.tasks
			.flatMap(({ id }) => {
				const task = work.get(id);
				return [task?.start_date, task?.due_date].filter(
					(date): date is string => !!date,
				);
			})
			.sort();
		const rootId = `initiative:${initiative.id}`;
		rootIds.add(rootId);
		children.set(rootId, groups.get(initiative.id) ?? []);
		for (const [id, group] of groups) {
			if (id !== initiative.id) children.set(`${rootId}/${id}`, group);
		}
		roots.push({
			id: rootId,
			title: initiative.title,
			project_id: projectId,
			task_number: 0,
			start_date: dates[0],
			due_date: dates.at(-1),
			importance: 0,
			custom_fields: {},
			created_at: "",
			updated_at: "",
			assignment_mode: "manual",
		});
	}

	return (
		<>
			<div className="flex items-center justify-between gap-3 border-b px-6 py-2 text-sm">
				<span>Initiatives and linked work</span>
				<a href={initiativePage} className="underline">
					Manage initiatives
				</a>
			</div>
			{unavailable && (
				<p className="px-6 py-2 text-sm text-muted-foreground">
					Some linked work could not be loaded.
				</p>
			)}
			<GanttView
				projectId={projectId}
				viewKey={viewKey}
				viewConfig={{
					...viewConfig,
					column_by: "status",
					filters: undefined,
					subtask_mode: viewConfig?.subtask_mode ?? "expanded",
					fields: ["type"],
				}}
				tasks={roots}
				statuses={[]}
				taskTypes={[]}
				projectedChildren={children}
				taskLabel={(task) => references.get(task.id)?.key}
				canEdit
				isTaskReschedulable={(task) =>
					editableProjects.has(task.project_id) && work.has(task.id)
				}
				onRescheduleTask={async (id, patch) => {
					const task = work.get(id);
					if (!task || !editableProjects.has(task.project_id))
						throw new Error("Cannot reschedule this task");
					const saved = await updateTask(task.project_id, id, patch);
					queryClient.setQueryData(
						["projects", task.project_id, "tasks", id],
						saved,
					);
					void queryClient.invalidateQueries({
						queryKey: ["projects", task.project_id, "tasks"],
					});
					return saved;
				}}
				zoom={viewConfig?.gantt_zoom}
				onZoomChange={onZoomChange}
				onTaskClick={(task) => {
					if (rootIds.has(task.id))
						window.location.assign(
							initiativeURL(task.id.slice("initiative:".length)),
						);
					else
						window.location.assign(
							`/projects/${task.project_id}/tasks/${task.id}`,
						);
				}}
			/>
		</>
	);
}
