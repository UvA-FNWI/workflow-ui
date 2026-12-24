import "@testing-library/jest-dom/vitest";
import {cleanup, fireEvent, render, screen, waitFor} from "@testing-library/react";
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
