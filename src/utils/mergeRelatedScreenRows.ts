import type {LocalString} from "~/hooks/useTranslate";
import type {RelatedScreen} from "~/store/api/types/instances";
import type {ScreenColumn, ScreenData, ScreenRow} from "~/store/api/types/screens";

export const UNIFIED_RELATED_COLUMN = {
    type: 1,
    title: 2,
    progress: 3,
} as const;

export const unifiedRelatedColumns: ScreenColumn[] = [
    {
        id: UNIFIED_RELATED_COLUMN.type,
        title: {en: "Type", nl: "Type"},
        filterType: "Pick",
        displayType: "Normal",
        columnType: "Normal",
        link: false,
        dataType: "String",
    },
    {
        id: UNIFIED_RELATED_COLUMN.title,
        title: {en: "Assessment", nl: "Beoordeling"},
        filterType: "None",
        displayType: "Normal",
        columnType: "Normal",
        link: true,
        dataType: "String",
    },
    {
        id: UNIFIED_RELATED_COLUMN.progress,
        title: {en: "Progress", nl: "Voortgang"},
        filterType: "None",
        displayType: "Normal",
        columnType: "CurrentStep",
        dataType: "Object",
        link: false,
    },
];

export type CreatableRelatedScreen = RelatedScreen & {
    titleLabel: string;
};

export function mergeRelatedScreenRows(
    screens: RelatedScreen[],
    dataByKey: Map<string, ScreenData>,
    resolveTitle: (title: LocalString) => string,
): ScreenRow[] {
    const rows: ScreenRow[] = [];

    for (const screen of screens) {
        const key = relatedScreenKey(screen);
        const data = dataByKey.get(key);
        if (!data?.rows.length) continue;

        const linkColumn = data.columns.find((column) => column.link);
        const progressColumn = data.columns.find((column) => column.columnType === "CurrentStep");
        const typeLabel = resolveTitle(screen.title);

        for (const row of data.rows) {
            rows.push({
                id: row.id,
                values: {
                    [UNIFIED_RELATED_COLUMN.type]: typeLabel,
                    [UNIFIED_RELATED_COLUMN.title]: linkColumn ? row.values[linkColumn.id] : row.id,
                    [UNIFIED_RELATED_COLUMN.progress]: progressColumn
                        ? row.values[progressColumn.id]
                        : null,
                },
            });
        }
    }

    return rows.sort((left, right) => {
        const typeCompare = String(left.values[UNIFIED_RELATED_COLUMN.type] ?? "").localeCompare(
            String(right.values[UNIFIED_RELATED_COLUMN.type] ?? ""),
        );
        if (typeCompare !== 0) return typeCompare;
        return String(left.values[UNIFIED_RELATED_COLUMN.title] ?? "").localeCompare(
            String(right.values[UNIFIED_RELATED_COLUMN.title] ?? ""),
        );
    });
}

export function listCreatableRelatedScreens(
    screens: RelatedScreen[],
    dataByKey: Map<string, ScreenData>,
    resolveTitle: (title: LocalString) => string,
): CreatableRelatedScreen[] {
    return screens
        .filter((screen) => {
            const data = dataByKey.get(relatedScreenKey(screen));
            return data?.workflowDefinition.canCreateInstance === true;
        })
        .map((screen) => ({
            ...screen,
            titleLabel: resolveTitle(screen.title),
        }))
        .sort((left, right) => left.titleLabel.localeCompare(right.titleLabel));
}

export function relatedScreenKey(screen: RelatedScreen): string {
    return `${screen.workflowDefinition}:${screen.screenName}`;
}

export function hasRelatedAssessmentsContent(
    screens: RelatedScreen[],
    dataByKey: Map<string, ScreenData>,
): boolean {
    if (mergeRelatedScreenRows(screens, dataByKey, () => "").length > 0) return true;
    return listCreatableRelatedScreens(screens, dataByKey, () => "").length > 0;
}
