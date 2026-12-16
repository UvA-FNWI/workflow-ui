import {I18nextProvider} from "react-i18next";

import {cleanup, fireEvent, render, screen} from "@testing-library/react";
import {createInstance} from "i18next";
import {afterEach, expect, it} from "vitest";

import en from "../../../../public/locales/en/workflow.json";
import nl from "../../../../public/locales/nl/workflow.json";
import {AssessmentGradeSummary} from "../AssessmentGradeSummary";
import type {Assessment} from "~/store/api/types/assessments";

afterEach(cleanup);

it.each([
    ["en", "Thesis (87.5%):", "7.45", "7.5", "Calculated grade: 7.47500"],
    ["nl", "Scriptie (87,5%):", "7,45", "7,5", "Berekend cijfer: 7,47500"],
])(
    "formats grades and the calculated grade tooltip in %s",
    async (lng, title, average, grade, tooltip) => {
        const i18n = createInstance();
        await i18n.init({lng, resources: {en: {workflow: en}, nl: {workflow: nl}}});
        const results = {
            parts: [
                {
                    id: "thesis",
                    title: {en: "Thesis", nl: "Scriptie"},
                    percentage: 87.5,
                    combined: {weightedAverage: 7.45},
                },
            ],
            finalGrade: {calculated: 7.475, rounded: 7.5},
        } as Assessment;

        render(
            <I18nextProvider i18n={i18n}>
                <AssessmentGradeSummary assessmentResults={results} />
            </I18nextProvider>,
        );

        expect(screen.getByText(title)).toBeVisible();
        expect(screen.getByText(average)).toBeVisible();
        fireEvent.pointerMove(document.body, {pointerType: "mouse"});
        fireEvent.pointerEnter(screen.getByText(grade), {pointerType: "mouse"});
        expect(await screen.findByRole("tooltip")).toHaveTextContent(tooltip);
    },
);
