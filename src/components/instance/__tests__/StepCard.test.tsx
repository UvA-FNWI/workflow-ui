import {cleanup, fireEvent, render, screen, within} from "@testing-library/react";
import {afterEach, expect, it, vi} from "vitest";

import {StepCard} from "../StepCard.tsx";
import type {
    Action,
    StepDeadline,
    WorkflowInstance,
    WorkflowStep,
} from "~/store/api/types/instances.ts";
import type {Submission} from "~/store/api/types/submissions.ts";

vi.mock("~/hooks/useTranslate.ts", () => ({
    useTranslate: () => ({
        l: (value?: {en: string}) => value?.en ?? "",
        t: (key: string) => key,
    }),
}));

vi.mock("~/components/instance/StepCardBody.tsx", () => ({
    StepCardBody: ({
        step,
        actions,
        activeAction,
        emptyStateMessage,
    }: {
        step: WorkflowStep;
        actions: Action[];
        activeAction: Action | null;
        emptyStateMessage: string | null;
    }) => (
        <div data-testid={`step-content-${step.id}`}>
            <span data-testid="step-content">{activeAction?.form ?? "Submission content"}</span>
            {emptyStateMessage && <span>{emptyStateMessage}</span>}
            <span data-testid={`actions-${step.id}`}>{actions.map((a) => a.id).join(",")}</span>
            <span data-testid={`version-count-${step.id}`}>
                {step.versions?.history.flatMap((version) => version.submissions).length ?? 0}
            </span>
        </div>
    ),
}));

vi.mock("../FormPreviewModal", () => ({
    FormPreviewModal: ({forms}: {forms: {name: string}[]}) => (
        <div role="dialog">{forms.map((form) => form.name).join(",")}</div>
    ),
}));

afterEach(cleanup);

const deadline: StepDeadline = {
    date: "2000-01-01T00:00:00Z",
    type: "Hard",
    isPassed: false,
    message: null,
};

const makeStep = (overrides: Partial<WorkflowStep> = {}): WorkflowStep => ({
    id: "Step",
    isAvailable: true,
    isActive: true,
    title: {en: "Step", nl: "Stap"},
    icon: null,
    event: "Submit",
    dateCompleted: null,
    deadline,
    children: null,
    versions: null,
    submissions: [],
    headerStatus: null,
    resultsType: "Normal",
    expectsSubmission: true,
    hasSubmission: false,
    hierarchyMode: "Sequential",
    childrenLayout: "Combined",
    ...overrides,
});

const action: Action = {
    id: "SubmitForm_Proposal",
    name: "SubmitProposal",
    type: "SubmitForm",
    form: "Proposal",
    title: {en: "Submit", nl: "Indienen"},
    steps: ["Step"],
    intent: "Primary",
    formLayout: "Normal",
};

const makeInstance = (step: WorkflowStep, actions: Action[] = []): WorkflowInstance => ({
    id: "instance",
    title: null,
    workflowDefinition: {
        name: "Project",
        title: null,
        titlePlural: {en: "Projects", nl: "Projecten"},
        languages: ["en", "nl"],
        index: null,
        isAlwaysVisible: true,
        inheritsFrom: null,
        isEmbedded: false,
        screens: [],
        properties: [],
        canCreateInstance: false,
        isPropertyOnly: false,
    },
    currentStep: step.id,
    fields: [],
    steps: [step],
    submissions: [],
    actions,
    pinnedActions: [],
    permissions: [],
    canUseAdminTools: false,
    canImpersonate: false,
    viewerRoles: [],
    infoCards: [],
    stoppedProgress: null,
});

