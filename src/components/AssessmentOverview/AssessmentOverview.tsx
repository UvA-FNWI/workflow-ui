import {Callout, Text} from "@uva-fnwi/datanose-ui";

import {AssessmentGradeSummary} from "~/components/AssessmentOverview/AssessmentGradeSummary.tsx";
import {AssessmentPageSection} from "~/components/AssessmentOverview/AssessmentPageSection.tsx";
import {AssessmentResultCell} from "~/components/AssessmentOverview/AssessmentResultCell.tsx";
import {type MessageUiSettings} from "~/components/instance/instanceMessageSettings.ts";
import {PageControl} from "~/components/instance/PageControl.tsx";
import {useTranslate} from "~/hooks/useTranslate.ts";
import {assessmentsApi} from "~/store/api/assessmentsApi.ts";
import type {SourceResult} from "~/store/api/types/assessments.ts";
import type {WorkflowStep} from "~/store/api/types/instances.ts";
import type {Submission} from "~/store/api/types/submissions.ts";

type Props = {
    instanceId: string;
    submissions: Submission[];
    onEditPage?: (pageName: string) => void;
    step?: WorkflowStep;
    combine: boolean;
    emptyMessage?: string | null;
    showMessages?: boolean;
    messageUi?: MessageUiSettings;
};

export const AssessmentOverview = ({
    instanceId,
    submissions,
    onEditPage,
    step,
    combine,
    emptyMessage,
    showMessages = true,
    messageUi,
}: Props) => {
    const {t, l, i18n} = useTranslate("workflow");

    const {data: assessmentResults, isLoading} =
        assessmentsApi.endpoints.getAssessmentResults.useQuery({
            instanceId,
            submissionId:
                step?.resultsType === "AssessmentFinalOverview"
                    ? undefined
                    : step?.resultsType === "AssessmentPartOverview"
                      ? step.id
                      : submissions[0]?.id,
            combine,
        });

    const emptyState =
        emptyMessage !== null ? (
            <div className="mt-4">
                <Text className="italic">{emptyMessage ?? t("instance.empty_step")}</Text>
            </div>
        ) : null;

    if (isLoading) {
        return null;
    }

    if (!assessmentResults?.parts.length) {
        return emptyState;
    }

    if (step?.resultsType === "AssessmentFinalOverview") {
        return (
            <div className="flex flex-col gap-2 py-4">
                <AssessmentGradeSummary assessmentResults={assessmentResults} />
                {submissions[0]?.form.pages.length == 1 && (
                    <PageControl
                        instanceId={instanceId}
                        submissionId={submissions[0].id}
                        page={submissions[0].form.pages[0]}
                        showTitle={false}
                    />
                )}
            </div>
        );
    }

    const assessmentSubmissions = assessmentResults.parts
        .flatMap((part) => {
            const sources = part.sourceResults ?? [];
            return sources.length > 1 ? [...sources, part.combined] : sources;
        })
        .filter(
            (sourceResult) => sourceResult && sourceResult.pageResults?.length > 0,
        ) as SourceResult[];

    const showAssessorWeights =
        new Set(assessmentSubmissions.map((s) => s.percentage).filter(Boolean)).size > 1;
    const hasWeightedAverage = assessmentSubmissions.some((s) => s.weightedAverage != null);
    const showMessageColumn =
        showMessages &&
        assessmentSubmissions.some((source) =>
            source.answers.some((answer) => answer.messages?.canView),
        );

    const form = assessmentResults.parts[0]?.form ?? submissions[0]?.form;

    const colsList = ["grid-cols-2", "grid-cols-3", "grid-cols-4", "grid-cols-5", "grid-cols-6"]; // +1 for the first column which stretches two columns
    const colsClass = `${colsList[assessmentSubmissions?.length ?? 1]} w-full`;

    if (assessmentSubmissions.length === 0) {
        return emptyState;
    }

    const warnings = assessmentResults.parts.flatMap((p) => p.warnings);

    return (
        <div>
            <div className="overflow-x-auto py-4">
                <div className="mt-4 flex w-full min-w-max flex-col gap-6">
                    {/* Assessment columns header */}
                    {assessmentSubmissions.length > 1 && (
                        <div className={`grid gap-4 ${colsClass}`}>
                            <div className="col-span-2 w-48 sm:w-80"></div>
                            {assessmentSubmissions.map((assessmentPart) => (
                                <AssessmentResultCell
                                    key={assessmentPart.id}
                                    showMessageColumn={showMessageColumn}
                                >
                                    <Text fontWeight="normal" size="lg" intent="error">
                                        {l(assessmentPart.title)?.toUpperCase()}{" "}
                                        {showAssessorWeights &&
                                            assessmentPart.percentage > 0 &&
                                            `(${assessmentPart.percentage}%)`}
                                    </Text>
                                </AssessmentResultCell>
                            ))}
                        </div>
                    )}
                    {/* Assessment page sections */}
                    {form?.pages.map((page) => (
                        <AssessmentPageSection
                            key={page.name}
                            page={page}
                            assessmentSubmissions={assessmentSubmissions}
                            submissions={submissions}
                            onEditPage={onEditPage}
                            resultsType={step?.resultsType ?? "Normal"}
                            instanceId={instanceId}
                            colsClass={colsClass}
                            showMessages={showMessageColumn}
                            messageUi={messageUi}
                        />
                    ))}

                    {/* Final grade */}
                    {hasWeightedAverage && (
                        <div className={`grid gap-4 ${colsClass}`}>
                            <Text
                                fontWeight="semibold"
                                size="xl"
                                className="col-span-2 w-48 sm:w-80"
                            >
                                {t("instance.calculations.final_grade").toUpperCase()}
                            </Text>
                            {assessmentSubmissions.map((sourceResult) => (
                                <AssessmentResultCell
                                    key={sourceResult.id}
                                    showMessageColumn={showMessageColumn}
                                >
                                    <Text fontWeight="semibold" size="xl">
                                        {sourceResult.weightedAverage?.toLocaleString(
                                            i18n.language,
                                        )}
                                    </Text>
                                </AssessmentResultCell>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Keep warnings outside the scrollable grade table so their text can wrap. */}
            {assessmentSubmissions.length > 1 && warnings.length > 0 && (
                <div className="flex flex-col gap-2">
                    {warnings.map((warning, index) => (
                        <Callout key={index} type="warning">
                            {l(warning.label)}
                        </Callout>
                    ))}
                </div>
            )}
        </div>
    );
};
