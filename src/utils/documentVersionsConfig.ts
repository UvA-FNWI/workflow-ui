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

/** Header/progress/sidebar hooks enabled by entity `documentVersions` in YAML. */
export function usesDocumentVersionDossierUx(instance: WorkflowInstance | undefined): boolean {
    return instanceUsesDocumentVersionHistory(instance);
}

/**
 * Pre-`documentVersions` sidebar register (entity name only). Retired once IBP config is on structured history.
 */
export function usesLegacyDocumentRegisterWorkflow(
    instance: WorkflowInstance | undefined,
): boolean {
    if (!instance) return false;
    return (
        !instanceUsesDocumentVersionHistory(instance) &&
        instance.workflowDefinition.name === "Application"
    );
}