it("opens a preview for a future step inside a collapsed group", () => {
    const child = makeStep({
        id: "Assessment",
        title: {en: "Assessment", nl: "Beoordeling"},
        isAvailable: false,
        expectsSubmission: false,
    });
    const parent = makeStep({
        children: [child],
        childrenLayout: "CollapsibleRows",
        isAvailable: false,
        expectsSubmission: false,
    });
    const instance = {
        ...makeInstance(parent),
        currentStep: "Earlier",
        previewableForms: [
            {name: "Review", title: child.title, step: child.id},
            {name: "Other", title: child.title, step: "OtherStep"},
        ],
    };
    render(<StepCard step={parent} instance={instance} />);

    fireEvent.click(screen.getByRole("button", {name: /^Step/}));
    const assessment = screen.getByRole("group", {name: "Assessment"});
    expect(
        within(assessment).queryByRole("button", {name: "form_preview.entry_point"}),
    ).not.toBeInTheDocument();
    fireEvent.click(within(assessment).getByRole("button", {name: /^Assessment/}));
    fireEvent.click(within(assessment).getByRole("button", {name: "form_preview.entry_point"}));
    expect(screen.getByRole("dialog")).toHaveTextContent(/^Review$/);
});

it.each([false, true])(
    "uses backend availability even when the step order disagrees: %s",
    (isAvailable) => {
        const step = makeStep({isAvailable, isActive: isAvailable});
        const instance = makeInstance(step);
        const current = makeStep({id: "Other"});
        instance.steps = isAvailable ? [current, step] : [step, current];
        instance.currentStep = current.id;

        render(<StepCard step={step} instance={instance} />);

        const header = screen.getByRole("button", {name: /^Step/});
        if (isAvailable) expect(header).toBeEnabled();
        else expect(header).toBeDisabled();
    },
);

it.each([
    {currentStep: "FinalEvaluation", isActive: true, showsDeadline: true},
    {currentStep: "FinalReportPhase", isActive: true, showsDeadline: true},
    {currentStep: "FinalEvaluation", isActive: false, showsDeadline: false},
])(
    "resolves the Final report deadline with currentStep=$currentStep and isActive=$isActive",
    ({currentStep, isActive, showsDeadline}) => {
        const report = makeStep({id: "FinalReport", isActive});
        const phase = makeStep({
            id: "FinalReportPhase",
            title: {en: "Final report", nl: "Stageverslag"},
            deadline: null,
            children: [report],
        });
        const instance = makeInstance(phase);
        instance.currentStep = currentStep;

        render(<StepCard step={phase} instance={instance} />);

        const header = screen.getByRole("button", {name: /^Final report/});
        if (showsDeadline) expect(header).toHaveTextContent("progress.deadline");
        else expect(header).not.toHaveTextContent("progress.deadline");
    },
);

it.each([
    {parentDate: null, expectedDate: "20/09/2026"},
    {parentDate: "2026-09-22T00:00:00+02:00", expectedDate: "20/09/2026"},
    {parentDate: "2026-09-19T00:00:00+02:00", expectedDate: "19/09/2026"},
])(
    "shows the earliest deadline in the parent header with parent deadline $parentDate",
    ({parentDate, expectedDate}) => {
        const later = makeStep({
            id: "Later",
            deadline: {...deadline, date: "2026-09-20T23:45:00-03:00"},
        });
        const earlier = makeStep({
            id: "Earlier",
            deadline: {...deadline, date: "2026-09-21T02:00:00+05:00"},
        });
        const inactive = makeStep({id: "Inactive", isActive: false});
        const parent = makeStep({
            deadline: parentDate ? {...deadline, date: parentDate} : null,
            children: [later, earlier, inactive],
        });

        render(<StepCard step={parent} instance={makeInstance(parent)} />);

        expect(screen.getByRole("button", {name: /^Step/})).toHaveTextContent(expectedDate);
    },
);

const expiredStatus = {
    type: "Error",
    label: null,
} as const;
const expiredMessage = {en: "**Too late.** Contact your coordinator.", nl: "Te laat."};

