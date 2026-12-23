import type {LocalString} from "~/hooks/useTranslate";

export type StatusColor = "Red" | "Green" | "Grey" | "Blue" | "Orange" | "None";
export type WorkflowStatus = "Neutral" | "Info" | "Attention" | "Success" | "Error";

export type ProgressInformation = {
    text: LocalString;
    color: StatusColor | Lowercase<StatusColor> | null;
    event?: string | null;
};
