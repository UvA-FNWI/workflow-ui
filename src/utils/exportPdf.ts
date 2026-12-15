import type {WorkflowInstance, WorkflowStep} from "~/store/api/types/instances.ts";
import type {Submission} from "~/store/api/types/submissions.ts";

export function hasSavedAnswers(submission: Submission): boolean {
    return submission.dateSubmitted != null || submission.answers.length > 0;
}

function stepHasExportableContent(step: WorkflowStep): boolean {
    if (step.hasSubmission || step.submissions?.some(hasSavedAnswers)) {
        return true;
    }

    const versions = step.versions;
    if (versions?.current?.submissions.some(hasSavedAnswers)) {
        return true;
    }
    if (versions?.history.some((version) => version.submissions.some(hasSavedAnswers))) {
        return true;
    }

    return step.children?.some(stepHasExportableContent) ?? false;
}

export function hasExportableContent(instance: WorkflowInstance): boolean {
    return (
        instance.submissions.some(hasSavedAnswers) || instance.steps.some(stepHasExportableContent)
    );
}

export function canExportInstancePdf(instance: WorkflowInstance): boolean {
    return (
        instance.workflowDefinition.pdfExportEnabled === true &&
        instance.permissions.includes("ExportInstancePdf") &&
        hasExportableContent(instance)
    );
}
