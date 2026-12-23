import {cn} from "@uva-fnwi/datanose-ui";

import {useTranslate} from "~/hooks/useTranslate";
import type {ProgressInformation} from "~/store/api/types/progress";

type TableProgressCellProps = {
    progress: ProgressInformation;
    textClassName?: string;
};

const dotColors: Record<string, string> = {
    grey: "bg-grey-600",
    blue: "bg-navy-600",
    orange: "bg-orange-600",
    green: "bg-green-600",
    red: "bg-red-600",
};

export function TableProgressCell({progress, textClassName}: TableProgressCellProps) {
    const {l} = useTranslate("workflow");

    const color = progress.color?.toLowerCase() ?? "red";
    const indicatorColor = color === "none" ? null : (dotColors[color] ?? dotColors.red);

    return (
        <div className="flex items-baseline gap-2">
            <span
                aria-hidden="true"
                className={cn("h-2 w-2 shrink-0", indicatorColor && "rounded-full", indicatorColor)}
            />
            <span className={textClassName}>{l(progress.text)}</span>
        </div>
    );
}
