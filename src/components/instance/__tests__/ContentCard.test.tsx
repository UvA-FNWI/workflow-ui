import {cleanup, render, screen} from "@testing-library/react";
import {afterEach, expect, it, vi} from "vitest";

import {ContentCard} from "../ContentCard";
import type {WorkflowInstance, WorkflowStep} from "~/store/api/types/instances";

vi.mock("~/hooks/useTranslate", () => ({
    useTranslate: () => ({
        l: (value?: {en?: string}) => value?.en ?? "",
        t: (key: string) => key,
    }),
}));

vi.mock("~/store/api/settingsApi", () => ({
    useGetSettingsQuery: () => ({
        data: {
            ui: {
                groups: {
                    general: {title: {en: "General section"}, order: 0},
                    pilot: {title: {en: "Pilot section"}, order: 1},
                },
            },
        },
    }),
}));

vi.mock("~/components/instance/StepCard", () => ({
    StepCard: ({step}: {step: WorkflowStep}) => <div data-testid={`step-${step.id}`} />,
}));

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

const baseInstance = {
    id: "instance-1",
    title: null,
    workflowDefinition: {name: "Thesis", title: {en: "Thesis"}},
    steps: [] as WorkflowStep[],
} as WorkflowInstance;

afterEach(cleanup);

it("groups dossier steps under settings section headings", () => {
    render(
        <ContentCard
            isLoading={false}
            instance={{
                ...baseInstance,
                steps: [makeStep("Start", "general"), makeStep("Pilot", "pilot")],
            }}
        />,
    );

    expect(screen.getByRole("heading", {name: "General section"})).toBeVisible();
    expect(screen.getByRole("heading", {name: "Pilot section"})).toBeVisible();
    expect(screen.getByTestId("step-Start")).toBeVisible();
    expect(screen.getByTestId("step-Pilot")).toBeVisible();
});

it("expands parallel assurance parent into child step cards", () => {
    const child = (id: string, group: string): WorkflowStep => makeStep(id, group);
    render(
        <ContentCard
            isLoading={false}
            instance={{
                ...baseInstance,
                workflowDefinition: {
                    name: "Application",
                    title: {en: "Application", nl: "Application"},
                } as WorkflowInstance["workflowDefinition"],
                steps: [
                    {
                        ...makeStep("Assurance", "general"),
                        hierarchyMode: "Parallel",
                        children: [
                            child("Security", "security"),
                            child("Classification", "security"),
                            child("Privacy", "privacy"),
                        ],
                    },
                ],
            }}
        />,
    );

    expect(screen.queryByTestId("step-Assurance")).not.toBeInTheDocument();
    expect(screen.getByTestId("step-Security")).toBeVisible();
    expect(screen.getByTestId("step-Classification")).toBeVisible();
    expect(screen.getByTestId("step-Privacy")).toBeVisible();
});

it("omits section headings when every step shares one group", () => {
    render(
        <ContentCard
            isLoading={false}
            instance={{...baseInstance, steps: [makeStep("A"), makeStep("B")]}}
        />,
    );

    expect(screen.queryByRole("heading")).not.toBeInTheDocument();
    expect(screen.getByTestId("step-A")).toBeVisible();
});
