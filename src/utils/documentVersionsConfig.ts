import type {WorkflowInstance} from "~/store/api/types/instances.ts";
import type {DocumentVersionsSettings} from "~/store/api/types/workflowDefinitions.ts";

export function getDocumentVersionsSettings(
    instance: WorkflowInstance | undefined,
): DocumentVersionsSettings | null {
    if (!instance) return null;
    const settings = instance.workflowDefinition.documentVersions;
    if (!settings?.enabled) return null;
    return settings;
}

export function instanceUsesDocumentVersionHistory(
    instance: WorkflowInstance | undefined,
): boolean {
    return getDocumentVersionsSettings(instance) != null;
}
