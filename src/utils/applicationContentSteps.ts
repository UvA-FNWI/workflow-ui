import type {WorkflowInstance, WorkflowStep} from "~/store/api/types/instances.ts";
import {collectReleasedDocumentVersions} from "~/utils/documentVersions.ts";
import {
    instanceUsesDocumentVersionHistory,
    usesDocumentVersionDossierUx,
    usesLegacyDocumentRegisterWorkflow,
} from "~/utils/documentVersionsConfig.ts";
import {getStringField} from "~/utils/fieldUtils.ts";

const HIDDEN_CONTENT_STEP_IDS = new Set(["Approved", "Review"]);

/** @deprecated Prefer {@link usesDocumentVersionDossierUx} — legacy sidebar register without YAML block. */
export function isApplicationWorkflow(instance: WorkflowInstance): boolean {
    return instance.workflowDefinition.name === "Application";
}

/** Release gate steps are engine-only; register sits in InstanceActionsCard; actions/export in header. */
export function filterApplicationContentSteps(
    instance: WorkflowInstance,
    steps: WorkflowStep[],
): WorkflowStep[] {
    if (!usesDocumentVersionDossierUx(instance)) return steps;
    return steps.filter((step) => !HIDDEN_CONTENT_STEP_IDS.has(step.id));
}

export function mapApplicationProgressCurrentStep(
    instance: WorkflowInstance,
    currentStep: string,
): string {
    if (!usesDocumentVersionDossierUx(instance)) return currentStep;
    return currentStep === "Approved" ? "Review" : currentStep;
}

export function filterApplicationProgressSteps(
    instance: WorkflowInstance,
    steps: WorkflowStep[],
): WorkflowStep[] {
    if (!usesDocumentVersionDossierUx(instance)) return steps;
    return steps.filter((step) => step.id !== "Approved");
}

export function applicationShowsDocumentRegister(instance: WorkflowInstance): boolean {
    if (instanceUsesDocumentVersionHistory(instance)) return false;
    if (!usesLegacyDocumentRegisterWorkflow(instance)) return false;
    if (collectReleasedDocumentVersions(instance).length > 0) return true;
    if (getStringField(instance.fields, "StatusBadge") === "Approved") return true;
    const label = getStringField(instance.fields, "DocumentVersionLabel");
    if (label && !label.startsWith("0.")) return true;
    if (instance.currentStep === "Review" || instance.currentStep === "Approved") return true;
    return false;
}