it("replaces an already open form with the configured hard deadline message after a refresh", () => {
    const step = makeStep();
    const {rerender} = render(<StepCard step={step} instance={makeInstance(step, [action])} />);
    expect(screen.getByText("Proposal")).toBeInTheDocument();

    const expiredStep = makeStep({
        deadline: {...deadline, isPassed: true, message: expiredMessage},
        headerStatus: expiredStatus,
        expectsSubmission: false,
    });
    rerender(<StepCard step={expiredStep} instance={makeInstance(expiredStep)} />);

    expect(screen.getByText("Too late.").tagName).toBe("STRONG");
    expect(screen.getByText("status.deadline_passed")).toBeInTheDocument();
    expect(screen.queryByTestId("step-content")).not.toBeInTheDocument();
});

it("keeps the form available for a passed soft deadline", () => {
    const step = makeStep({
        headerStatus: expiredStatus,
        deadline: {...deadline, type: "Soft", isPassed: true},
    });
    render(<StepCard step={step} instance={makeInstance(step, [action])} />);

    expect(screen.getByText("Proposal")).toBeInTheDocument();
    expect(screen.getByText("status.deadline_passed")).toBeInTheDocument();
    expect(screen.queryByText("instance.deadline_passed")).not.toBeInTheDocument();
});

it("shows a child deadline message while another parallel child's form remains available", () => {
    const child = makeStep({deadline: {...deadline, isPassed: true, message: expiredMessage}});
    const sibling = makeStep({id: "Sibling"});
    const parent = makeStep({id: "Parent", children: [child, sibling], hierarchyMode: "Parallel"});
    render(
        <StepCard
            step={parent}
            instance={makeInstance(parent, [{...action, steps: ["Sibling"]}])}
        />,
    );

    expect(screen.getByText("Too late.")).toBeInTheDocument();
    expect(screen.getByText("Proposal")).toBeInTheDocument();
});

it("replaces the parent card content when its expired child has no remaining actions", () => {
    const child = makeStep({
        deadline: {...deadline, isPassed: true, message: expiredMessage},
        headerStatus: expiredStatus,
        expectsSubmission: false,
    });
    const parent = makeStep({
        id: "Parent",
        deadline: null,
        headerStatus: expiredStatus,
        children: [child],
        expectsSubmission: false,
    });
    render(<StepCard step={parent} instance={makeInstance(parent)} />);

    expect(screen.getByText("Too late.")).toBeInTheDocument();
    expect(screen.queryByTestId("step-content")).not.toBeInTheDocument();
    expect(screen.getByText("status.deadline_passed")).toBeInTheDocument();
});

it("preserves completed step content without a deadline warning", () => {
    const step = makeStep({dateCompleted: "1999-12-31T00:00:00Z"});
    render(<StepCard step={step} instance={makeInstance(step)} />);

    expect(screen.getByTestId("step-content")).toBeInTheDocument();
    expect(screen.queryByText("status.deadline_passed")).not.toBeInTheDocument();
});

it("shows the default message when the backend reports closure without custom text", () => {
    const step = makeStep({deadline: {...deadline, isPassed: true}, expectsSubmission: false});
    render(<StepCard step={step} instance={makeInstance(step)} />);
    expect(screen.getByText("instance.deadline_passed")).toBeInTheDocument();
});

it("keeps a configured header label when a deadline has passed", () => {
    const step = makeStep({
        deadline: {...deadline, isPassed: true},
        headerStatus: {type: "Error", label: {en: "Contact staff", nl: "Neem contact op"}},
    });
    render(<StepCard step={step} instance={makeInstance(step)} />);
    expect(screen.getByText("Contact staff")).toBeInTheDocument();
    expect(screen.queryByText("status.deadline_passed")).not.toBeInTheDocument();
});

