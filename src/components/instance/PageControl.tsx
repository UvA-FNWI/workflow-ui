import {useCallback, useMemo} from "react";

import type {UseFormReturn} from "react-hook-form";

import {skipToken} from "@reduxjs/toolkit/query";
import {Heading, LoadingSpinner, Separator, Text} from "@uva-fnwi/datanose-ui";

import {FileUploadTable} from "./FileUploadTable";
import {PageElement} from "~/components/instance/PageElement.tsx";
import {useFileQuestions} from "~/hooks/useFileQuestions";
import {usePageForm} from "~/hooks/usePageForm";
import {useTranslate} from "~/hooks/useTranslate";
import {answersApi} from "~/store/api/answersApi";
import {assessmentsApi} from "~/store/api/assessmentsApi.ts";
import {submissionsEndpoints} from "~/store/api/submissionsApi";
import type {AnswerInput} from "~/store/api/types/params";
import type {FormLayout, Page, PageElement as PageElementType} from "~/store/api/types/submissions";
import {isPageComplete, isWeightedQuestion} from "~/utils/submissionUtils.ts";

type PageControlProps = {
    page: Page;
    showTitle?: boolean;
} & (
    | {instanceId: string; submissionId: string; preview?: never}
    | {
          preview: {layout: FormLayout; inputs: UseFormReturn};
          instanceId?: never;
          submissionId?: never;
      }
);

