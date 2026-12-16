import type {WorkflowInstance} from "~/store/api/types/instances.ts";

/** Parent breadcrumb and ParentSubjectCard when the instance is a non-embedded child. */
export function instanceShowsParentInChrome(instance: WorkflowInstance | undefined): boolean {
    if (instance?.showParentInChrome != null) return instance.showParentInChrome;
    if (!instance?.parentId) return false;
    return !instance.workflowDefinition.isEmbedded;
}
