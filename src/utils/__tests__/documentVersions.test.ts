import {describe, expect, it} from "vitest";

import type {WorkflowInstance, WorkflowStep} from "~/store/api/types/instances.ts";
import type {Submission} from "~/store/api/types/submissions.ts";
import type {DocumentVersionsSettings} from "~/store/api/types/workflowDefinitions.ts";
import {applicationShowsDocumentRegister} from "~/utils/applicationContentSteps.ts";
import {
    collectReleasedDocumentVersions,
    resolveWorkingDocumentLabel,
} from "~/utils/documentVersions.ts";

const documentVersionsSettings: DocumentVersionsSettings = {
    enabled: true,
    releaseStep: "Review",
    releaseForm: "DocumentRelease",
    releaseReasonQuestion: "ReleaseReason",
    releaseLogProperty: "DocumentReleaseLog",
    versionLabelProperty: "DocumentVersionLabel",
    releasedMajorProperty: "DocumentReleasedMajor",
    workingMinorProperty: "DocumentWorkingMinor",
    statusBadgeProperty: "StatusBadge",
    approvedStatusValue: "Approved",
    releasedEvent: "DocumentReleased",
    historyHiddenProperties: [],
    historyHideBareEvents: [],
    historyHideFormSubmissions: [],
};

const releaseSubmission = (reason: string, date: string): Submission =>
    ({
        id: "DocumentRelease",
        dateSubmitted: date,
        permissions: ["View"],
        answers: [
            {id: "1", questionName: "ReleaseReason", value: reason, isVisible: true, files: []},
        ],
        form: {name: "DocumentRelease", title: {en: "Release"}, layout: "Normal", pages: []},
    }) as Submission;

const reviewStep = (versions: WorkflowStep["versions"]): WorkflowStep =>
    ({
        id: "Review",
        versions,
    }) as WorkflowStep;

describe("collectReleasedDocumentVersions", () => {
    it("orders releases by completion time and labels majors", () => {
        const instance = {
            workflowDefinition: {name: "Application", documentVersions: documentVersionsSettings},
            steps: [
                reviewStep({
                    current: null,
                    history: [
                        {
                            versionNumber: 1,
                            completionTimestamp: "2026-01-02T12:00:00Z",
                            submissions: [releaseSubmission("First", "2026-01-02T12:00:00Z")],
                        },
                        {
                            versionNumber: 2,
                            completionTimestamp: "2026-03-01T09:00:00Z",
                            submissions: [releaseSubmission("Second", "2026-03-01T09:00:00Z")],
                        },
                    ],
                }),
            ],
            fields: [
                {
                    key: "DocumentReleaseLog",
                    value: "2.0 — Second\n1.0 — First",
                    title: {en: ""},
                    isHighlighted: false,
                },
            ],
        } as unknown as WorkflowInstance;

        const withRegister = {
            ...instance,
            documentVersionReleases: [
                {
                    majorVersion: 1,
                    versionLabel: "1.0",
                    releaseNote: "First",
                    releasedAt: "2026-01-02T12:00:00Z",
                    releasedBy: "User",
                },
                {
                    majorVersion: 2,
                    versionLabel: "2.0",
                    releaseNote: "Second",
                    releasedAt: "2026-03-01T09:00:00Z",
                    releasedBy: "User",
                },
            ],
        } as unknown as WorkflowInstance;

        const releases = collectReleasedDocumentVersions(withRegister);
        expect(releases).toHaveLength(2);
        expect(releases[0]?.versionLabel).toBe("1.0");
        expect(releases[0]?.releaseReason).toBe("First");
        expect(releases[0]?.releaseText).toBe("First");
        expect(releases[1]?.versionLabel).toBe("2.0");
        expect(releases[1]?.releaseReason).toBe("Second");
        expect(releases[1]?.releaseText).toBe("Second");
    });

    it("reconciles stale 0.x header label after a release row exists", () => {
        const instance = {
            workflowDefinition: {name: "Application", documentVersions: documentVersionsSettings},
            fields: [
                {key: "DocumentVersionLabel", value: "0.1", title: {en: ""}, isHighlighted: false},
            ],
        } as unknown as WorkflowInstance;
        const releases = [{majorVersion: 1, versionLabel: "1.0"}] as ReturnType<
            typeof collectReleasedDocumentVersions
        >;
        expect(resolveWorkingDocumentLabel(instance, releases)).toBe("1.0");
    });

    it("shows document register on Application after approval", () => {
        const instance = {
            workflowDefinition: {name: "Application"},
            currentStep: "Approved",
            steps: [{id: "Review", submissions: []}],
            fields: [
                {key: "StatusBadge", value: "Approved", title: {en: ""}, isHighlighted: false},
            ],
        } as unknown as WorkflowInstance;
        expect(applicationShowsDocumentRegister(instance)).toBe(true);
    });

    it("reconciles stale 0.1 label after 2.0 was released", () => {
        const instance = {
            workflowDefinition: {name: "Application", documentVersions: documentVersionsSettings},
            fields: [
                {key: "DocumentVersionLabel", value: "0.1", title: {en: ""}, isHighlighted: false},
                {key: "DocumentReleasedMajor", value: 2, title: {en: ""}, isHighlighted: false},
                {key: "DocumentWorkingMinor", value: 1, title: {en: ""}, isHighlighted: false},
            ],
        } as unknown as WorkflowInstance;
        const releases = [
            {majorVersion: 1, versionLabel: "1.0"},
            {majorVersion: 2, versionLabel: "2.0"},
        ] as ReturnType<typeof collectReleasedDocumentVersions>;
        expect(resolveWorkingDocumentLabel(instance, releases)).toBe("2.1");
    });

    it("maps 0.2 draft to 1.2 when one release exists", () => {
        const instance = {
            workflowDefinition: {name: "Application", documentVersions: documentVersionsSettings},
            fields: [
                {key: "DocumentVersionLabel", value: "0.2", title: {en: ""}, isHighlighted: false},
            ],
        } as unknown as WorkflowInstance;
        const releases = [{majorVersion: 1, versionLabel: "1.0"}] as ReturnType<
            typeof collectReleasedDocumentVersions
        >;
        expect(resolveWorkingDocumentLabel(instance, releases)).toBe("1.2");
    });
});