export const PageControl = ({
    instanceId,
    submissionId,
    page,
    showTitle = true,
    preview,
}: PageControlProps) => {
    const {l, t, i18n} = useTranslate("workflow");
    const {data: submission} = submissionsEndpoints.getSubmission.useQuery(
        preview ? skipToken : {instanceId, submissionId},
    );

    const answers = useMemo(() => submission?.answers ?? [], [submission]);
    const questions = page.elements
        .filter((element) => element.kind === "Question")
        .map((element) => element.question!);
    const visibleQuestions = questions.filter((q) => {
        const a = answers.find((x) => x.questionName === q.name);
        return !a || a.isVisible;
    });
    const submissionInputs = usePageForm(answers, submission?.form.pages);
    const form = preview?.inputs ?? submissionInputs;

    const [saveAnswer] = answersApi.endpoints.saveAnswer.useMutation();
    const [saveFile] = answersApi.endpoints.saveFile.useMutation();
    const [deleteFile] = answersApi.endpoints.deleteFile.useMutation();

    const save = useCallback(
        (answer: AnswerInput) => {
            if (!instanceId || !submissionId)
                throw new Error("A submission is required to save answers.");
            return saveAnswer({instanceId, submissionId, answer}).unwrap();
        },
        [instanceId, submissionId, saveAnswer],
    );

    const removeFileAnswer = useCallback(
        async (questionName: string, artifactId?: string) => {
            if (!instanceId || !submissionId) return;
            try {
                if (artifactId) {
                    await deleteFile({instanceId, submissionId, questionName, artifactId}).unwrap();
                } else {
                    await saveAnswer({
                        instanceId,
                        submissionId,
                        answer: {questionName, value: null},
                    }).unwrap();
                }
            } catch (error) {
                console.error("Failed to remove file answer:", error);
                throw error;
            }
        },
        [instanceId, submissionId, saveAnswer, deleteFile],
    );

    const saveFileAnswer = useCallback(
        async (questionName: string, file: File) => {
            if (!instanceId || !submissionId) return {success: true, error: null};
            try {
                await saveFile({instanceId, submissionId, questionName, file}).unwrap();
                return {success: true, error: null};
            } catch (error) {
                console.error("Failed to upload file:", error);
                return {success: false, error: error as Error};
            }
        },
        [instanceId, submissionId, saveFile],
    );

    const {fileQuestions, fileValuesMap} = useFileQuestions({
        questions: visibleQuestions,
        control: form.control,
    });

    const handleFileSelect = useCallback(
        async (questionName: string, file: File | null) => {
            // Always update form value (file or null)
            form.setValue(questionName, file);
            if (file) {
                const result = await saveFileAnswer(questionName, file);
                // Clear local file on error
                if (!result.success) form.setValue(questionName, null);
                return result;
            }
            return {success: true, error: null};
        },
        [form, saveFileAnswer],
    );

    const areWeightedQuestionsComplete = useMemo(
        () => !!submission && isPageComplete(page, submission, true),
        [submission, page],
    );

    const {data, isFetching: isFetchingAverages} = assessmentsApi.endpoints.getPageResults.useQuery(
        preview ? skipToken : {instanceId, submissionId, pageName: page.name},
        {skip: !page.hasResults || !areWeightedQuestionsComplete},
    );

    const pageResult = data?.pageResults?.[0];
    const weightedQuestions = visibleQuestions
        .filter(isWeightedQuestion)
        .filter((question) => question.percentage != null);

    const gradeDisplayText =
        page.percentage === 100
            ? t("instance.calculations.final_grade")
            : t("instance.calculations.average_grade", {
                  page: l(page.title),
              }).toUpperCase();

    const averageGradeContent =
        areWeightedQuestionsComplete && pageResult?.weightedAverage != null
            ? pageResult.weightedAverage.toLocaleString(i18n.language)
            : t("instance.calculations.grading_incomplete");

    const getElementKey = (element: PageElementType, index: number) => {
        switch (element.kind) {
            case "Text":
                return `text-${index}`;
            case "Callout":
                return `callout-${index}`;
            case "Question":
                return `question-${element.question?.name}`;
        }
    };

    return (
        <>
            <div className="mb-4 flex flex-col gap-4">
                {showTitle && (
                    <Heading size="sm" className="pb-2">
                        {l(page.title)}
                        {weightedQuestions.length > 0 &&
                            page.percentage != null &&
                            ` (${page.percentage.toLocaleString(i18n.language)}%)`}
                    </Heading>
                )}
                {page.elements.length > 0 && (
                    <div>
                        <form
                            className="flex flex-col gap-6"
                            onSubmit={preview ? (event) => event.preventDefault() : undefined}
                        >
                            {page.elements.map((element, index) => {
                                const answer =
                                    element.kind === "Question"
                                        ? answers.find(
                                              (a) => a.questionName === element.question!.name,
                                          )
                                        : undefined;
                                return (
                                    <PageElement
                                        key={getElementKey(element, index)}
                                        instanceId={instanceId}
                                        submissionId={submissionId}
                                        element={element}
                                        localPreview={!!preview}
                                        onSave={preview ? undefined : save}
                                        showCompact={
                                            (preview?.layout ?? submission?.form.layout) ===
                                                "Compact" &&
                                            element.kind === "Question" &&
                                            element.question!.type === "Choice"
                                        }
                                        answer={answer}
                                        formControl={form.control}
                                        showPercentages={weightedQuestions.length > 1}
                                    />
                                );
                            })}
                            {fileQuestions.length > 0 && (
                                <FileUploadTable
                                    questions={fileQuestions}
                                    values={fileValuesMap}
                                    answers={submission?.answers}
                                    onFileSelect={handleFileSelect}
                                    onRemoveStoredFile={removeFileAnswer}
                                />
                            )}
                        </form>
                    </div>
                )}

                {!preview && page.hasResults && weightedQuestions.length > 1 && (
                    <div className="my-4">
                        <Separator weight="bold" color="black" className="mb-4" />
                        <div className="flex items-center justify-between gap-2 pr-12">
                            <Text size="xl" fontWeight="semibold">
                                {gradeDisplayText}
                            </Text>
                            {isFetchingAverages ? (
                                <LoadingSpinner size="xs" />
                            ) : (
                                <Text size="xl" fontWeight="semibold">
                                    {averageGradeContent}
                                </Text>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </>
    );
};
