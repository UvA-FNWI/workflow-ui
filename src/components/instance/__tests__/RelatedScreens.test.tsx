import {cleanup, render, screen} from "@testing-library/react";
import {afterEach, describe, expect, it, vi} from "vitest";

import {RelatedScreens} from "../RelatedScreens";

const {getScreen} = vi.hoisted(() => ({
    getScreen: vi.fn(),
}));

vi.mock("~/hooks/useTranslate", () => ({
    useTranslate: () => ({
        l: (value?: {en?: string}) => value?.en ?? "",
    }),
}));

vi.mock("~/store/api/screensApi", () => ({
    useGetScreenQuery: (...args: unknown[]) => getScreen(...args),
}));

vi.mock("~/components/ScreenTable", () => ({
    ScreenTable: () => <div data-testid="screen-table" />,
}));

vi.mock("~/components/ScreenTable/ScreenTableToolbar.tsx", () => ({
    ScreenTableToolbar: ({canCreate}: {canCreate: boolean}) => (
        <div data-testid="screen-toolbar">{canCreate ? "create" : "list-only"}</div>
    ),
}));

afterEach(cleanup);

describe("RelatedScreens", () => {
    it("renders nothing when there are no configured screens", () => {
        getScreen.mockReturnValue({data: undefined});

        const {container} = render(<RelatedScreens parentId="parent-1" screens={[]} />);

        expect(container).toBeEmptyDOMElement();
    });

    it("hides panels with no child rows and keeps list-only toolbars", () => {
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

        render(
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
        expect(screen.getAllByTestId("screen-toolbar")).toHaveLength(1);
        expect(screen.getByText("list-only")).toBeTruthy();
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

        render(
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
        expect(screen.getByText("create")).toBeTruthy();
        expect(screen.queryByTestId("screen-table")).toBeNull();
    });
});
