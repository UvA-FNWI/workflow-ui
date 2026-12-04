import type {WorkflowInstance, WorkflowStepVersion} from "~/store/api/types/instances.ts";
import type {Submission} from "~/store/api/types/submissions.ts";
import {getNumericField, getStringField} from "~/utils/fieldUtils.ts";
import {findWorkflowStep} from "~/utils/findWorkflowStep.ts";
import {hasSubmissionContent} from "~/utils/submissionUtils.ts";

const REVIEW_STEP_ID = "Review";
const RELEASE_FORM_NAME = "DocumentRelease";

export type ReleasedDocumentVersion = {
    majorVersion: number;
    versionLabel: string;
    completedAt: string | null;
    releaseReason: string | null;
    stepVersionNumber: number;
    submission: Submission;
};

function getReleaseSubmission(version: WorkflowStepVersion): Submission | null {
    const submission = version.submissions.find((candidate) => {
        if (candidate.form.name !== RELEASE_FORM_NAME) return false;
        if (candidate.dateSubmitted) return true;
        return hasSubmissionContent(candidate);
    });
    return submission ?? null;
}

function getReleaseReason(submission: Submission): string | null {
    const answer = submission.answers.find((a) => a.questionName === "ReleaseReason");
    const value = answer?.value;
    if (typeof value === "string" && value.trim().length > 0) return value.trim();
    return null;
}

function releasesFromStepSubmissions(
    submissions: Submission[],
    completedAt: string | null,
): Omit<ReleasedDocumentVersion, "majorVersion" | "versionLabel">[] {
    return submissions
        .filter(
            (submission) =>
                submission.form.name === RELEASE_FORM_NAME &&
                (submission.dateSubmitted != null || hasSubmissionContent(submission)),
        )
        .map((submission, index) => ({
            completedAt: submission.dateSubmitted ?? completedAt,
            releaseReason: getReleaseReason(submission),
            stepVersionNumber: index + 1,
            submission,
        }));
}

export function collectReleasedDocumentVersions(
    instance: WorkflowInstance,
): ReleasedDocumentVersion[] {
    const review = findWorkflowStep(instance.steps, REVIEW_STEP_ID);
    if (!review) return [];

    if (!review.versions) {
        const flat = releasesFromStepSubmissions(review.submissions, review.dateCompleted);
        return flat.map((row, index) => ({
            ...row,
            majorVersion: index + 1,
            versionLabel: `${index + 1}.0`,
        }));
    }

    const releases = (review.versions.history ?? [])
        .map((version) => {
            const submission = getReleaseSubmission(version);
            if (!submission) return null;
            return {
                version,
                submission,
                completedAt: version.completionTimestamp ?? submission.dateSubmitted ?? null,
                releaseReason: getReleaseReason(submission),
            };
        })
        .filter((row): row is NonNullable<typeof row> => row != null)
        .sort((a, b) => a.version.versionNumber - b.version.versionNumber);

    return releases.map((row) => ({
        majorVersion: row.version.versionNumber,
        versionLabel: `${row.version.versionNumber}.0`,
        completedAt: row.completedAt,
        releaseReason: row.releaseReason,
        stepVersionNumber: row.version.versionNumber,
        submission: row.submission,
    }));
}

export function resolveLatestReleasedDocumentLabel(
    releases: ReleasedDocumentVersion[],
): string | undefined {
    return releases.at(-1)?.versionLabel;
}

/** Working label for the panel; reconciles header field with visible release rows. */
function isApprovedStatus(instance: WorkflowInstance): boolean {
    return getStringField(instance.fields, "StatusBadge") === "Approved";
}

/**
 * Working line for the dossier. When releases exist, never show a stale `0.x` label if
 * `DocumentReleasedMajor` or the release register already indicates a major version.
 */
export function resolveWorkingDocumentLabel(
    instance: WorkflowInstance,
    releases: ReleasedDocumentVersion[],
): string | undefined {
    const field = getStringField(instance.fields, "DocumentVersionLabel");
    const releasedMajor = getNumericField(instance.fields, "DocumentReleasedMajor");
    const workingMinor = getNumericField(instance.fields, "DocumentWorkingMinor");
    const latestReleaseMajor = releases.at(-1)?.majorVersion;
    const effectiveMajor = Math.max(
        releasedMajor ?? 0,
        latestReleaseMajor ?? 0,
        releases.length,
        isApprovedStatus(instance) ? 1 : 0,
    );

    if (effectiveMajor === 0) return field;

    if (field?.startsWith("0.")) {
        const legacyMinor = Number(field.match(/^0\.(\d+)$/)?.[1] ?? "1");
        if (workingMinor != null) {
            return `${effectiveMajor}.${workingMinor}`;
        }
        // Stale `0.1` after a major release usually means “unchanged since release” (show x.0).
        const minor = legacyMinor === 1 && releases.length > 0 ? 0 : legacyMinor;
        return `${effectiveMajor}.${minor}`;
    }

    const parsed = field?.match(/^(\d+)\.(\d+)$/);
    if (parsed) {
        const fieldMajor = Number(parsed[1]);
        const minor = workingMinor ?? Number(parsed[2]);
        if (fieldMajor < effectiveMajor) {
            return `${effectiveMajor}.${minor}`;
        }
        return `${fieldMajor}.${minor}`;
    }

    if (workingMinor != null) {
        return `${effectiveMajor}.${workingMinor}`;
    }

    return field;
}

export function workingMatchesLatestRelease(
    workingLabel: string | undefined,
    releases: ReleasedDocumentVersion[],
): boolean {
    if (!workingLabel || releases.length === 0) return false;
    return workingLabel === resolveLatestReleasedDocumentLabel(releases);
}
