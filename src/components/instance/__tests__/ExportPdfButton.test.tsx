import {cleanup, render, screen} from "@testing-library/react";
import {afterEach, describe, expect, it, vi} from "vitest";

import {ExportPdfButton} from "../ExportPdfButton";
import type {WorkflowInstance} from "~/store/api/types/instances";

vi.mock("~/hooks/useTranslate.ts", () => ({
    useTranslate: () => ({
        t: (key: string) => key,
    }),
}));

vi.mock("react-i18next", () => ({
    useTranslation: () => ({i18n: {language: "en"}}),
}));

const toast = {error: vi.fn(), success: vi.fn(), custom: vi.fn()};
vi.mock("@uva-fnwi/datanose-ui", async () => {
    const actual =
        await vi.importActual<typeof import("@uva-fnwi/datanose-ui")>("@uva-fnwi/datanose-ui");
    return {
        ...actual,
        useToast: () => toast,
    };
});

const exportTrigger = vi.fn(() => ({
    unwrap: () => Promise.resolve({blob: new Blob(), filename: "thesis.pdf"}),
}));

vi.mock("~/store/api/pdfApi", () => ({
    pdfEndpoints: {
        exportInstancePdf: {
            useMutation: () => [exportTrigger, {isLoading: false}],
        },
    },
}));

afterEach(() => {
    cleanup();
    vi.clearAllMocks();
});

const baseInstance: WorkflowInstance = {
    id: "inst-1",
    title: "Thesis",
    workflowDefinition: {
        name: "Project",
        title: null,
        description: null,
        icon: null,
        titlePlural: {en: "Projects", nl: "Projecten"},
        index: null,
        isAlwaysVisible: true,
        inheritsFrom: null,
        isEmbedded: false,
        screens: [],
        properties: [],
        canCreateInstance: false,
        isPropertyOnly: false,
        pdfExportEnabled: true,
    },
    currentStep: "Start",
    fields: [],
    steps: [
        {
            id: "Start",
            title: {en: "Start", nl: "Start"},
            icon: null,
            event: "Start",
            dateCompleted: null,
            deadline: null,
            children: null,
            versions: null,
            headerStatus: null,
            resultsType: "Normal",
            expectsSubmission: true,
            hasSubmission: true,
            hierarchyMode: "Sequential",
            childrenLayout: "Combined",
            isAvailable: true,
            isActive: true,
            submissions: [],
        },
    ],
    submissions: [],
    actions: [],
    pinnedActions: [],
    permissions: ["ExportInstancePdf", "View"],
    canUseAdminTools: false,
    canImpersonate: false,
    viewerRoles: [],
    infoCards: [],
    parentId: null,
    showParentInChrome: false,
    relatedScreens: [],
    stopMessage: null,
};

describe("ExportPdfButton", () => {
    it("renders export card when export is enabled and permitted", () => {
        render(<ExportPdfButton instance={baseInstance} />);

        expect(screen.getByText("instance.export.pdf")).toBeDefined();
        expect(screen.getByText("instance.export.description")).toBeDefined();
    });

    it("renders nothing when pdf export is disabled on the workflow type", () => {
        render(
            <ExportPdfButton
                instance={{
                    ...baseInstance,
                    workflowDefinition: {
                        ...baseInstance.workflowDefinition,
                        pdfExportEnabled: false,
                    },
                }}
            />,
        );

        expect(screen.queryByText("instance.export.pdf")).toBeNull();
    });

    it("renders nothing without ExportInstancePdf permission", () => {
        render(
            <ExportPdfButton
                instance={{
                    ...baseInstance,
                    permissions: ["View"],
                }}
            />,
        );

        expect(screen.queryByText("instance.export.pdf")).toBeNull();
    });

    it("treats version history as an object, not a list", () => {
        render(
            <ExportPdfButton
                instance={{
                    ...baseInstance,
                    steps: [
                        {
                            ...baseInstance.steps[0],
                            hasSubmission: false,
                            versions: {
                                current: {
                                    versionNumber: 1,
                                    completionTimestamp: null,
                                    submissions: [
                                        {
                                            id: "sub-1",
                                            permissions: [],
                                            answers: [
                                                {
                                                    id: "a1",
                                                    questionName: "Title",
                                                    value: "Thesis",
                                                    isVisible: true,
                                                    files: [],
                                                },
                                            ],
                                            form: {
                                                name: "Start",
                                                title: {en: "Start", nl: "Start"},
                                                layout: "Normal",
                                                pages: [],
                                            },
                                        },
                                    ],
                                },
                                history: [],
                            },
                        },
                    ],
                }}
            />,
        );

        expect(screen.getByText("instance.export.pdf")).toBeDefined();
    });

    it("renders nothing when there is no exportable content", () => {
        render(
            <ExportPdfButton
                instance={{
                    ...baseInstance,
                    steps: [{...baseInstance.steps[0], hasSubmission: false}],
                }}
            />,
        );

        expect(screen.queryByText("instance.export.pdf")).toBeNull();
    });
});
