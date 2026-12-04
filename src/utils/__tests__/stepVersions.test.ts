import {describe, expect, it} from "vitest";

import type {WorkflowStep} from "~/store/api/types/instances.ts";
import type {Submission} from "~/store/api/types/submissions.ts";
import {mergeStepVersionsForDisplay} from "~/utils/stepVersions.ts";

const spineAnswer = (value: string): Submission =>
    ({
        id: `s-${value}`,
        answers: [{id: "a", questionName: "q", value, isVisible: true, files: []}],
        form: {name: "Spine", title: {en: ""}, layout: "Normal", pages: []},
    }) as Submission;

describe("mergeStepVersionsForDisplay", () => {
    it("orders history and current by attempt number ascending", () => {
        const step = {
            id: "Spine",
            versions: {
                current: {
                    versionNumber: 3,
                    completionTimestamp: null,
                    submissions: [spineAnswer("v3")],
                },
                history: [
                    {
                        versionNumber: 2,
                        completionTimestamp: null,
                        submissions: [spineAnswer("v2")],
                    },
                    {
                        versionNumber: 1,
                        completionTimestamp: null,
                        submissions: [spineAnswer("v1")],
                    },
                ],
            },
        } as WorkflowStep;

        const ordered = mergeStepVersionsForDisplay(step).map((version) => version.versionNumber);
        expect(ordered).toEqual([1, 2, 3]);
    });
});
