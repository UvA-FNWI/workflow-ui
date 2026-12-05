import {describe, expect, it} from "vitest";

import type {WorkflowInstance} from "~/store/api/types/instances.ts";
import {shouldOfferStepUndo} from "~/utils/undoPolicy.ts";

const l = (value?: {en?: string}) => value?.en;

const documentVersionsSettings = {
    enabled: true,
} as WorkflowInstance["workflowDefinition"]["documentVersions"];

describe("shouldOfferStepUndo", () => {
    it("allows undo on workflows without documentVersions history", () => {
        const instance = {
            workflowDefinition: {name: "Privacy"},
        } as WorkflowInstance;
        expect(
            shouldOfferStepUndo(instance, "Review", {sourceTitle: {en: "Release document 1.0"}}, l),
        ).toBe(true);
    });

    it("blocks undo on release gate steps for document version dossiers", () => {
        const instance = {
            workflowDefinition: {name: "Application", documentVersions: documentVersionsSettings},
        } as WorkflowInstance;
        expect(shouldOfferStepUndo(instance, "Review", {sourceTitle: {en: "Edit"}}, l)).toBe(false);
        expect(shouldOfferStepUndo(instance, "Approved", {sourceTitle: {en: "Edit"}}, l)).toBe(
            false,
        );
    });

    it("blocks undo when source title indicates document release", () => {
        const instance = {
            workflowDefinition: {name: "Application", documentVersions: documentVersionsSettings},
        } as WorkflowInstance;
        expect(
            shouldOfferStepUndo(instance, "Spine", {sourceTitle: {en: "Release document 2.0"}}, l),
        ).toBe(false);
        expect(
            shouldOfferStepUndo(
                instance,
                "Spine",
                {sourceTitle: {nl: "Documentversie vrijgeven"}},
                l,
            ),
        ).toBe(false);
    });
});
