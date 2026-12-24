import type {LocalString} from "~/hooks/useTranslate";

export type ProgressInformation = {
    text: LocalString;
    color: string | null;
    event?: string | null;
};
