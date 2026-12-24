import {useCallback} from "react";

import {parseDate} from "@internationalized/date";
import {
    Checkbox,
    ComboBox,
    ComboBoxItem,
    Input,
    NumberInput,
    Radio,
    RadioGroup,
    Select,
    SelectItem,
    TagInput,
    TextArea,
} from "@uva-fnwi/datanose-ui";
import {format, parseISO} from "date-fns";

import {DatePicker, DateTimePicker} from "~/components/Datepicker/Datepicker";
import {EmailInput} from "~/components/inputs/EmailInput";
import {PhoneInput} from "~/components/inputs/PhoneInput";
import {ReferenceControl} from "~/components/instance/ReferenceControl.tsx";
import {RubricSelect} from "~/components/Rubric/RubricSelect.tsx";
import {UserPicker} from "~/components/UserPicker/UserPicker";
import {useDebounce} from "~/hooks/useDebounce";
import {useTranslate} from "~/hooks/useTranslate";
import type {AnswerInput, FileParams} from "~/store/api/types/params";
import type {SaveAnswerResult} from "~/store/api/types/returnTypes";
import type {Answer, Choice, Question} from "~/store/api/types/submissions";
import type {CreateExternalUserInput, UserSearchResult} from "~/store/api/types/users";
import {parseCalendarDate} from "~/utils/formatDate";
import {sortChoices} from "~/utils/sortChoices";

const toDate = (value: unknown) => {
    if (value == null) return null;
    try {
        const date = typeof value === "string" ? parseISO(value) : value;
        return date instanceof Date ? date : null;
    } catch {
        return null;
    }
};

interface InputControlProps {
    instanceId?: string;
    submissionId?: string;
    propertyPath?: string;
    value?: unknown;
    question: Question;
    ariaLabel?: string;
    localPreview?: boolean;
    choices?: Choice[];
    choicesLoading?: boolean;
    choicesError?: boolean;
    onChange?: (val: unknown) => void;
    onSave?: (val: AnswerInput) => Promise<SaveAnswerResult>;
    onSaveExternalUser?: (val: AnswerInput) => Promise<SaveAnswerResult>;
    onFileSave?: (params: FileParams) => void;
    answer?: Answer;
    isValid?: boolean;
    errorMessage?: string;
}

