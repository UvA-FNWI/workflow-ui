import {type Control, Controller, type FieldValues} from "react-hook-form";

import {cn, InputLabel, Text} from "@uva-fnwi/datanose-ui";

import {InputControl} from "../InputControl";
import {MarkdownRenderer} from "~/components/MarkdownRenderer.tsx";
import {useTranslate} from "~/hooks/useTranslate";
import type {AnswerInput} from "~/store/api/types/params";
import type {SaveAnswerResult} from "~/store/api/types/returnTypes";
import type {Answer, Choice, Question} from "~/store/api/types/submissions";
import {isWeightedQuestion} from "~/utils/submissionUtils.ts";

export type QuestionElementProps = {
    instanceId?: string;
    submissionId?: string;
    localPreview?: boolean;
    question?: Question;
    showCompact?: boolean;
    answer?: Answer;
    formControl?: Control<FieldValues>;
    showPercentages?: boolean;
    onSave?: (answer: AnswerInput) => Promise<SaveAnswerResult>;
    onChange?: (answer: AnswerInput) => void;
    choices?: Choice[];
    preview?: boolean;
};

export const QuestionElement = ({
    instanceId,
    submissionId,
    question,
    localPreview = false,
    showCompact = false,
    answer,
    formControl,
    showPercentages = false,
    onSave,
    onChange,
    choices,
    preview = false,
}: QuestionElementProps) => {
    const {l, t, language} = useTranslate("workflow");

    if (
        !question ||
        question.type === "File" ||
        (!localPreview && !answer?.isVisible) ||
        !formControl
    )
        return null;

    const errorMessage = answer?.validationError && l(answer.validationError);
    return (
        <Controller
            key={question.name}
            control={formControl}
            name={question.name}
            render={({field}) => {
                return (
                    <div
                        className={cn(
                            showCompact &&
                                "flex flex-col items-start justify-between gap-2 sm:flex-row sm:gap-4",
                        )}
                    >
                        <div>
                            <div className="flex justify-between">
                                {question.type !== "Check" && (
                                    <>
                                        <InputLabel key={question.name}>
                                            {l(question.text)}
                                            {isWeightedQuestion(question) &&
                                                question.percentage != null &&
                                                showPercentages &&
                                                ` (${question.percentage.toLocaleString(language)}%)`}
                                        </InputLabel>
                                        {!question.isRequired && (
                                            <Text className="text-grey-900 italic" size="sm">
                                                {t("optional")}
                                            </Text>
                                        )}
                                    </>
                                )}
                            </div>
                            {question.description && (
                                <div className="mr-2 mb-1 text-sm text-grey-600 dark:text-grey-400">
                                    <MarkdownRenderer>{l(question.description)}</MarkdownRenderer>
                                </div>
                            )}
                        </div>
                        <div className={cn("w-full", showCompact && "max-w-full shrink-0 sm:w-32")}>
                            <InputControl
                                instanceId={instanceId}
                                submissionId={submissionId}
                                value={field.value}
                                onChange={(value) => {
                                    field.onChange(value);
                                    onChange?.({questionName: question.name, value});
                                }}
                                question={
                                    preview && question.type === "User"
                                        ? {...question, allowsExternalUsers: false}
                                        : question
                                }
                                onSave={onSave}
                                choices={choices}
                                localPreview={localPreview}
                                answer={answer}
                                errorMessage={errorMessage}
                                isValid={!errorMessage}
                            />
                        </div>
                    </div>
                );
            }}
        />
    );
};
