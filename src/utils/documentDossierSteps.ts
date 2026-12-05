import type {WorkflowInstance, WorkflowStep} from "~/store/api/types/instances.ts";
import {usesDocumentVersionDossierUx} from "~/utils/documentVersionsConfig.ts";

const HIDDEN_CONTENT_STEP_IDS = new Set(["Approved", "Review"]);

/** Release gate steps are engine-only; dossier actions/export live in the header. */
export function filterDocumentDossierContentSteps(
    instance: WorkflowInstance,
    steps: WorkflowStep[],
): WorkflowStep[] {
    if (!usesDocumentVersionDossierUx(instance)) return steps;
    return steps.filter((step) => !HIDDEN_CONTENT_STEP_IDS.has(step.id));
}

export function mapDocumentDossierProgressCurrentStep(
    instance: WorkflowInstance,
    currentStep: string,
): string {
    if (!usesDocumentVersionDossierUx(instance)) return currentStep;
    return currentStep === "Approved" ? "Review" : currentStep;
}

export function filterDocumentDossierProgressSteps(
    instance: WorkflowInstance,
    steps: WorkflowStep[],
): WorkflowStep[] {
    if (!usesDocumentVersionDossierUx(instance)) return steps;
    return steps.filter((step) => step.id !== "Approved");
}