export const InputControl = ({
    instanceId = "",
    submissionId = "",
    propertyPath,
    value,
    question,
    ariaLabel: label,
    localPreview = false,
    choices,
    choicesLoading,
    choicesError,
    onChange,
    onSave,
    onSaveExternalUser,
    answer,
    isValid,
    errorMessage,
}: InputControlProps) => {
    const {t, l, language} = useTranslate("workflow");
    const ariaLabel = label ?? (l(question.text)?.trim() || question.name);

    const save = useCallback(
        (value: unknown) => {
            if (!onSave) return;
            void onSave({questionName: question.name, value});
        },
        [question.name, onSave],
    );
    const saveExternalUser = onSaveExternalUser ?? onSave;
    const handleCreateExternalUser = useCallback(
        async (newUser: CreateExternalUserInput) => {
            if (!saveExternalUser) return;
            const result = await saveExternalUser({
                questionName: question.name,
                value: question.isArray ? (Array.isArray(value) ? value : []) : null,
                externalUser: newUser,
            });

            const updatedAnswer = result.answers.find(
                (answer) => answer.questionName === question.name,
            );
            if (updatedAnswer) {
                onChange?.(updatedAnswer.value);
                return;
            }

            throw new Error(`Updated user answer was not returned for question "${question.name}"`);
        },
        [onChange, saveExternalUser, question.isArray, question.name, value],
    );
    const debouncedOnChange = useDebounce(save, 500, true);
    const debouncedChange = (value: unknown) => {
        onChange?.(value);
        debouncedOnChange(value);
    };
    const immediateChange = (value: unknown) => {
        onChange?.(value);
        save(value);
    };

    if (localPreview && (question.type === "User" || question.type === "Reference")) {
        return <Input aria-label={ariaLabel} placeholder={t("select")} isDisabled />;
    }

    if (question.type === "String") {
        if (question.isArray) {
            return (
                <TagInput
                    aria-label={ariaLabel}
                    value={Array.isArray(value) ? value.map((item) => String(item)) : []}
                    onChange={(value) => debouncedChange(value)}
                    maxLength={question.maxLength ?? undefined}
                    minLength={question.minLength ?? undefined}
                    isValid={isValid}
                    errorMessage={errorMessage}
                />
            );
        }

        const control = question.control;

        if (control === "Email") {
            return (
                <EmailInput
                    aria-label={ariaLabel}
                    value={(value as string) || ""}
                    onChange={(value) => debouncedChange(value)}
                    isValid={isValid}
                    errorMessage={errorMessage}
                />
            );
        }

        if (control === "Phone") {
            return (
                <PhoneInput
                    aria-label={ariaLabel}
                    value={(value as string) || ""}
                    onChange={(value) => debouncedChange(value)}
                    isValid={isValid}
                    errorMessage={errorMessage}
                />
            );
        }

        const isMultilineString = question.control === "TextArea";

        const minRemaining = question.minLength
            ? question.minLength - (typeof value === "string" ? value.length : 0)
            : 0;

        const lengthValidationDescription = [
            question.minLength &&
                t("string_validation_min", {minInputLength: question.minLength}) +
                    (minRemaining > 0
                        ? t("string_validation_min_remaining", {remainingInputLength: minRemaining})
                        : ""),
            question.maxLength &&
                t("string_validation_max", {
                    maxInputLength: question.maxLength,
                    remainingInputLength:
                        question.maxLength - (typeof value === "string" ? value.length : 0),
                }),
        ]
            .filter(Boolean)
            .join("\n");

        const StringField = isMultilineString ? TextArea : Input;

        return (
            <StringField
                aria-label={ariaLabel}
                value={(value as string) || ""}
                onChange={(value) => {
                    debouncedChange(value);
                }}
                onKeyDown={(e) => e.key === "Enter" && !isMultilineString && e.preventDefault()}
                description={lengthValidationDescription}
                maxLength={question.maxLength ?? undefined}
                minLength={question.minLength ?? undefined}
                isValid={isValid}
                errorMessage={errorMessage}
            />
        );
    }

    if (question.type === "Int" || question.type === "Double") {
        const isInt = question.type === "Int";
        return (
            <NumberInput
                aria-label={ariaLabel}
                value={Number.isFinite(value) ? (value as number) : undefined}
                step={isInt ? 1 : 0.1}
                minValue={isInt ? -2_147_483_648 : undefined}
                maxValue={isInt ? 2_147_483_647 : undefined}
                onChange={(value) => {
                    debouncedChange(value);
                }}
                locale={language}
                formatOptions={{useGrouping: false}}
                isValid={isValid}
                errorMessage={errorMessage}
            />
        );
    }

    if (question.type === "Date") {
        return (
            <DatePicker
                aria-label={ariaLabel}
                value={typeof value === "string" ? parseCalendarDate(value) : toDate(value)}
                minValue={answer?.minDate ? parseDate(answer.minDate) : undefined}
                maxValue={answer?.maxDate ? parseDate(answer.maxDate) : undefined}
                onChange={(date) => immediateChange(date ? format(date, "yyyy-MM-dd") : null)}
                isValid={isValid}
                errorMessage={errorMessage}
            />
        );
    }
    if (question.type === "DateTime") {
        return (
            <DateTimePicker
                value={toDate(value)}
                onChange={(newValue) => debouncedChange(newValue)}
                isValid={isValid}
                errorMessage={errorMessage}
            />
        );
    }
    if (question.type === "User") {
        const property = propertyPath ?? question.name;
        return (
            <UserPicker
                key={JSON.stringify([instanceId, submissionId, property])}
                value={value as UserSearchResult | UserSearchResult[] | null | undefined}
                onChange={(newValue) => debouncedChange(newValue)}
                isValid={isValid}
                errorMessage={errorMessage}
                allowsExternalUsers={question.allowsExternalUsers}
                field={
                    instanceId
                        ? {instanceId, submissionId: submissionId || undefined, property}
                        : undefined
                }
                onCreateExternalUser={handleCreateExternalUser}
                selectionMode={question.isArray ? "multiple" : "single"}
            />
        );
    }

    if (question.type === "Check") {
        return (
            <Checkbox
                label={l(question.text) ?? ""}
                isSelected={value as boolean}
                onChange={(newValue) => debouncedChange(newValue)}
            />
        );
    }

    if (question.type === "Choice") {
        const visibleChoices = answer?.visibleChoices;
        const filteredChoices = visibleChoices
            ? question.choices.filter((choice) => visibleChoices.includes(choice.name))
            : question.choices;
        const choices = sortChoices(filteredChoices, question.sorting ?? undefined, language);

        if (question.control == "Dropdown") {
            if (question.isArray) {
                const selectedValues = Array.isArray(value) ? value.map((v) => String(v)) : [];
                return (
                    <Select
                        aria-label={ariaLabel}
                        selectionMode="multiple"
                        value={selectedValues}
                        onChange={(selectedValue) => {
                            const normalizedValues = Array.isArray(selectedValue)
                                ? selectedValue.map((v) => String(v))
                                : selectedValue != null
                                  ? [String(selectedValue)]
                                  : [];
                            immediateChange(normalizedValues);
                        }}
                        placeholder={t("select")}
                        isValid={isValid}
                        errorMessage={errorMessage}
                    >
                        {choices.map((choice) => (
                            <SelectItem key={choice.name}>
                                {l(choice.text) ?? choice.name}
                            </SelectItem>
                        ))}
                    </Select>
                );
            }

            return (
                <Select
                    aria-label={ariaLabel}
                    value={typeof value === "string" ? value : null}
                    onChange={(selectedValue) => {
                        immediateChange(selectedValue != null ? String(selectedValue) : null);
                    }}
                    placeholder={t("select")}
                    isValid={isValid}
                    errorMessage={errorMessage}
                >
                    {choices.map((choice) => (
                        <SelectItem key={choice.name}>{l(choice.text) ?? choice.name}</SelectItem>
                    ))}
                </Select>
            );
        }

        if (question.control == "ComboBox") {
            const choiceText = (choice: Choice) => l(choice.text)?.trim() || choice.name;
            const comboBoxValue = question.isArray
                ? Array.isArray(value)
                    ? value.map((v) => String(v))
                    : []
                : typeof value === "string"
                  ? value
                  : null;
            return (
                <ComboBox
                    selectionMode={question.isArray ? "multiple" : "single"}
                    aria-label={ariaLabel}
                    value={comboBoxValue}
                    onChange={immediateChange}
                    placeholder={t("select")}
                    noResults={t("search_and_select.no_results")}
                    isValid={isValid}
                    errorMessage={errorMessage}
                >
                    {choices.map((choice) => (
                        <ComboBoxItem key={choice.name} textValue={choiceText(choice)}>
                            {choiceText(choice)}
                        </ComboBoxItem>
                    ))}
                </ComboBox>
            );
        }

        if (question.control == "Rubric") {
            return (
                <RubricSelect
                    ariaLabel={ariaLabel}
                    value={typeof value === "string" ? value : undefined}
                    onChange={(selectedValue) => {
                        immediateChange(selectedValue != null ? String(selectedValue) : null);
                    }}
                    rubrics={question.rubric ?? []}
                    isValid={isValid}
                    errorMessage={errorMessage}
                />
            );
        }

        if (question.isArray) {
            // Checkbox list for multi-select
            const selectedValues = (value as string[]) || [];

            const handleCheckboxChange = (choiceName: string, isSelected: boolean) => {
                const newValues = isSelected
                    ? [...selectedValues, choiceName]
                    : selectedValues.filter((v) => v !== choiceName);
                immediateChange(newValues);
            };

            return (
                <div
                    className="flex flex-col gap-4"
                    role={ariaLabel ? "group" : undefined}
                    aria-label={ariaLabel}
                >
                    {choices.map((choice) => (
                        <Checkbox
                            key={choice.name}
                            label={l(choice.text) ?? choice.name}
                            isSelected={selectedValues.includes(choice.name)}
                            onChange={(isSelected) => handleCheckboxChange(choice.name, isSelected)}
                        />
                    ))}
                </div>
            );
        }

        // RadioGroup for single select
        return (
            <RadioGroup
                aria-label={ariaLabel}
                value={(value as string) || ""}
                onChange={(selectedValue: string) => {
                    immediateChange(selectedValue);
                }}
                isValid={isValid}
                errorMessage={errorMessage}
            >
                {choices.map((choice) => (
                    <Radio key={choice.name} value={choice.name}>
                        {l(choice.text)}
                    </Radio>
                ))}
            </RadioGroup>
        );
    }

    if (question.type === "Reference") {
        return (
            <ReferenceControl
                instanceId={instanceId}
                submissionId={submissionId}
                value={value}
                question={question}
                choices={choices}
                choicesLoading={choicesLoading}
                choicesError={choicesError}
                onChange={(val) => immediateChange(val)}
                isValid={isValid}
                errorMessage={errorMessage}
            />
        );
    }

    return <div>Not supported type...</div>;
};
