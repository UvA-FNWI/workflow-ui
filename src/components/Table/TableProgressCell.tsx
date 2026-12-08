import {cn} from "@uva-fnwi/datanose-ui";

import {useTranslate} from "~/hooks/useTranslate";
import type {ProgressInformation} from "~/store/api/types/progress";

type TableProgressCellProps = {
    progress: ProgressInformation;
    textClassName?: string;
};

export function TableProgressCell({progress, textClassName}: TableProgressCellProps) {
    const {l} = useTranslate("workflow");

    const color = progress.color?.toLowerCase();
    const indicatorColor = color === "green" ? "bg-green-600" : "bg-red-600";

    return (
        <div className="flex items-baseline gap-2">
            <span
                aria-hidden="true"
                className={cn(
                    "h-2 w-2 shrink-0",
                    color !== "none" && `rounded-full ${indicatorColor}`,
                )}
            />
            <span className={textClassName}>{l(progress.text)}</span>
        </div>
    );
}
