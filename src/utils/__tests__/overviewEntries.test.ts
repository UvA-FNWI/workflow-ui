import {describe, expect, it} from "vitest";

import {
    buildOverviewEntries,
    groupOverviewEntries,
    primaryRegisterScreen,
} from "../overviewEntries";
import type {WorkflowDefinition, WorkflowScreen} from "~/store/api/types/workflowDefinitions";

const l = (value?: {en?: string} | null) => value?.en ?? "";

const makeScreen = (name: string, overrides: Partial<WorkflowScreen> = {}): WorkflowScreen => ({
    name,
    title: {en: name, nl: name},
    description: null,
    index: 0,
    ...overrides,
});

const definition = (
    name: string,
    screens: WorkflowDefinition["screens"],
    overrides: Partial<WorkflowDefinition> = {},
): WorkflowDefinition => ({
    name,
    title: {en: `${name} title`, nl: `${name} title`},
    titlePlural: {en: `${name} plural`, nl: `${name} plural`},
    description: {en: `${name} description`, nl: `${name} description`},
    icon: {type: "shield-check-line", color: "Green"},
    index: 1,
    isAlwaysVisible: true,
    inheritsFrom: null,
    isEmbedded: false,
    isPropertyOnly: false,
    canCreateInstance: true,
    properties: [],
    screens,
    ...overrides,
});

describe("buildOverviewEntries", () => {
    it("sorts by workflow and screen index, then title", () => {
        const entries = buildOverviewEntries(
            [
                definition("Beta", [
                    makeScreen("Second", {title: {en: "Beta B", nl: "Beta B"}, index: 2}),
                    makeScreen("First", {title: {en: "Beta A", nl: "Beta A"}, index: 1}),
                ]),
                definition(
                    "Alpha",
                    [makeScreen("Main", {title: {en: "Alpha main", nl: "Alpha main"}})],
                    {
                        index: 0,
                    },
                ),
            ],
            l,
        );

        expect(entries.map((entry) => entry.key)).toEqual([
            "Alpha/Main",
            "Beta/First",
            "Beta/Second",
        ]);
        expect(entries[0]).toMatchObject({
            workflowDefinition: "Alpha",
            screenName: "Main",
            iconName: "shield-check-line",
        });
    });

    it("uses workflow title and description like the coordinator home list", () => {
        const entries = buildOverviewEntries(
            [
                definition("Catalog", [
                    makeScreen("Items", {
                        title: {en: "Items", nl: "Items"},
                        description: {en: "All items", nl: "All items"},
                    }),
                ]),
            ],
            l,
        );

        expect(entries[0]).toMatchObject({
            title: "Catalog title",
            subtitle: "Catalog description",
        });
    });

    it("falls back to titlePlural when there is no workflow description", () => {
        const entries = buildOverviewEntries(
            [
                definition("RMSS", [makeScreen("Projects", {title: null, description: null})], {
                    title: {
                        en: "Research Master Social Sciences",
                        nl: "Research Master Social Sciences",
                    },
                    titlePlural: {en: "Projecten (RMSS)", nl: "Projecten (RMSS)"},
                    description: null,
                }),
            ],
            l,
        );

        expect(entries[0]).toMatchObject({
            title: "Research Master Social Sciences",
            subtitle: "Projecten (RMSS)",
        });
    });
});

describe("groupOverviewEntries", () => {
    it("orders sections by settings registry and assigns group ids from screens", () => {
        const entries = buildOverviewEntries(
            [
                definition("Catalog", [makeScreen("Items", {group: "security"})]),
                definition("Archive", [makeScreen("List", {group: "general"})]),
            ],
            l,
        );

        const groups = groupOverviewEntries(
            entries,
            {
                general: {title: {en: "General", nl: "Algemeen"}, order: 0},
                security: {title: {en: "Security", nl: "Beveiliging"}, order: 1},
            },
            (groupId, configured) => l(configured) || groupId,
        );

        expect(groups.map((group) => group.id)).toEqual(["general", "security"]);
        expect(groups[1]?.entries[0]?.screenName).toBe("Items");
    });

    it("buckets IBP registers when screen YAML omits group", () => {
        const entries = buildOverviewEntries(
            [
                definition(
                    "Application",
                    [
                        {name: "Applications", title: {en: "Subjects", nl: "Subjects"}, index: 1},
                        {name: "RoPA", title: {en: "RoPA", nl: "RoPA"}, index: 2},
                        {
                            name: "Classification",
                            title: {en: "Classification", nl: "Classification"},
                            index: 3,
                        },
                        {name: "Measures", title: {en: "Measures", nl: "Measures"}, index: 4},
                        {name: "Vendors", title: {en: "Vendors", nl: "Vendors"}, index: 5},
                    ],
                    {index: 1},
                ),
                definition(
                    "DpiaAssessment",
                    [{name: "Dpias", title: {en: "DPIAs", nl: "DPIAs"}, index: 0}],
                    {index: 2},
                ),
                definition(
                    "DtiaAssessment",
                    [{name: "DTIAs", title: {en: "DTIAs", nl: "DTIAs"}, index: 0}],
                    {index: 5},
                ),
                definition(
                    "TprmAssessment",
                    [{name: "Tprms", title: {en: "TPRM", nl: "TPRM"}, index: 0}],
                    {index: 6},
                ),
            ],
            l,
        );

        const groups = groupOverviewEntries(
            entries,
            {
                general: {title: {en: "General", nl: "Algemeen"}, order: 0},
                security: {title: {en: "Security", nl: "Beveiliging"}, order: 1},
                privacy: {title: {en: "Privacy", nl: "Privacy"}, order: 2},
            },
            (groupId, configured) => l(configured) || groupId,
        );

        expect(groups.map((group) => group.id)).toEqual(["general", "security", "privacy"]);
        expect(groups[0]?.entries.map((entry) => entry.key)).toEqual(["Application/Applications"]);
        expect(groups[1]?.entries.map((entry) => entry.key)).toEqual([
            "Application/Classification",
            "Application/Measures",
            "Application/Vendors",
            "TprmAssessment/Tprms",
        ]);
        expect(groups[2]?.entries.map((entry) => entry.key)).toEqual([
            "Application/RoPA",
            "DpiaAssessment/Dpias",
            "DtiaAssessment/DTIAs",
        ]);
    });

    it("falls back to group id when the registry has no title", () => {
        const entries = buildOverviewEntries(
            [definition("Catalog", [makeScreen("Items", {group: "custom"})])],
            l,
        );

        const groups = groupOverviewEntries(entries, {}, (groupId) => groupId);

        expect(groups).toEqual([
            expect.objectContaining({
                id: "custom",
                title: "custom",
                entries: [expect.objectContaining({screenName: "Items"})],
            }),
        ]);
    });
});

describe("primaryRegisterScreen", () => {
    it("picks the lowest-index screen", () => {
        const screen = primaryRegisterScreen(
            definition("Catalog", [
                makeScreen("Archive", {title: {en: "Archive", nl: "Archive"}, index: 2}),
                makeScreen("Items", {title: {en: "Items", nl: "Items"}, index: 1}),
            ]),
        );

        expect(screen?.name).toBe("Items");
    });
});
