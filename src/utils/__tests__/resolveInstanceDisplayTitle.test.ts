import {describe, expect, it} from "vitest";

import {resolveInstanceDisplayTitle} from "~/utils/resolveInstanceDisplayTitle.ts";

const t = (key: string, options?: Record<string, string>) =>
    options ? `${key}:${options.workflow ?? ""}` : key;
const l = (value?: {en?: string} | null) => value?.en ?? "";

describe("resolveInstanceDisplayTitle", () => {
    it("prefers the API instance title", () => {
        expect(
            resolveInstanceDisplayTitle({
                instanceTitle: "  CRM system  ",
                workflowDefinition: {title: {en: "Subject", nl: "Subject"}},
                t,
                l,
            }),
        ).toBe("CRM system");
    });

    it("uses an untitled workflow label when the title template is still empty", () => {
        expect(
            resolveInstanceDisplayTitle({
                instanceTitle: "",
                workflowDefinition: {
                    title: {
                        en: "Information security and privacy risk assessment",
                        nl: "Information security and privacy risk assessment",
                    },
                },
                t,
                l,
            }),
        ).toBe("instance.untitled_workflow:Information security and privacy risk assessment");
    });

    it("falls back to a generic untitled dossier label", () => {
        expect(
            resolveInstanceDisplayTitle({
                instanceTitle: null,
                workflowDefinition: {title: null},
                t,
                l,
            }),
        ).toBe("instance.untitled");
    });
});
