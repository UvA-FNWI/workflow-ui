import {describe, expect, it} from "vitest";

import type {WorkflowInstance} from "~/store/api/types/instances.ts";
import {relatedScreensScopeParentId} from "~/utils/relatedScreensScope.ts";

describe("relatedScreensScopeParentId", () => {
    it("uses the current instance when a related screen has matchProperty", () => {
        const instance = {
            parentId: "parent-1",
            relatedScreens: [
                {
                    workflowDefinition: "FunctionAssignment",
                    screenName: "OtherAssignments",
                    title: {en: "Other"},
                    matchProperty: "Person",
                },
            ],
        } as WorkflowInstance;

        expect(relatedScreensScopeParentId(instance, "current-1")).toBe("current-1");
    });

    it("uses parentId for child related screens without matchProperty", () => {
        const instance = {
            parentId: "parent-1",
            relatedScreens: [
                {
                    workflowDefinition: "DpiaAssessment",
                    screenName: "Dpias",
                    title: {en: "DPIAs"},
                },
            ],
        } as WorkflowInstance;

        expect(relatedScreensScopeParentId(instance, "child-1")).toBe("parent-1");
    });
});
