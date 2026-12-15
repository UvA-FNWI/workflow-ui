import type {WorkflowInstance, WorkflowStepVersion} from "~/store/api/types/instances.ts";
import type {Submission} from "~/store/api/types/submissions.ts";
import type {DocumentVersionsSettings} from "~/store/api/types/workflowDefinitions.ts";
import {getDocumentVersionsSettings} from "~/utils/documentVersionsConfig.ts";
import {getNumericField, getStringField} from "~/utils/fieldUtils.ts";
import {findWorkflowStep} from "~/utils/findWorkflowStep.ts";
import {parseReleaseLogEntries, resolveReleaseLogNote} from "~/utils/releaseLog.ts";
import {hasSubmissionContent} from "~/utils/submissionUtils.ts";

export type ReleasedDocumentVersion = {
    majorVersion: number;
    versionLabel: string;
    completedAt: string | null;
    releaseReason: string | null;
    /** Note from release log / submission, for history headers. */
    releaseText: string | null;
    stepVersionNumber: number;
    submission: Submission;
};

function getReleaseSubmission(
    version: WorkflowStepVersion,
    releaseForm: string,
): Submission | null {
    const submission = version.submissions.find((candidate) => {
        if (candidate.form.name !== releaseForm) return false;
        if (candidate.dateSubmitted) return true;
        return hasSubmissionContent(candidate);
    });
    return submission ?? null;
}

function getReleaseReason(submission: Submission, questionName: string): string | null {
    const answer = submission.answers.find((a) => a.questionName === questionName);
    const value = answer?.value;
    if (typeof value === "string" && value.trim().length > 0) return value.trim();
    return null;
}

function releasesFromStepSubmissions(
    submissions: Submission[],
    completedAt: string | null,
    settings: DocumentVersionsSettings,
): Omit<ReleasedDocumentVersion, "majorVersion" | "versionLabel" | "releaseText">[] {
    return submissions
        .filter(
            (submission) =>
                submission.form.name === settings.releaseForm &&
                (submission.dateSubmitted != null || hasSubmissionContent(submission)),
        )
        .map((submission, index) => ({
            completedAt: submission.dateSubmitted ?? completedAt,
            releaseReason: getReleaseReason(submission, settings.releaseReasonQuestion),
            stepVersionNumber: index + 1,
            submission,
        }));
}

function resolveRegisterReleaseNote(
    instance: WorkflowInstance,
    row: Omit<ReleasedDocumentVersion, "releaseText">,
): string | null {
    const register = instance.documentVersionReleases;
    if (!register?.length) return null;
    const match =
        register.find((entry) => entry.majorVersion === row.majorVersion) ??
        register.find((entry) => entry.versionLabel === row.versionLabel);
    return match?.releaseNote?.trim() || null;
}

function attachReleaseText(
    instance: WorkflowInstance,
    settings: DocumentVersionsSettings,
    rows: Omit<ReleasedDocumentVersion, "releaseText">[],
): ReleasedDocumentVersion[] {
    const log = getStringField(instance.fields, settings.releaseLogProperty);
    const entries = parseReleaseLogEntries(log);

    return rows.map((row, index) => {
        const fromRegister = resolveRegisterReleaseNote(instance, row);
        const fromLog = resolveReleaseLogNote(entries, index, row.versionLabel);
        const releaseText = fromRegister ?? fromLog ?? row.releaseReason;
        return {...row, releaseText};
    });
}

export function collectReleasedDocumentVersions(
    instance: WorkflowInstance,
): ReleasedDocumentVersion[] {
    const settings = getDocumentVersionsSettings(instance);
    if (!settings) return [];

    const review = findWorkflowStep(instance.steps, settings.releaseStep);
    if (!review) return [];

    let base: Omit<ReleasedDocumentVersion, "releaseText">[];

    if (!review.versions) {
        const flat = releasesFromStepSubmissions(
            review.submissions,
            review.dateCompleted,
            settings,
        );
        base = flat.map((row, index) => ({
            ...row,
            majorVersion: index + 1,
            versionLabel: `${index + 1}.0`,
        }));
    } else {
        const releases = (review.versions.history ?? [])
            .map((version) => {
                const submission = getReleaseSubmission(version, settings.releaseForm);
                if (!submission) return null;
                return {
                    version,
                    submission,
                    completedAt: version.completionTimestamp ?? submission.dateSubmitted ?? null,
                    releaseReason: getReleaseReason(submission, settings.releaseReasonQuestion),
                };
            })
            .filter((row): row is NonNullable<typeof row> => row != null)
            .sort((a, b) => a.version.versionNumber - b.version.versionNumber);

        base = releases.map((row) => ({
            majorVersion: row.version.versionNumber,
            versionLabel: `${row.version.versionNumber}.0`,
            completedAt: row.completedAt,
            releaseReason: row.releaseReason,
            stepVersionNumber: row.version.versionNumber,
            submission: row.submission,
        }));
    }

    return attachReleaseText(instance, settings, base);
}

export function resolveLatestReleasedDocumentLabel(
    releases: ReleasedDocumentVersion[],
): string | undefined {
    return releases.at(-1)?.versionLabel;
}

function isApprovedStatus(instance: WorkflowInstance, settings: DocumentVersionsSettings): boolean {
    return (
        getStringField(instance.fields, settings.statusBadgeProperty) ===
        settings.approvedStatusValue
    );
}

export function resolveWorkingDocumentLabel(
    instance: WorkflowInstance,
    releases: ReleasedDocumentVersion[],
): string | undefined {
    const settings = getDocumentVersionsSettings(instance);
    if (!settings) return undefined;

    const field = getStringField(instance.fields, settings.versionLabelProperty);
    const releasedMajor = getNumericField(instance.fields, settings.releasedMajorProperty);
    const workingMinor = getNumericField(instance.fields, settings.workingMinorProperty);
    const latestReleaseMajor = releases.at(-1)?.majorVersion;
    const effectiveMajor = Math.max(
        releasedMajor ?? 0,
        latestReleaseMajor ?? 0,
        releases.length,
        isApprovedStatus(instance, settings) ? 1 : 0,
    );

    if (effectiveMajor === 0) return field;

    if (field?.startsWith("0.")) {
        const legacyMinor = Number(field.match(/^0\.(\d+)$/)?.[1] ?? "1");
        if (workingMinor != null) {
            return `${effectiveMajor}.${workingMinor}`;
        }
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

export function resolveDocumentVersionLabelAtTime(
    releases: ReleasedDocumentVersion[],
    timestamp: string,
): string | undefined {
    if (releases.length === 0) return undefined;
    const at = new Date(timestamp).getTime();
    const releasedBefore = releases.filter(
        (release) => release.completedAt && new Date(release.completedAt).getTime() <= at + 60_000,
    );
    if (releasedBefore.length === 0) {
        return undefined;
    }
    return releasedBefore.at(-1)?.versionLabel;
}