it("renders configured children as independently expandable rows with their own actions", () => {
    const first = makeStep({id: "Report1", title: {en: "Report 1", nl: "Rapport 1"}});
    const second = makeStep({id: "Report2", title: {en: "Report 2", nl: "Rapport 2"}});
    const parent = makeStep({
        id: "Reports",
        title: {en: "Reports", nl: "Rapporten"},
        children: [first, second],
        childrenLayout: "CollapsibleRows",
    } as Partial<WorkflowStep>);
    const instance = makeInstance(parent, [
        {...action, id: "first", form: "FirstForm", steps: [first.id]},
        {...action, id: "second", form: "SecondForm", steps: [second.id]},
        {...action, id: "shared", form: "SharedForm", steps: [first.id, second.id]},
    ]);
    instance.currentStep = first.id;

    render(<StepCard step={parent} instance={instance} />);

    expect(screen.getByRole("heading", {name: "Reports", level: 2})).toBeInTheDocument();
    expect(screen.getByRole("heading", {name: "Report 1", level: 3})).toBeInTheDocument();
    expect(screen.getByRole("button", {name: /Report 1/})).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("button", {name: /Report 2/})).toHaveAttribute(
        "aria-expanded",
        "false",
    );
    expect(screen.getByTestId("actions-Report1")).toHaveTextContent("first,shared");
    expect(screen.queryByTestId("step-content-Report2")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", {name: /Report 2/}));
    expect(screen.getByRole("button", {name: /Report 1/})).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("button", {name: /Report 2/})).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByTestId("actions-Report2")).toHaveTextContent("second,shared");
});

it.each([
    ["Neutral", "ui:bg-grey-300"],
    ["Info", "ui:bg-navy-200"],
    ["Attention", "ui:bg-orange-200"],
    ["Success", "ui:bg-forest-200"],
    ["Error", "ui:bg-red-200"],
] as const)("renders a %s header pill", (type, colorClass) => {
    const step = makeStep({headerStatus: {type, label: {en: type, nl: type}}});
    render(<StepCard step={step} instance={makeInstance(step)} />);
    expect(screen.getByText(type)).toHaveClass(colorClass);
});

it("keeps the parent attempt history above child rows", () => {
    const child = makeStep({
        id: "Report1",
        title: {en: "Report 1", nl: "Rapport 1"},
        headerStatus: {type: "Neutral", label: {en: "Awaiting review", nl: "In beoordeling"}},
        dateCompleted: null,
    });
    const childSubmission = {
        id: "submission",
        dateSubmitted: "2026-09-20T12:00:00Z",
        form: {
            name: "ReportForm",
            title: {en: "Report", nl: "Rapport"},
            layout: "Normal",
            pages: [],
            step: child.id,
        },
        answers: [],
        permissions: [],
    } satisfies Submission;
    const parent = makeStep({
        id: "Reports",
        title: {en: "Reports", nl: "Rapporten"},
        children: [child],
        childrenLayout: "CollapsibleRows",
        versions: {
            current: null,
            history: [
                {
                    versionNumber: 1,
                    completionTimestamp: "2026-09-20T12:00:00Z",
                    submissions: [childSubmission],
                },
            ],
        },
    } as Partial<WorkflowStep>);
    const instance = makeInstance(parent, [
        {...action, id: "parent", form: "ParentForm", steps: [parent.id]},
    ]);
    instance.currentStep = child.id;
    instance.submissions = [childSubmission];
    child.submissions = [childSubmission];

    render(<StepCard step={parent} instance={instance} />);

    expect(
        within(screen.getByTestId("step-content-Reports")).getByText("ParentForm"),
    ).toBeVisible();
    expect(screen.getByTestId("version-count-Reports")).toHaveTextContent("1");
    expect(screen.getByRole("button", {name: /Report 1/})).toHaveTextContent("Awaiting review");
    expect(screen.getByRole("button", {name: /Report 1/})).toHaveTextContent("20/09/2026");
});

