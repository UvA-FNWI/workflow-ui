import {cleanup, render, screen} from "@testing-library/react";
import {afterEach, beforeEach, describe, expect, it, vi} from "vitest";

import {WorkflowProgressBar} from "../WorkflowProgressBar";
import type {WorkflowStep} from "~/store/api/types/instances";

vi.mock("~/hooks/useTranslate", () => ({
    useTranslate: () => ({l: (value: {nl: string}) => value.nl}),
}));

afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
});

const step = (id: string): WorkflowStep => ({
    id,
    title: {en: id, nl: id},
    isAvailable: true,
    isActive: true,
    icon: null,
    event: id,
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

beforeEach(() => {
    vi.stubGlobal(
        "ResizeObserver",
        class {
            observe = vi.fn();
            disconnect = vi.fn();
        },
    );
});

it.each([
    ["Red", "red-brand"],
    ["Green", "green-600"],
    ["Grey", "grey-600"],
    ["Blue", "navy-600"],
    ["Orange", "orange-600"],
    ["None", "red-brand"],
    [null, "red-brand"],
] as const)("uses %s for completed markers only", (color, token) => {
    const icon = color ? {type: "checkmark-solid", color} : null;
    const steps = [
        {...step("Done"), icon, dateCompleted: "2026-09-15T12:00:00Z"},
        {...step("Current"), icon},
    ];
    const {container} = render(<WorkflowProgressBar steps={steps} currentStep="Current" />);
    const [done, current] = container.querySelectorAll("span.rounded-full");
    expect(done).toHaveClass(`bg-${token}`, `border-${token}`, "text-white");
    expect(current).toHaveClass("bg-white", "border-red-brand", "text-red-brand");
});

describe.each([
    ["Sequential", "CollapsibleRows", true, "Stage zoeken", 1],
    ["Sequential", "Combined", true, "Stage zoeken", 1],
    ["Sequential", "CollapsibleRows", undefined, "Update oktober", 2],
    ["Sequential", "Combined", false, "Update oktober", 2],
    ["Parallel", "CollapsibleRows", false, "Stage zoeken", 1],
    ["Parallel", "Combined", undefined, "Stage zoeken", 1],
] as const)(
    "%s with %s and singleProgressMarker=%s",
    (hierarchyMode, childrenLayout, singleProgressMarker, label, count) => {
        it.each(["Update oktober", "Stage zoeken"])(
            "shows the correct markers when %s is current",
            (currentStep) => {
                const group = {
                    ...step("Stage zoeken"),
                    hierarchyMode,
                    childrenLayout,
                    singleProgressMarker,
                    children: [
                        {...step("Start (september)"), dateCompleted: "2026-09-15T12:00:00Z"},
                        step("Update oktober"),
                    ],
                };

                const {container} = render(
                    <WorkflowProgressBar steps={[group]} currentStep={currentStep} />,
                );

                expect(container.querySelectorAll("svg")).toHaveLength(count);
                expect(screen.getByText(label)).toBeInTheDocument();
            },
        );
    },
);
