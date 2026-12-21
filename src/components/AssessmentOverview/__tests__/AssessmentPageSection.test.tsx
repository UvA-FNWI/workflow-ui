import type {ReactNode} from "react";

import {I18nextProvider} from "react-i18next";

import {cleanup, render as renderComponent, screen} from "@testing-library/react";
import {createInstance} from "i18next";
import {afterEach, beforeAll, describe, expect, it, vi} from "vitest";

import nlWorkflow from "../../../../public/locales/nl/workflow.json";
import {AssessmentPageSection} from "../AssessmentPageSection";
import type {PageResult, SourceResult} from "~/store/api/types/assessments";
import type {Page, Question} from "~/store/api/types/submissions";

vi.mock("~/components/AssessmentOverview/AssessmentQuestionAnswerList.tsx", () => ({
    AssessmentQuestionAnswerList: () => null,
}));

vi.mock("~/utils/submissionUtils.ts", () => ({
    getVisibleQuestionAnswerPairs: (questions: Question[]) =>
        questions.map((question) => ({question, answer: {questionName: question.name}})),
}));

const i18n = createInstance();
beforeAll(async () => {
    await i18n.init({lng: "nl", resources: {nl: {workflow: nlWorkflow}}});
});
afterEach(cleanup);

const render = (ui: ReactNode) =>
    renderComponent(<I18nextProvider i18n={i18n}>{ui}</I18nextProvider>);

const question = {
    type: "Choice",
    name: "EthicalConduct",
    text: {en: "Ethical conduct", nl: "Ethisch gedrag"},
    isRequired: true,
    isArray: false,
    hideInResults: false,
} as Question;

const page = {
    index: 0,
    name: "EthicalConduct",
    title: {en: "Ethical conduct", nl: "Ethisch gedrag"},
    layout: "Normal",
    elements: [{kind: "Question", question}],
    hasResults: false,
    isInCurrentForm: false,
    isActive: false,
} as unknown as Page;

const source = (id: string, pageResult: Partial<PageResult>): SourceResult => ({
    id,
    title: {en: id, nl: id},
    answers: [],
    weightedAverage: 0,
    percentage: 0,
    pageResults: [
        {
            name: page.name,
            weight: null,
            weightedAverage: null,
            questionResults: [],
            sum: 0,
            passFail: null,
            ...pageResult,
        },
    ],
});

const renderSection = (sources: SourceResult[]) =>
    render(
        <AssessmentPageSection
            page={page}
            submissions={[]}
            assessmentSubmissions={sources}
            instanceId="instance"
            showMessages={false}
        />,
    );

describe("AssessmentPageSection", () => {
    it("shows the pass/fail outcome for a page without a grade", () => {
        renderSection([
            source("first", {
                passFail: {name: "Pass", text: {en: "Pass", nl: "Voldaan"}, passed: true},
            }),
            source("second", {
                passFail: {name: "Fail", text: {en: "Fail", nl: "Niet voldaan"}, passed: false},
            }),
        ]);

        expect(screen.getByText("Voldaan")).toHaveClass("uppercase");
        expect(screen.getByText("Niet voldaan")).toHaveClass("uppercase");
        expect(screen.queryByText("-")).not.toBeInTheDocument();
    });

    it("shows the grade when a page has both a grade and a pass/fail outcome", () => {
        renderSection([
            source("first", {
                weightedAverage: 7.5,
                passFail: {name: "Pass", text: {en: "Pass", nl: "Voldaan"}, passed: true},
            }),
        ]);

        expect(screen.getByText("7,5")).not.toHaveClass("uppercase");
        expect(screen.queryByText("Voldaan")).not.toBeInTheDocument();
    });

    it("shows a dash when there is no grade and no pass/fail outcome", () => {
        renderSection([source("first", {passFail: null})]);

        expect(screen.getByText("-")).toBeInTheDocument();
    });

    it("keeps showing the grade for graded pages", () => {
        renderSection([source("first", {weightedAverage: 7.5, passFail: null})]);

        expect(screen.getByText("7,5")).toBeInTheDocument();
    });
});
