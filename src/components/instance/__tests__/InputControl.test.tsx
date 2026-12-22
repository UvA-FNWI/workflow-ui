import "@testing-library/jest-dom/vitest";
import {cleanup, fireEvent, render, screen, waitFor, within} from "@testing-library/react";
import {afterEach, describe, expect, it, vi} from "vitest";

import {InputControl} from "../InputControl";
import type {Question} from "~/store/api/types/submissions";
import type {CreateExternalUserInput, UserSearchResult} from "~/store/api/types/users";

vi.mock("~/hooks/useTranslate", () => ({
    useTranslate: () => ({
        t: (key: string) => key,
        l: () => "",
        i18n: {language: "en"},
    }),
}));

vi.mock("~/components/UserPicker/UserPicker", () => ({
    UserPicker: ({
        onCreateExternalUser,
        errorMessage,
    }: {
        onCreateExternalUser: (user: CreateExternalUserInput) => Promise<void>;
        errorMessage?: string;
    }) => (
        <>
            {errorMessage && <div>{errorMessage}</div>}
            <button
                type="button"
                onClick={() =>
                    void onCreateExternalUser({
                        displayName: "External User",
                        email: "external@example.org",
                    })
                }
            >
                Add external user
            </button>
        </>
    ),
}));

const question: Question = {
    name: "PracticalSupervisor",
    type: "User",
    text: {en: "Practical supervisor", nl: "Praktijkbegeleider"},
    isRequired: true,
    isArray: true,
    hideInResults: false,
    allowsExternalUsers: true,
};

const existingUser: UserSearchResult = {
    id: "user-1",
    userName: "internal-user",
    displayName: "Internal User",
    email: "internal@example.org",
    isExternal: false,
    isPending: false,
};

afterEach(() => {
    cleanup();
    vi.useRealTimers();
});

