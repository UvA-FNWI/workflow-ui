import {Provider} from "react-redux";
import {MemoryRouter, Route, Routes} from "react-router";

import {cleanup, fireEvent, render, screen, waitFor, within} from "@testing-library/react";
import {afterEach, expect, it, vi} from "vitest";

import {AdminCard} from "../AdminCard.tsx";
import {instancesApi} from "~/store/api/instancesApi";
import type {ActiveStep, AllowedAction, Role, WorkflowStep} from "~/store/api/types/instances.ts";
import {store} from "~/store/store";

vi.mock("~/helpers/Environment", () => ({VITE_WEBAPI_URL: "http://api.test"}));

vi.mock("~/hooks/useTranslate", () => ({
    useTranslate: () => ({
        l: (value?: {en: string}) => value?.en,
        t: (key: string, options?: {role: string}) =>
            options?.role ? `${key} ${options.role}` : key,
    }),
}));

afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    localStorage.removeItem("workflow:admin:group-by");
    store.dispatch(instancesApi.util.resetApiState());
});

async function renderCard(
    roles: Role[],
    actions: ActiveStep[],
    steps: WorkflowStep[] = [],
    canImpersonate = true,
) {
    await store.dispatch(
        instancesApi.util.upsertQueryData("getImpersonationRoles", "project", roles),
    );
    await store.dispatch(
        instancesApi.util.upsertQueryData("getImpersonationActions", "project", actions),
    );

    render(
        <Provider store={store}>
            <MemoryRouter initialEntries={["/instance/project"]}>
                <Routes>
                    <Route
                        path="/instance/:id"
                        element={
                            <AdminCard
                                workflowName="Example_Thesis"
                                steps={steps}
                                canUseAdminTools={!canImpersonate}
                                canImpersonate={canImpersonate}
                            />
                        }
                    />
                </Routes>
            </MemoryRouter>
        </Provider>,
    );
}

it("impersonates the clicked role directly in either grouping, only when allowed", async () => {
    const role = {name: "Supervisor", title: {en: "Advisor", nl: "Begeleider"}};
    const steps: ActiveStep[] = [
        {
            name: "Review",
            title: {en: "Review", nl: "Beoordeling"},
            isCurrent: true,
            roles: [{...role, actions: [{type: "Submit", label: null, target: "Report"}]}],
        },
    ];
    await renderCard([role], steps, [], false);
    const shortcut = {name: "admin.impersonate_as_role Advisor"};
    expect(screen.queryByRole("button", shortcut)).not.toBeInTheDocument();

    cleanup();
    await renderCard([role], steps);
    const icon = screen.getByRole("button", shortcut);
    const requests: Request[] = [];
    vi.stubGlobal("fetch", async (request: Request) => {
        requests.push(request);
        return new Response(null, {status: 403});
    });
    fireEvent.click(icon);
    await waitFor(() => expect(requests).toHaveLength(1));
    expect(requests[0].method).toBe("POST");
    expect(requests[0].url).toBe("http://api.test/WorkflowInstances/project/Impersonation");
    expect(await requests[0].json()).toEqual({role: "Supervisor"});

    await waitFor(() => expect(icon).toBeEnabled());
    fireEvent.click(screen.getByRole("button", {name: "admin.group_by_role"}));
    fireEvent.click(screen.getByRole("button", shortcut));
    await waitFor(() => expect(requests).toHaveLength(2));
    expect(await requests[1].json()).toEqual({role: "Supervisor"});
});

it("defaults to grouping by root step and remembers a switch to grouping by role", async () => {
    const student = {name: "Student", title: {en: "Student", nl: "Student"}};
    const examiner = {name: "Examiner", title: {en: "Examiner", nl: "Examinator"}};
    const root = {
        id: "Assessment",
        title: {en: "Final assessment", nl: "Eindbeoordeling"},
        children: [
            {id: "Reports", children: [{id: "First"}, {id: "Second"}]},
            {id: "Presentation"},
        ],
    } as WorkflowStep;
    const actions = ["First", "Second", "Presentation"].map((name): ActiveStep => ({
        name,
        title: {en: name, nl: name},
        isCurrent: name === "First",
        roles: [
            {
                ...(name === "Presentation" ? examiner : student),
                actions: [{type: "Submit", target: name, label: {en: "Submit", nl: "Inleveren"}}],
            },
        ],
    }));
    await renderCard([student, examiner], actions, [root]);

    const toggle = screen.getByRole("button", {name: /^admin\.group_by_/});
    expect(toggle).toHaveAccessibleName("admin.group_by_role");
    await waitFor(() =>
        expect(toggle.querySelector("use")).toHaveAttribute("href", "#bullet-list-line"),
    );
    const rootGroup = screen.getByRole("listitem", {current: "step"});
    expect(within(rootGroup).getByText("Final assessment")).toBeVisible();
    expect(within(rootGroup).getByText("Student")).toBeVisible();
    expect(within(rootGroup).getByText("Examiner")).toBeVisible();
    expect(within(rootGroup).getByText("Submit (First)")).toBeVisible();
    expect(within(rootGroup).getByText("Submit (Second)")).toBeVisible();

    fireEvent.click(toggle);
    expect(toggle).toHaveAccessibleName("admin.group_by_step");
    expect(toggle.querySelector("use")).toHaveAttribute("href", "#user-line");
    expect(screen.getAllByText("Final assessment")).toHaveLength(3);
    const [reports, presentation] = screen.getAllByRole("listitem", {current: "step"});
    expect(within(reports).getByText("Submit (First)")).toBeVisible();
    expect(within(reports).getByText("Submit (Second)")).toBeVisible();
    expect(within(presentation).getByText("Submit")).toBeVisible();
    expect(screen.queryByText("Presentation")).not.toBeInTheDocument();

    cleanup();
    await renderCard([student, examiner], actions, [root]);
    expect(screen.getAllByRole("listitem", {current: "step"})).toHaveLength(2);
});

