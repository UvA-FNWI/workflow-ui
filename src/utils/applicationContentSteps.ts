import type {WorkflowInstance, WorkflowStep} from "~/store/api/types/instances.ts";
import {collectReleasedDocumentVersions} from "~/utils/documentVersions.ts";
import {getStringField} from "~/utils/fieldUtils.ts";

const HIDDEN_CONTENT_STEP_IDS = new Set(["Approved", "Review"]);

export function isApplicationWorkflow(instance: WorkflowInstance): boolean {
    return instance.workflowDefinition.name === "Application";
}

/** Release gate steps are engine-only; actions and register sit beside the main column on Application dossiers. */
export function filterApplicationContentSteps(
    instance: WorkflowInstance,
    steps: WorkflowStep[],
): WorkflowStep[] {
    if (!isApplicationWorkflow(instance)) return steps;
    return steps.filter((step) => !HIDDEN_CONTENT_STEP_IDS.has(step.id));
}

export function mapApplicationProgressCurrentStep(
    instance: WorkflowInstance,
    currentStep: string,
): string {
    if (!isApplicationWorkflow(instance)) return currentStep;
    return currentStep === "Approved" ? "Review" : currentStep;
}

export function filterApplicationProgressSteps(
    instance: WorkflowInstance,
    steps: WorkflowStep[],
): WorkflowStep[] {
    if (!isApplicationWorkflow(instance)) return steps;
    return steps.filter((step) => step.id !== "Approved");
}

export function applicationShowsDocumentRegister(instance: WorkflowInstance): boolean {
    if (!isApplicationWorkflow(instance)) return false;
    if (collectReleasedDocumentVersions(instance).length > 0) return true;
    if (getStringField(instance.fields, "StatusBadge") === "Approved") return true;
    const label = getStringField(instance.fields, "DocumentVersionLabel");
    if (label && !label.startsWith("0.")) return true;
    if (instance.currentStep === "Review" || instance.currentStep === "Approved") return true;
    return false;
}
