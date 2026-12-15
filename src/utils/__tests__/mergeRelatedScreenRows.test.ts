import {describe, expect, it} from "vitest";

import type {RelatedScreen} from "~/store/api/types/instances";
import type {ScreenData} from "~/store/api/types/screens";
import {
    listCreatableRelatedScreens,
    mergeRelatedScreenRows,
    relatedScreenKey,
    UNIFIED_RELATED_COLUMN,
} from "~/utils/mergeRelatedScreenRows";

const dpiaScreen: RelatedScreen = {
    workflowDefinition: "DpiaAssessment",
    screenName: "Dpias",
    title: {en: "DPIA", nl: "DPIA"},
};

const dtiaScreen: RelatedScreen = {
    workflowDefinition: "DtiaAssessment",
    screenName: "DTIAs",
    title: {en: "DTIA", nl: "DTIA"},
};

describe("mergeRelatedScreenRows", () => {
    it("merges rows from multiple related screens with a type column", () => {
        const dataByKey = new Map<string, ScreenData>([
            [
                relatedScreenKey(dpiaScreen),
                {
                    name: "Dpias",
                    title: null,
                    workflowDefinition: {
                        name: "DpiaAssessment",
                        canCreateInstance: true,
                    } as ScreenData["workflowDefinition"],
                    isBulkEditEnabled: false,
                    columns: [
                        {
                            id: 10,
                            title: {en: "Name", nl: "Name"},
                            filterType: "None",
                            displayType: "Normal",
                            columnType: "Normal",
                            link: true,
                            dataType: "String",
                        },
                        {
                            id: 11,
                            title: {en: "Progress", nl: "Voortgang"},
                            filterType: "None",
                            displayType: "Normal",
                            columnType: "CurrentStep",
                            dataType: "Object",
                            link: false,
                        },
                    ],
                    rows: [
                        {
                            id: "dpia-1",
                            values: {10: "Alpha DPIA", 11: {label: {en: "Draft"}}},
                        },
                    ],
                },
            ],
            [
                relatedScreenKey(dtiaScreen),
                {
                    name: "DTIAs",
                    title: null,
                    workflowDefinition: {
                        name: "DtiaAssessment",
                        canCreateInstance: false,
                    } as ScreenData["workflowDefinition"],
                    isBulkEditEnabled: false,
                    columns: [
                        {
                            id: 20,
                            title: {en: "Name", nl: "Name"},
                            filterType: "None",
                            displayType: "Normal",
                            columnType: "Normal",
                            link: true,
                            dataType: "String",
                        },
                    ],
                    rows: [
                        {
                            id: "dtia-1",
                            values: {20: "Beta DTIA"},
                        },
                    ],
                },
            ],
        ]);

        const rows = mergeRelatedScreenRows(
            [dpiaScreen, dtiaScreen],
            dataByKey,
            (title) => title.en ?? "",
        );

        expect(rows).toHaveLength(2);
        expect(rows[0]!.values[UNIFIED_RELATED_COLUMN.type]).toBe("DPIA");
        expect(rows[0]!.values[UNIFIED_RELATED_COLUMN.title]).toBe("Alpha DPIA");
        expect(rows[1]!.values[UNIFIED_RELATED_COLUMN.type]).toBe("DTIA");
        expect(rows[1]!.values[UNIFIED_RELATED_COLUMN.title]).toBe("Beta DTIA");
    });

    it("lists creatable screens for the new-assessment menu", () => {
        const dataByKey = new Map<string, ScreenData>([
            [
                relatedScreenKey(dpiaScreen),
                {
                    name: "Dpias",
                    title: null,
                    workflowDefinition: {
                        name: "DpiaAssessment",
                        canCreateInstance: true,
                    } as ScreenData["workflowDefinition"],
                    isBulkEditEnabled: false,
                    columns: [],
                    rows: [],
                },
            ],
            [
                relatedScreenKey(dtiaScreen),
                {
                    name: "DTIAs",
                    title: null,
                    workflowDefinition: {
                        name: "DtiaAssessment",
                        canCreateInstance: false,
                    } as ScreenData["workflowDefinition"],
                    isBulkEditEnabled: false,
                    columns: [],
                    rows: [],
                },
            ],
        ]);

        const creatable = listCreatableRelatedScreens(
            [dpiaScreen, dtiaScreen],
            dataByKey,
            (title) => title.en ?? "",
        );

        expect(creatable).toHaveLength(1);
        expect(creatable[0]!.workflowDefinition).toBe("DpiaAssessment");
    });
});
