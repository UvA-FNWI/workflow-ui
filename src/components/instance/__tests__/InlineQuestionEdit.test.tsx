import {cleanup, fireEvent, render, screen, waitFor} from "@testing-library/react";
import {afterEach, expect, it, vi} from "vitest";

import {InlineQuestionEdit} from "../InlineQuestionEdit";
import type {Question} from "~/store/api/types/submissions";

vi.mock("~/hooks/useTranslate", () => ({
    useTranslate: () => ({t: (key: string) => key, l: () => "Title", language: "en"}),
}));

afterEach(cleanup);

const question: Question = {
    name: "Title",
    type: "String",
    text: {en: "Title", nl: "Titel"},
    isRequired: false,
    isArray: false,
    hideInResults: false,
};

it.each([
    {answer: {id: "a", questionName: "Title", value: "Original", isVisible: true, files: []}},
    {value: "Original"},
])(
    "initializes an inline edit from an answer or a standalone property, then saves the edit",
    async (source) => {
        const onSave = vi.fn().mockResolvedValue({});
        const onClose = vi.fn();
        render(
            <InlineQuestionEdit
                instanceId="i"
                question={question}
                {...source}
                onSave={onSave}
                onClose={onClose}
            />,
        );

        const input = screen.getByRole("textbox");
        expect(input).toHaveProperty("value", "Original");
        fireEvent.change(input, {target: {value: "Edited"}});
        expect(onSave).not.toHaveBeenCalled();
        fireEvent.click(screen.getByRole("button", {name: "save"}));
        await waitFor(() => expect(onClose).toHaveBeenCalledOnce());
        expect(onSave).toHaveBeenCalledWith("Edited");
    },
);
