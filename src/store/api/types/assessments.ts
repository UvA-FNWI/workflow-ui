import type {LocalString} from "~/hooks/useTranslate.ts";
import type {Answer, Form} from "~/store/api/types/submissions.ts";

export type FinalGrade = {
    calculated: number;
    rounded: number;
    text: LocalString;
};

export type Assessment = {
    id: string;
    parts: AssessmentPart[];
    finalGrade: FinalGrade;
};

export type AssessmentPart = {
    id: string;
    title: LocalString;
    sourceResults: SourceResult[];
    combined: SourceResult | null;
    percentage: number;
    warnings: AssessmentWarning;
    form: Form;
};

export type AssessmentWarning = {
    label: LocalString;
};

export type SourceResult = {
    id: string;
    title: LocalString;
    pageResults: PageResult[];
    answers: Answer[];
    weightedAverage: number;
    percentage: number;
};

export type PageResult = {
    name: string;
    weight: number | null;
    weightedAverage: number | null;
    questionResults: QuestionResult[];
    sum: number;
    choice: PageChoiceResult | null;
};

export type PageChoiceResult = {
    name: string;
    text: LocalString;
    passed: boolean;
};

export type QuestionResult = {
    name: string;
    weight: number;
    percentage: number;
    answer: number;
};
