import {useState} from "react";

import {Button, Text} from "@uva-fnwi/datanose-ui";

import {InputControl} from "./InputControl.tsx";
import {useTranslate} from "~/hooks/useTranslate.ts";
import type {AnswerInput} from "~/store/api/types/params.ts";
import type {SaveAnswerResult} from "~/store/api/types/returnTypes.ts";
import type {Answer, Choice, Question} from "~/store/api/types/submissions.ts";

type Props = {
    instanceId: string;
    submissionId?: string;
    propertyPath?: string;
    question: Question;
    choices?: Choice[];
    choicesLoading?: boolean;
    choicesError?: boolean;
    onSave: (value: unknown) => Promise<{error?: unknown}>;
    /** External user creation saves before the Save button so the picker can receive the created user. */
    onSaveExternalUser?: (answer: AnswerInput) => Promise<SaveAnswerResult>;
    onClose: () => void;
} & ({answer: Answer | undefined; value?: never} | {value: unknown; answer?: never});

export const InlineQuestionEdit = ({
    instanceId,
    submissionId,
    propertyPath,
    question,
    choices,
    choicesLoading,
    choicesError,
    answer,
    value = answer?.value,
    onSave,
    onSaveExternalUser,
    onClose,
}: Props) => {
    const {t} = useTranslate(["workflow", "common"]);
    const [localValue, setLocalValue] = useState<unknown>(value ?? null);
    const [status, setStatus] = useState<"idle" | "saving" | "error">("idle");

    const handleSave = async () => {
        setStatus("saving");
        const result = await onSave(localValue);
        if (result.error) {
            setStatus("error");
            return;
        }
        onClose();
    };

    return (
        <div className="flex min-w-0 flex-col gap-2">
            <InputControl
                instanceId={instanceId}
                submissionId={submissionId ?? ""}
                propertyPath={propertyPath}
                value={localValue}
                question={question}
                choices={choices}
                choicesLoading={choicesLoading}
                choicesError={choicesError}
                onChange={setLocalValue}
                onSaveExternalUser={onSaveExternalUser}
                answer={answer}
            />
            {status === "error" && (
                <Text size="sm" intent="error">
                    {t("instance.summary.save_error")}
                </Text>
            )}
            <div className="flex gap-2">
                <Button
                    intent="primary"
                    variant="destructive"
                    onClick={handleSave}
                    isLoading={status === "saving"}
                >
                    {t("save")}
                </Button>
                <Button variant="destructive" intent="secondary" onClick={onClose}>
                    {t("common:cancel")}
                </Button>
            </div>
        </div>
    );
};
