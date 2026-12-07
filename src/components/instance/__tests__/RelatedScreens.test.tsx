import type {ReactElement} from "react";

import {MemoryRouter} from "react-router";

import {cleanup, render, screen, waitFor} from "@testing-library/react";
import {afterEach, describe, expect, it, vi} from "vitest";

import {RelatedScreens} from "../RelatedScreens";

const {getScreenInitiate, createInstance} = vi.hoisted(() => ({
    getScreenInitiate: vi.fn(),
    createInstance: vi.fn(),
}));

vi.mock("~/hooks/useTranslate", () => ({
    useTranslate: (ns: string) => ({
        l: (value?: {en?: string}) => value?.en ?? "",
        t: (key: string) => (ns === "workflow" ? (key.split(".").pop() ?? key) : key),
        i18n: {language: "en"},
    }),
}));

vi.mock("~/hooks/useVersionedNavigate", () => ({
    useVersionedNavigate: () => vi.fn(),
}));

vi.mock("~/store/store", () => ({
    useAppDispatch: () => (action: {unwrap?: () => Promise<unknown>}) => action,
}));

vi.mock("~/store/api/screensApi", () => ({
    screensApi: {
        endpoints: {
            getScreen: {
                initiate: (args: unknown) => getScreenInitiate(args),
            },
        },
        useGetScreenQuery: (args: unknown) => getScreenInitiate(args),
    },
}));

vi.mock("~/store/api/instancesApi", () => ({
    useCreateInstanceMutation: () => [createInstance, {isLoading: false}],
}));

vi.mock("~/components/ScreenTable", () => ({
    ScreenTable: () => <div data-testid="screen-table" />,
}));

const screenPayload = (rows: {id: string; title: string}[], canCreate: boolean) => ({
    unwrap: async () => ({
        columns: [
            {
                id: 1,
                title: {en: "Name"},
                filterType: "None",
                displayType: "Normal",
                columnType: "Normal",
                link: true,
                dataType: "String",
            },
        ],
        rows: rows.map((row) => ({id: row.id, values: {1: row.title}})),
        isBulkEditEnabled: false,
        workflowDefinition: {canCreateInstance: canCreate},
    }),
});

const renderRelated = (ui: ReactElement) => render(<MemoryRouter>{ui}</MemoryRouter>);

afterEach(cleanup);

describe("RelatedScreens", () => {
    it("renders nothing when there are no configured screens", () => {
        getScreenInitiate.mockReturnValue(screenPayload([], false));

        const {container} = renderRelated(
            <RelatedScreens parentId="parent-1" screens={[]} workflowDefinitionName="Other" />,
        );

        expect(container).toBeEmptyDOMElement();
    });

    it("uses one unified section for Application workflows", async () => {
        getScreenInitiate.mockImplementation(({screenName}: {screenName: string}) =>
            screenName === "Dpias"
                ? screenPayload([{id: "child-1", title: "Alpha"}], false)
                : screenPayload([], true),
        );

        renderRelated(
            <RelatedScreens
                parentId="parent-1"
                workflowDefinitionName="Application"
                screens={[
                    {
                        workflowDefinition: "DpiaAssessment",
                        screenName: "Dpias",
                        title: {en: "DPIAs", nl: "DPIA's"},
                    },
                    {
                        workflowDefinition: "DtiaAssessment",
                        screenName: "DTIAs",
                        title: {en: "DTIAs", nl: "DTIA's"},
                    },
                ]}
            />,
        );

        await waitFor(() => {
            expect(screen.getByRole("heading", {name: "title"})).toBeTruthy();
        });

        expect(screen.queryByRole("heading", {name: "DPIAs"})).toBeNull();
        expect(screen.getByTestId("screen-table")).toBeTruthy();
        expect(screen.getByRole("button", {name: "create_new"})).toBeTruthy();
    });

    it("keeps per-type panels for non-Application parents", async () => {
        getScreenInitiate.mockReturnValue({
            data: {
                name: "Children",
                title: null,
                columns: [],
                rows: [{id: "child-1", values: {}}],
                isBulkEditEnabled: false,
                workflowDefinition: {name: "ChildWorkflow", canCreateInstance: false},
            },
        });

        renderRelated(
            <RelatedScreens
                parentId="parent-1"
                workflowDefinitionName="FunctionAssignment"
                screens={[
                    {
                        workflowDefinition: "ChildWorkflow",
                        screenName: "Children",
                        title: {en: "Children", nl: "Children"},
                    },
                ]}
            />,
        );

        expect(await screen.findByRole("heading", {name: "Children"})).toBeTruthy();
    });
});
