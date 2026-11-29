import type {ReactElement} from "react";

import {cleanup, render, screen} from "@testing-library/react";
import {MemoryRouter} from "react-router";
import {afterEach, describe, expect, it, vi} from "vitest";

import {RelatedScreens} from "../RelatedScreens";

const {getScreen} = vi.hoisted(() => ({
    getScreen: vi.fn(),
}));

vi.mock("~/hooks/useTranslate", () => ({
    useTranslate: () => ({
        l: (value?: {en?: string}) => value?.en ?? "",
        t: (key: string) => key,
    }),
}));

vi.mock("~/hooks/useVersionedNavigate", () => ({
    useVersionedNavigate: () => vi.fn(),
}));

vi.mock("~/store/api/instancesApi", () => ({
    useCreateInstanceMutation: () => [vi.fn(), {isLoading: false}],
}));

vi.mock("~/store/api/screensApi", () => ({
    useGetScreenQuery: (...args: unknown[]) => getScreen(...args),
}));

vi.mock("~/components/ScreenTable", () => ({
    ScreenTable: () => <div data-testid="screen-table" />,
}));

const renderRelated = (ui: ReactElement) =>
    render(<MemoryRouter>{ui}</MemoryRouter>);

afterEach(cleanup);

describe("RelatedScreens", () => {
    it("renders nothing when there are no configured screens", () => {
        getScreen.mockReturnValue({data: undefined});

        const {container} = renderRelated(<RelatedScreens parentId="parent-1" screens={[]} />);

        expect(container).toBeEmptyDOMElement();
    });

    it("hides panels with no child rows and omits create when not allowed", () => {
        getScreen.mockImplementation(({screenName}: {screenName: string}) =>
            screenName === "Children"
                ? {
                      data: {
                          columns: [],
                          rows: [{id: "child-1", values: {}}],
                          isBulkEditEnabled: false,
                          workflowDefinition: {canCreateInstance: false},
                      },
                  }
                : {
                      data: {
                          columns: [],
                          rows: [],
                          isBulkEditEnabled: false,
                          workflowDefinition: {canCreateInstance: false},
                      },
                  },
        );

        renderRelated(
            <RelatedScreens
                parentId="parent-1"
                screens={[
                    {
                        workflowDefinition: "ChildWorkflow",
                        screenName: "Children",
                        title: {en: "Children", nl: "Children"},
                    },
                    {
                        workflowDefinition: "OtherWorkflow",
                        screenName: "Other",
                        title: {en: "Other", nl: "Other"},
                    },
                ]}
            />,
        );

        expect(screen.getByRole("heading", {name: "Children"})).toBeTruthy();
        expect(screen.queryByRole("heading", {name: "Other"})).toBeNull();
        expect(screen.queryByRole("button", {name: "create_new"})).toBeNull();
        expect(screen.getByTestId("screen-table")).toBeTruthy();
    });

    it("shows create when there are no rows but creation is allowed", () => {
        getScreen.mockReturnValue({
            data: {
                columns: [],
                rows: [],
                isBulkEditEnabled: false,
                workflowDefinition: {canCreateInstance: true},
            },
        });

        renderRelated(
            <RelatedScreens
                parentId="parent-1"
                screens={[
                    {
                        workflowDefinition: "ChildWorkflow",
                        screenName: "Children",
                        title: {en: "Children", nl: "Children"},
                    },
                ]}
            />,
        );

        expect(screen.getByRole("heading", {name: "Children"})).toBeTruthy();
        expect(screen.getByRole("button", {name: "create_new"})).toBeTruthy();
        expect(screen.queryByTestId("screen-table")).toBeNull();
    });
});
