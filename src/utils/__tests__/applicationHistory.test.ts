import {describe, expect, it} from "vitest";

import type {InstanceHistoryItem, WorkflowInstance} from "~/store/api/types/instances.ts";
import type {DocumentVersionsSettings} from "~/store/api/types/workflowDefinitions.ts";
import {
    filterApplicationHistory,
    groupApplicationHistory,
    resolveHistoryReleaseIndex,
} from "~/utils/applicationHistory.ts";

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
    historyHiddenProperties: ["ReleaseReason"],
    historyHideBareEvents: ["Spine", "DocumentRelease", "DocumentReleased"],
    historyHideFormSubmissions: ["Spine", "Start"],
};

const baseInstance = {
    workflowDefinition: {name: "Application", documentVersions: documentVersionsSettings},
    steps: [],
    fields: [],
} as unknown as WorkflowInstance;

function event(
    id: string,
    titleEn: string,
    timestamp: string,
    sourceForm?: string,
): InstanceHistoryItem {
    return {
        id,
        type: "Event",
        title: {en: titleEn, nl: titleEn},
        timestamp,
        user: {
            userName: "u",
            displayName: "User",
            email: "",
            isExternal: false,
            isPending: false,
        },
        propertyHistory: undefined,
        undoHistory: undefined,
        sourceForm,
    };
}

describe("applicationHistory", () => {
    it("hides bare internal event ids from end-user history", () => {
        const items = [event("1", "Spine", "2026-12-04T14:00:00Z")];
        const rows = filterApplicationHistory(baseInstance, items);
        expect(rows).toHaveLength(0);
    });

    it("hides form submission events configured in YAML", () => {
        const items = [
            event("1", "Subject", "2026-12-04T14:00:00Z", "Spine"),
            event("2", "Security context", "2026-12-04T14:01:00Z", "SecurityContext"),
        ];
        const rows = filterApplicationHistory(baseInstance, items);
        expect(rows.map((r) => r.id)).toEqual(["2"]);
    });

    it("hides document version released events from detail rows", () => {
        const items = [
            event("1", "Document version released", "2026-12-04T14:00:00Z"),
            event("2", "DocumentRelease", "2026-12-04T14:00:00Z"),
            event("3", "Department changed", "2026-12-04T14:01:00Z"),
        ];
        const rows = filterApplicationHistory(baseInstance, items);
        expect(rows.map((r) => r.id)).toEqual(["3"]);
    });

    it("assigns release windows in order", () => {
        const releases = [
            {
                majorVersion: 1,
                versionLabel: "1.0",
                completedAt: "2026-12-04T10:00:00Z",
                releaseReason: "Initial",
                releaseText: "Initial",
                stepVersionNumber: 1,
                submission: {} as never,
            },
            {
                majorVersion: 2,
                versionLabel: "2.0",
                completedAt: "2026-12-04T11:00:00Z",
                releaseReason: "Update",
                releaseText: "Update",
                stepVersionNumber: 2,
                submission: {} as never,
            },
        ];
        expect(resolveHistoryReleaseIndex(releases, "2026-12-04T09:00:00Z")).toBe(-1);
        expect(resolveHistoryReleaseIndex(releases, "2026-12-04T10:00:00Z")).toBe(0);
        expect(resolveHistoryReleaseIndex(releases, "2026-12-04T10:30:00Z")).toBe(0);
        expect(resolveHistoryReleaseIndex(releases, "2026-12-04T11:00:00Z")).toBe(1);
    });

    it("groups rows into draft and release buckets", () => {
        const instance = {
            ...baseInstance,
            steps: [
                {
                    id: "Review",
                    submissions: [
                        {
                            form: {name: "DocumentRelease"},
                            dateSubmitted: "2026-12-04T11:00:00Z",
                            answers: [{questionName: "ReleaseReason", value: "Go live"}],
                        },
                    ],
                },
            ],
        } as unknown as WorkflowInstance;

        const rows = filterApplicationHistory(instance, [
            event("draft", "Description changed", "2026-12-04T09:00:00Z"),
            event("rel", "Document version released", "2026-12-04T11:00:00Z"),
        ]);
        const groups = groupApplicationHistory(instance, rows);
        expect(groups.some((g) => g.id === "draft")).toBe(false);
        const releaseOne = groups.find((g) => g.id === "release-1");
        expect(releaseOne).toBeDefined();
        expect(releaseOne!.items.some((row) => row.id === "draft")).toBe(true);
    });
});
