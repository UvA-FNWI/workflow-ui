import {describe, expect, it} from "vitest";

import type {WorkflowStep} from "~/store/api/types/instances";
import {groupWorkflowSteps} from "~/utils/stepGroups";

const makeStep = (id: string, group?: string): WorkflowStep => ({
    id,
    group,
    isAvailable: true,
    isActive: true,
    title: {en: id, nl: id},
    icon: null,
    event: "Done",
    dateCompleted: null,
    deadline: null,
    children: null,
    versions: null,
    submissions: [],
    headerStatus: null,
    resultsType: "Normal",
    expectsSubmission: false,
    hasSubmission: false,
    hierarchyMode: "Sequential",
    childrenLayout: "Combined",
});

describe("groupWorkflowSteps", () => {
    it("orders sections by settings registry and keeps step order within a group", () => {
        const steps = [
            makeStep("Upload", "general"),
            makeStep("PilotStep", "pilot"),
            makeStep("Start", "general"),
        ];
        const groups = groupWorkflowSteps(
            steps,
            {
                general: {title: {en: "Courses", nl: "Cursussen"}, order: 0},
                pilot: {title: {en: "Playground", nl: "Speeltuin"}, order: 1},
            },
            (groupId, configured) => configured?.en ?? groupId,
        );

        expect(groups.map((group) => group.id)).toEqual(["general", "pilot"]);
        expect(groups[0]?.items.map((step) => step.id)).toEqual(["Upload", "Start"]);
        expect(groups[1]?.items.map((step) => step.id)).toEqual(["PilotStep"]);
        expect(groups[1]?.title).toBe("Playground");
    });

    it("falls back to group id when the registry has no title", () => {
        const groups = groupWorkflowSteps([makeStep("Only", "custom")], {}, (groupId) => groupId);
        expect(groups).toEqual([
            expect.objectContaining({id: "custom", title: "custom", items: [expect.any(Object)]}),
        ]);
    });
});
