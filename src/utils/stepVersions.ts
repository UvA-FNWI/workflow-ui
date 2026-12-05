import type {
    WorkflowInstance,
    WorkflowStep,
    WorkflowStepVersion,
} from "~/store/api/types/instances.ts";
import {
    collectReleasedDocumentVersions,
    resolveWorkingDocumentLabel,
    workingMatchesLatestRelease,
} from "~/utils/documentVersions.ts";
import {instanceUsesDocumentVersionHistory} from "~/utils/documentVersionsConfig.ts";
import {getNumericField} from "~/utils/fieldUtils.ts";
import {hasSubmissionContent} from "~/utils/submissionUtils.ts";

export function sortStepVersionsByNumber(versions: WorkflowStepVersion[]): WorkflowStepVersion[] {
    return [...versions].sort((a, b) => a.versionNumber - b.versionNumber);
}

/** Merges frozen history with the open attempt, oldest attempt first. */
export function mergeStepVersionsForDisplay(step: WorkflowStep): WorkflowStepVersion[] {
    const history = step.versions?.history ?? [];
    const current = step.versions?.current;
    const merged = [
        ...history,
        ...(current &&
        current.submissions.some(
            (submission) => hasSubmissionContent(submission) || submission.answers.length > 0,
        )
            ? [current]
            : []),
    ];
    return sortStepVersionsByNumber(merged);
}

/**
 * Open working attempts duplicate frozen content until the first post-release edit — omit them from
 * collapsible history when the dossier still matches the latest release.
 */
export function mergeAssuranceStepVersionsForDisplay(
    instance: WorkflowInstance,
    step: WorkflowStep,
): WorkflowStepVersion[] {
    const merged = mergeStepVersionsForDisplay(step);
    if (!instanceUsesDocumentVersionHistory(instance)) return merged;

    const releases = collectReleasedDocumentVersions(instance);
    const working = resolveWorkingDocumentLabel(instance, releases);
    if (!workingMatchesLatestRelease(working, releases)) return merged;

    const currentNumber = step.versions?.current?.versionNumber;
    if (currentNumber == null) return merged;

    return merged.filter((version) => version.versionNumber !== currentNumber);
}

/**
 * Maps a step attempt number to a document version label on document-version dossier workflows.
 * Attempt 1 ≙ release 1.0, attempt 2 ≙ 2.0, open attempt ≙ working label (reconciled).
 */
export function documentLabelForAssuranceStepVersion(
    instance: WorkflowInstance,
    stepVersionNumber: number,
): string | undefined {
    if (!instanceUsesDocumentVersionHistory(instance)) return undefined;
    const releases = collectReleasedDocumentVersions(instance);
    const release = releases.find((row) => row.majorVersion === stepVersionNumber);
    if (release) return release.versionLabel;

    const releasedMajor = getNumericField(instance.fields, "DocumentReleasedMajor") ?? 0;
    const knownMajors = Math.max(releasedMajor, releases.length);

    if (stepVersionNumber <= knownMajors) {
        return releases[stepVersionNumber - 1]?.versionLabel ?? `${stepVersionNumber}.0`;
    }

    if (stepVersionNumber === knownMajors + 1 || stepVersionNumber === releases.length + 1) {
        return resolveWorkingDocumentLabel(instance, releases);
    }

    return undefined;
}
