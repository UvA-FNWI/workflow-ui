import type {IconType} from "@uva-fnwi/datanose-ui";

import type {DataType, PageElement} from "./submissions";
import type {LocalString} from "~/hooks/useTranslate";
import type {ProgressInformation} from "~/store/api/types/progress";
import type {WorkflowDefinition} from "~/store/api/types/workflowDefinitions.ts";

export type ScreenGroup = {
    name: string;
    title: LocalString;
    columns: ScreenColumn[];
    rows: ScreenRow[];
};

export type ScreenData = {
    name: string;
    workflowDefinition: WorkflowDefinition;
    isBulkEditEnabled: boolean;
    columns: ScreenColumn[];
    rows: ScreenRow[];
    // Present when the screen defines a grouping configuration. Top-level columns and rows are then empty.
    groups?: ScreenGroup[];
    bulkActions?: BulkAction[];
};

export type StepElement = Pick<PageElement, "text" | "callout"> & {
    kind: "Text" | "Callout";
};

export type BulkAction = {
    action: string;
    label: LocalString;
    icon: {type: IconType};
    description?: StepElement[] | null;
};

export type BulkActionParams = {
    workflowDefinition: string;
    screenName: string;
    actionName: string;
    instanceIds: string[];
};

export type BulkActionResult = {
    rows: {instanceId: string; status: "Eligible" | "Unavailable" | "Succeeded" | "Failed"}[];
};

export type ScreenColumnType = "Normal" | "CurrentStep" | "RelatedUsers" | "Identifier";

export type ScreenColumn = {
    id: number;
    title: LocalString;
    property?: string;
    filterType: FilterType;
    displayType: DisplayType;
    defaultSort?: SortDirection;
    columnType: ScreenColumnType;
    link: boolean;
    dataType: DataType;
};

export type ScreenRow = {
    id: string;
    values: Record<number, unknown>;
    stoppedProgress?: ProgressInformation | null;
};

export type ScreenRelatedUser = {
    userName: string;
    displayName: string;
    roles: LocalString[];
    organisation?: string;
};

export type FilterType = "None" | "Pick";

export type DisplayType = "Normal" | "ExportOnly";

export type SortDirection = "Ascending" | "Descending";