describe("InputControl", () => {
    const dateQuestion: Question = {
        name: "EndDate",
        type: "Date",
        text: {en: "End date", nl: "Einddatum"},
        isRequired: false,
        isArray: false,
        hideInResults: false,
    };

    it("updates inclusive calendar bounds without changing an invalidated answer", async () => {
        const onChange = vi.fn();
        const answer = {
            id: "end",
            questionName: "EndDate",
            value: "2027-03-19T00:00:00+02:00",
            isVisible: true,
            files: [],
            minDate: "2027-03-16",
            maxDate: "2027-03-22",
        };
        const props = {question: dateQuestion, value: answer.value, onChange};
        const {rerender} = render(<InputControl {...props} answer={answer} />);
        const daySegment = screen.getAllByRole("spinbutton")[0];
        expect(daySegment).toHaveAttribute("aria-valuenow", "19");
        fireEvent.click(screen.getByRole("button"));
        const grid = await screen.findByRole("grid");
        const day = (n: number) => within(grid).getByText(String(n)).closest("td");
        expect(day(15)).toHaveAttribute("aria-disabled", "true");
        expect(day(16)).not.toHaveAttribute("aria-disabled", "true");
        expect(day(22)).not.toHaveAttribute("aria-disabled", "true");
        expect(day(23)).toHaveAttribute("aria-disabled", "true");

        const errorMessage = "Choose a date on or after 20-03-2027.";
        rerender(
            <InputControl
                {...props}
                answer={{...answer, minDate: "2027-03-20"}}
                isValid={false}
                errorMessage={errorMessage}
            />,
        );
        expect(daySegment).toHaveAttribute("aria-valuenow", "19");
        expect(screen.getByText(errorMessage)).toBeInTheDocument();
        expect(day(19)).toHaveAttribute("aria-disabled", "true");
        rerender(<InputControl {...props} answer={{...answer, minDate: null}} />);
        expect(screen.queryByText(errorMessage)).not.toBeInTheDocument();
        expect(day(19)).not.toHaveAttribute("aria-disabled", "true");
        expect(day(23)).toHaveAttribute("aria-disabled", "true");
        expect(onChange).not.toHaveBeenCalled();
    });

    it("saves an empty date as soon as the last date segment is cleared", () => {
        const onSave = vi.fn();
        render(<InputControl question={dateQuestion} value="2027-03-09" onSave={onSave} />);
        const [day, month, year] = screen.getAllByRole("spinbutton");
        fireEvent.keyDown(day, {key: "Delete"});
        fireEvent.keyDown(month, {key: "Delete"});
        expect(onSave).not.toHaveBeenCalled();
        for (let i = 0; i < 4; i++) fireEvent.keyDown(year, {key: "Delete"});
        expect(onSave).toHaveBeenCalledWith({questionName: "EndDate", value: null});
    });

    it("saves a selected calendar day immediately so dependent answers can be refreshed", async () => {
        const onSave = vi.fn();
        render(<InputControl question={dateQuestion} value="2027-03-19" onSave={onSave} />);
        fireEvent.click(screen.getByRole("button"));
        const grid = await screen.findByRole("grid");
        fireEvent.click(within(grid).getByText("21"));
        expect(onSave).toHaveBeenCalledWith({questionName: "EndDate", value: "2027-03-21"});
    });

    it.each([
        [undefined, "text"],
        ["Email", "email"],
        ["Phone", "tel"],
    ] as const)("renders the text input for control %s", (control, inputType) => {
        render(
            <InputControl
                question={{
                    name: "Contact",
                    type: "String",
                    text: {en: "Contact", nl: "Contact"},
                    isRequired: false,
                    isArray: false,
                    hideInResults: false,
                    control,
                }}
            />,
        );

        expect(screen.getByRole("textbox")).toHaveAttribute("type", inputType);
    });

    it("renders multiline text from the TextArea control", () => {
        render(
            <InputControl
                question={{
                    name: "Comments",
                    type: "String",
                    text: {en: "Comments", nl: "Opmerkingen"},
                    isRequired: false,
                    isArray: false,
                    hideInResults: false,
                    control: "TextArea",
                }}
            />,
        );

        expect(screen.getByRole("textbox").tagName).toBe("TEXTAREA");
    });

    it("saves the latest pending text value once when unmounted", () => {
        vi.useFakeTimers();
        const textQuestion: Question = {
            name: "Comments",
            type: "String",
            text: {en: "Comments", nl: "Opmerkingen"},
            isRequired: false,
            isArray: false,
            hideInResults: false,
        };
        const onSave = vi.fn().mockResolvedValue({});
        const {unmount} = render(<InputControl question={textQuestion} value="" onSave={onSave} />);
        const input = screen.getByRole("textbox");

        fireEvent.change(input, {target: {value: "draft"}});
        fireEvent.change(input, {target: {value: "final"}});
        unmount();
        vi.runAllTimers();

        expect(onSave).toHaveBeenCalledTimes(1);
        expect(onSave).toHaveBeenCalledWith({questionName: "Comments", value: "final"});
    });

    it("includes the current user array when creating an external user", async () => {
        const onSaveExternalUser = vi.fn().mockResolvedValue({
            answers: [{questionName: question.name, value: [existingUser]}],
        });

        render(
            <InputControl
                value={[existingUser]}
                question={question}
                onSaveExternalUser={onSaveExternalUser}
            />,
        );

        fireEvent.click(screen.getByRole("button", {name: "Add external user"}));

        await waitFor(() =>
            expect(onSaveExternalUser).toHaveBeenCalledWith({
                questionName: question.name,
                value: [existingUser],
                externalUser: {
                    displayName: "External User",
                    email: "external@example.org",
                },
            }),
        );
    });

    it("passes validation errors to the user picker", () => {
        render(
            <InputControl
                value={[existingUser]}
                question={question}
                isValid={false}
                errorMessage="A supervisor is required"
            />,
        );

        expect(screen.getByText("A supervisor is required")).toBeInTheDocument();
    });

    it("renders a combobox instead of radios when choice layout is ComboBox", () => {
        const country: Question = {
            name: "Country",
            type: "Choice",
            text: {en: "Country", nl: "Land"},
            weight: null,
            percentage: null,
            isRequired: true,
            isArray: false,
            hideInResults: false,
            choices: [{name: "NL", text: {en: "Netherlands", nl: "Nederland"}}],
            control: "ComboBox",
        };

        render(<InputControl question={country} />);

        expect(screen.getByRole("combobox")).toBeInTheDocument();
        expect(screen.queryByRole("radio")).not.toBeInTheDocument();
    });

    it("renders an array ComboBox with removable selections", () => {
        const onChange = vi.fn();
        const country: Question = {
            name: "Country",
            type: "Choice",
            text: {en: "Country", nl: "Land"},
            weight: null,
            percentage: null,
            isRequired: false,
            isArray: true,
            hideInResults: false,
            choices: [{name: "NL", text: {en: "Netherlands", nl: "Nederland"}}],
            control: "ComboBox",
        };

        render(<InputControl question={country} value={["NL"]} onChange={onChange} />);

        expect(screen.getByRole("combobox")).toBeInTheDocument();
        expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
        fireEvent.click(screen.getByRole("button", {name: "Remove NL"}));
        expect(onChange).toHaveBeenCalledWith([]);
    });
});
