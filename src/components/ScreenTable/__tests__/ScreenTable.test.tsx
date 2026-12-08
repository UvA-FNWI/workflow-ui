import {MemoryRouter} from "react-router";

import {cleanup, fireEvent, render, screen} from "@testing-library/react";
import {afterEach, expect, it, vi} from "vitest";

import {ScreenTable} from "../ScreenTable";
import type {LocalString} from "~/hooks/useTranslate";
import type {ScreenColumn} from "~/store/api/types/screens";

vi.mock("~/hooks/useTranslate", () => ({
    useTranslate: () => ({
        i18n: {language: "en"},
        l: (value: LocalString) => value.en,
        t: (key: string) => key,
    }),
}));

afterEach(cleanup);

const columnDefaults = {
    filterType: "None",
    displayType: "Normal",
    columnType: "Normal",
    link: false,
    dataType: "String",
} as const;

const columns: ScreenColumn[] = [
    {
        ...columnDefaults,
        id: 0,
        title: {en: "Student", nl: "Student"},
        property: "Participant.DisplayName",
        link: true,
    },
    {
        ...columnDefaults,
        id: 1,
        title: {en: "Title", nl: "Titel"},
        property: "Title",
        link: true,
        whenStopped: ["StrikeThrough", "Bold"],
    },
    {...columnDefaults, id: 2, title: {en: "Course", nl: "Vak"}, property: "Course.Name"},
    {
        ...columnDefaults,
        id: 3,
        title: {en: "Progress", nl: "Voortgang"},
        dataType: "Object",
        columnType: "CurrentStep",
        whenStopped: ["Bold", "Muted"],
    },
];

it.each([
    {screenType: "with a progress column", withProgressColumn: true, stoppedEventId: "Cancel"},
    {screenType: "without a progress column", withProgressColumn: false, stoppedEventId: null},
])("styles and sorts stopped rows $screenType", ({withProgressColumn, stoppedEventId}) => {
    const screenColumns = withProgressColumn
        ? columns
        : columns.filter((column) => column.columnType !== "CurrentStep");
    render(
        <MemoryRouter>
            <ScreenTable
                columns={screenColumns}
                rows={[
                    {name: "Paused", event: "Pause", color: "None"},
                    {name: "Zulu", color: null},
                    {name: "Stopped", event: stoppedEventId, color: "None"},
                    {name: "Alpha", color: "Green"},
                ].map(({name, event, color}) => {
                    const progress = {
                        text: {en: name, nl: name},
                        color,
                        event,
                    };
                    return {
                        id: name,
                        stoppedProgress: event === undefined ? null : progress,
                        values: {
                            0: `${name} student`,
                            1: `${name} title`,
                            2: `${name} course`,
                            ...(withProgressColumn ? {3: progress} : {}),
                        },
                    };
                })}
            />
        </MemoryRouter>,
    );

    for (const status of ["Paused", "Stopped"]) {
        expect(screen.getByText(`${status} student`).closest(".line-through")).toBeNull();
        expect(screen.getByText(`${status} course`).closest(".line-through")).toBeNull();
        expect(!!screen.getByText(`${status} title`).closest(".line-through")).toBe(
            status === "Stopped",
        );
    }

    expect(screen.getByText("Stopped title")).toHaveClass("line-through", "font-bold");
    expect(screen.getByText("Paused title")).not.toHaveClass("font-bold");
    expect(screen.getByText("Alpha title").closest(".line-through")).toBeNull();
    if (withProgressColumn) {
        for (const status of ["Paused", "Stopped"]) {
            const progress = screen.getByText(status);
            expect(progress).toHaveClass("font-bold", "text-grey-700");
            expect(progress.closest(".line-through")).toBeNull();
            expect(progress.closest("td")?.querySelector(".rounded-full")).toBeNull();
        }
        const activeProgress = screen.getByText("Alpha");
        expect(activeProgress).not.toHaveClass("font-bold");
        expect(activeProgress.closest("td")?.querySelector(".rounded-full")).toHaveClass(
            "bg-green-600",
        );
        expect(screen.getByText("Zulu").closest("td")?.querySelector(".rounded-full")).toHaveClass(
            "bg-red-600",
        );
    }

    const students = () =>
        screen.getAllByRole("link", {name: / student$/}).map((link) => link.textContent);
    expect(students()).toEqual([
        "Paused student",
        "Zulu student",
        "Alpha student",
        "Stopped student",
    ]);

    const studentHeader = screen.getByRole("columnheader", {name: "Student"});
    fireEvent.click(studentHeader);
    expect(students()).toEqual([
        "Alpha student",
        "Paused student",
        "Zulu student",
        "Stopped student",
    ]);
    fireEvent.click(studentHeader);
    expect(students()).toEqual([
        "Zulu student",
        "Paused student",
        "Alpha student",
        "Stopped student",
    ]);
});

it("leaves a stopped progress label unstyled when the column has no stopped styles", () => {
    const progress = {text: {en: "Stopped", nl: "Gestopt"}, color: "None", event: "Cancel"};
    render(
        <MemoryRouter>
            <ScreenTable
                columns={[{...columns[3], whenStopped: undefined}]}
                rows={[{id: "stopped", stoppedProgress: progress, values: {3: progress}}]}
            />
        </MemoryRouter>,
    );

    expect(screen.getByText("Stopped")).not.toHaveClass("font-bold");
});
