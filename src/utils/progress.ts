import type {PillVariantProps} from "@uva-fnwi/datanose-ui";

import type {ProgressInformation, StatusColor, WorkflowStatus} from "~/store/api/types/progress";

export const STATUS_COLORS = {
    Red: {dot: "bg-red-600", icon: "border-red-brand bg-red-brand"},
    Green: {dot: "bg-green-600", icon: "border-green-600 bg-green-600"},
    Grey: {dot: "bg-grey-600", icon: "border-grey-600 bg-grey-600"},
    Blue: {dot: "bg-navy-600", icon: "border-navy-600 bg-navy-600"},
    Orange: {dot: "bg-orange-600", icon: "border-orange-600 bg-orange-600"},
} satisfies Record<Exclude<StatusColor, "None">, {dot: string; icon: string}>;

export const STATUS_PILL_VARIANTS = {
    Neutral: "grey",
    Info: "blue",
    Attention: "orange",
    Success: "green",
    Error: "red",
} satisfies Record<WorkflowStatus, PillVariantProps["variant"]>;

export function isProgressInformation(value: unknown): value is ProgressInformation {
    return typeof value === "object" && value !== null && "text" in value && "color" in value;
}