it("shows future child headers but does not expand rows without content", () => {
    const current = makeStep({id: "Current", title: {en: "Current", nl: "Huidig"}});
    const future = makeStep({
        id: "Future",
        title: {en: "Future", nl: "Toekomstig"},
        isActive: false,
        expectsSubmission: false,
        deadline: null,
    });
    const parent = makeStep({
        id: "Reports",
        children: [current, future],
        childrenLayout: "CollapsibleRows",
    } as Partial<WorkflowStep>);
    const instance = makeInstance(parent);
    instance.currentStep = current.id;

    render(<StepCard step={parent} instance={instance} />);

    expect(screen.getByRole("button", {name: /Future/})).toBeDisabled();
    expect(screen.queryByTestId("step-content-Future")).not.toBeInTheDocument();
});

it("does not show a submission date from history the viewer cannot access", () => {
    const child = makeStep({
        id: "Report1",
        title: {en: "Report 1", nl: "Rapport 1"},
        versions: {
            current: null,
            history: [
                {
                    versionNumber: 1,
                    completionTimestamp: "2026-09-20T12:00:00Z",
                    submissions: [],
                },
            ],
        },
    });
    const parent = makeStep({
        id: "Reports",
        children: [child],
        childrenLayout: "CollapsibleRows",
    } as Partial<WorkflowStep>);
    const instance = makeInstance(parent);
    instance.currentStep = child.id;

    render(<StepCard step={parent} instance={instance} />);

    const header = screen.getByRole("button", {name: /Report 1/});
    expect(header).toHaveTextContent("progress.deadline");
    expect(header).not.toHaveTextContent("status.submitted");
});

it("does not fade a completed child row without content", () => {
    const done = makeStep({
        id: "Report1",
        title: {en: "Report 1", nl: "Rapport 1"},
        isActive: false,
        dateCompleted: "2026-09-20T12:00:00Z",
        expectsSubmission: false,
    });
    const current = makeStep({id: "Report2", title: {en: "Report 2", nl: "Rapport 2"}});
    const parent = makeStep({
        id: "Reports",
        children: [done, current],
        childrenLayout: "CollapsibleRows",
    } as Partial<WorkflowStep>);
    const instance = makeInstance(parent);
    instance.currentStep = current.id;

    render(<StepCard step={parent} instance={instance} />);

    expect(screen.getByRole("button", {name: /Report 1/})).toBeDisabled();
    expect(screen.getByRole("group", {name: "Report 1"})).toHaveClass("opacity-100!");
});

it("labels the parent pill when only a child row's deadline has passed", () => {
    const child = makeStep({
        id: "Report1",
        title: {en: "Report 1", nl: "Rapport 1"},
        deadline: {...deadline, isPassed: true},
        headerStatus: {type: "Error", label: null},
    });
    const parent = makeStep({
        id: "Reports",
        title: {en: "Reports", nl: "Rapporten"},
        deadline: null,
        headerStatus: {type: "Error", label: null},
        children: [child],
        childrenLayout: "CollapsibleRows",
    } as Partial<WorkflowStep>);
    const instance = makeInstance(parent);
    instance.currentStep = child.id;

    render(<StepCard step={parent} instance={instance} />);

    expect(screen.getByRole("button", {name: /^Reports/})).toHaveTextContent(
        "status.deadline_passed",
    );
    expect(screen.getByRole("button", {name: /Report 1/})).toHaveTextContent(
        "status.deadline_passed",
    );
});

it.each([
    {hasSubmission: true, actions: [], message: "instance.unauthorized_submission"},
    {hasSubmission: false, actions: [], message: "instance.empty_step"},
    {hasSubmission: true, actions: [action], message: null},
])(
    "resolves the empty message with hasSubmission=$hasSubmission and actions=$actions.length",
    ({hasSubmission, actions, message}) => {
        const step = makeStep({hasSubmission});
        render(<StepCard step={step} instance={makeInstance(step, actions)} />);

        for (const key of ["instance.unauthorized_submission", "instance.empty_step"]) {
            if (key === message) {
                expect(screen.getByText(key)).toBeInTheDocument();
            } else {
                expect(screen.queryByText(key)).not.toBeInTheDocument();
            }
        }
    },
);
