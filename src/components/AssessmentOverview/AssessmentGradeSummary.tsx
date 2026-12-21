import {Separator, Text, Tooltip} from "@uva-fnwi/datanose-ui";

import {useTranslate} from "~/hooks/useTranslate.ts";
import type {Assessment} from "~/store/api/types/assessments.ts";

type Props = {
    assessmentResults: Assessment;
};

export const AssessmentGradeSummary = ({assessmentResults}: Props) => {
    const {t, l, i18n} = useTranslate("workflow");
    const {parts, finalGrade} = assessmentResults;

    if (!finalGrade) return null;

    const grade = l(finalGrade.text) ?? finalGrade.rounded?.toLocaleString(i18n.language) ?? "-";

    return (
        <div className="mt-4 flex flex-col gap-4">
            {parts.map((part) => (
                <div key={part.id} className="grid grid-cols-2 gap-4">
                    <Text
                        fontWeight="semibold"
                        className="min-w-0 wrap-break-word"
                        color="text-grey-900"
                    >
                        {l(part.title)}
                        {part.percentage != null &&
                            ` (${part.percentage.toLocaleString(i18n.language)}%)`}
                        :
                    </Text>
                    <Text as="span" display="inline">
                        {part.combined?.weightedAverage?.toLocaleString(i18n.language)}
                    </Text>
                </div>
            ))}

            <Separator weight="bold" />

            <div className="grid grid-cols-2 gap-4">
                <Text size="lg" fontWeight="semibold" className="py-1">
                    {t("instance.calculations.final_grade")}:
                </Text>
                <Text size="lg" fontWeight="semibold" className="py-1">
                    {finalGrade.calculated ? (
                        <Tooltip
                            content={
                                t("instance.calculations.calculated_grade") +
                                finalGrade.calculated.toLocaleString(i18n.language, {
                                    minimumFractionDigits: 5,
                                    maximumFractionDigits: 5,
                                })
                            }
                        >
                            <span>{grade}</span>
                        </Tooltip>
                    ) : (
                        grade
                    )}
                </Text>
            </div>
        </div>
    );
};
