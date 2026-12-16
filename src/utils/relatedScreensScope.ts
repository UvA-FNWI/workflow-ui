import type {WorkflowInstance} from "~/store/api/types/instances.ts";

/** Scope id for related screen fetches: siblings via matchProperty use this instance, else parent children. */
export function relatedScreensScopeParentId(
    instance: WorkflowInstance | undefined,
    instanceId: string,
): string {
    if (!instance) return instanceId;
    const usesMatchProperty = instance.relatedScreens.some((screen) =>
        Boolean(screen.matchProperty),
    );
    if (usesMatchProperty) return instanceId;
    return instance.parentId ?? instanceId;
}
