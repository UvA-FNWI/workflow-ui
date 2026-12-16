import {describe, expect, it} from "vitest";

import type {WorkflowInstance} from "~/store/api/types/instances.ts";
import {instanceShowsParentInChrome} from "~/utils/instanceParentChrome.ts";

describe("instanceShowsParentInChrome", () => {
    it("is false without parentId", () => {
        expect(
            instanceShowsParentInChrome({
                parentId: null,
                workflowDefinition: {isEmbedded: false},
            } as WorkflowInstance),
        ).toBe(false);
    });

    it("is false for embedded child workflows", () => {
        expect(
            instanceShowsParentInChrome({
                parentId: "parent-1",
                workflowDefinition: {isEmbedded: true},
            } as WorkflowInstance),
        ).toBe(false);
    });

    it("is true for non-embedded child workflows", () => {
        expect(
            instanceShowsParentInChrome({
                parentId: "parent-1",
                workflowDefinition: {isEmbedded: false},
            } as WorkflowInstance),
        ).toBe(true);
    });

    it("prefers showParentInChrome from the API", () => {
        expect(
            instanceShowsParentInChrome({
                parentId: "parent-1",
                showParentInChrome: false,
                workflowDefinition: {isEmbedded: false},
            } as WorkflowInstance),
        ).toBe(false);
    });
});