it("lists the current step first and shows API only in the role dropdown", async () => {
    const apiRole = {name: "Api", title: {en: "API", nl: "API"}};
    const reviewer = {name: "Reviewer", title: {en: "Reviewer", nl: "Beoordelaar"}};
    const approve: AllowedAction = {
        type: "Submit",
        label: {en: "Approve", nl: "Goedkeuren"},
        target: "ApproveProposal",
    };
    const edit: AllowedAction = {type: "Edit", label: null, target: "Proposal"};
    const undo: AllowedAction = {type: "Undo", label: null, target: "UploadFinalThesis"};
    const steps: ActiveStep[] = [
        {
            name: "Sync",
            title: {en: "Sync records", nl: "Gegevens synchroniseren"},
            isCurrent: false,
            roles: [{...apiRole, actions: [edit]}],
        },
        {
            name: "Review",
            title: {en: "Review the proposal", nl: "Voorstel beoordelen"},
            isCurrent: false,
            roles: [
                {...apiRole, actions: [edit]},
                {...reviewer, actions: [approve, approve, edit, {...edit, target: "ReviewNotes"}]},
            ],
        },
        {
            name: "FinalThesis",
            title: {en: "Final thesis", nl: "Definitieve scriptie"},
            isCurrent: false,
            roles: [{...reviewer, actions: [approve, edit, undo, undo]}],
        },
        {
            name: "Writing",
            title: {en: "Writing the proposal", nl: "Voorstel schrijven"},
            isCurrent: true,
            roles: [
                {...apiRole, actions: [edit]},
                {...reviewer, actions: [edit]},
            ],
        },
    ];
    await renderCard([apiRole, reviewer], steps);
    fireEvent.click(screen.getByRole("button", {name: "admin.group_by_role"}));

    expect(screen.getByRole("heading", {name: "Example_Thesis"})).toBeVisible();
    const currentTitles = screen.getAllByText("Writing the proposal");
    expect(currentTitles).toHaveLength(2);
    for (const title of currentTitles) {
        expect(title.previousElementSibling).toHaveClass("border", "border-black");
        expect(title).toHaveClass("ui:font-semibold");
    }
    expect(screen.queryByText("Writing")).not.toBeInTheDocument();
    const options = screen.getAllByRole("option", {hidden: true});
    expect(options.at(-1)).toHaveTextContent("API");
    const role = screen.getByText("Reviewer", {selector: "span"}).closest("li")!;
    expect(screen.queryByText("API", {selector: "span"})).not.toBeInTheDocument();
    expect(screen.queryByText("Sync records")).not.toBeInTheDocument();
    const current = within(role).getByRole("listitem", {current: "step"});
    expect(current.previousElementSibling).toBeNull();
    expect(within(current).getByRole("listitem")).toHaveTextContent("Edit");
    expect(within(current).getByText("Writing the proposal")).toHaveAttribute("title", "Writing");
    await waitFor(() => {
        expect(role.querySelector("use")).toHaveAttribute("href", "#user-line");
    });
    const reviewTitle = within(role).getByText("Review the proposal");
    expect(reviewTitle).toHaveClass("ui:font-normal");
    expect(reviewTitle).toHaveAttribute("title", "Review");
    const review = reviewTitle.closest("li")!;
    const finalThesis = within(role).getByText("Final thesis").closest("li")!;
    expect(within(review).getAllByRole("listitem")).toHaveLength(3);
    expect(within(review).getByText("Approve")).toBeVisible();
    expect(within(review).getByText("Edit Proposal")).toBeVisible();
    expect(within(review).getByText("Edit ReviewNotes")).toBeVisible();
    expect(within(finalThesis).getAllByRole("listitem")).toHaveLength(3);
    expect(within(finalThesis).getByText("Edit")).toBeVisible();
    const undoLabel = within(finalThesis).getByText("Undo");
    expect(undoLabel).toHaveAttribute("title", "UploadFinalThesis");
    const undoItem = undoLabel.closest("li")!;
    expect(undoItem.querySelector("svg")).toHaveAttribute("aria-hidden", "true");

    expect(screen.queryByText("Review")).not.toBeInTheDocument();
    expect(screen.queryByText("UploadFinalThesis")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", {name: "admin.group_by_step"}));
    const writing = screen.getByRole("listitem", {current: "step"});
    expect(writing.previousElementSibling).toBeNull();
    expect(within(writing).getByText("Reviewer")).toBeVisible();
    expect(screen.queryByText("API", {selector: "span"})).not.toBeInTheDocument();
    expect(screen.queryByText("Sync records")).not.toBeInTheDocument();
});
