import {cn} from "@uva-fnwi/datanose-ui";

import {useTranslate} from "~/hooks/useTranslate";
import type {ProgressInformation} from "~/store/api/types/progress";
import {STATUS_COLORS} from "~/utils/progress";

type TableProgressCellProps = {
    progress: ProgressInformation;
    textClassName?: string;
};

export function TableProgressCell({progress, textClassName}: TableProgressCellProps) {
    const {l} = useTranslate("workflow");

    const color = progress.color ?? "Red";
    const indicatorColor = color === "None" ? null : STATUS_COLORS[color].dot;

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
