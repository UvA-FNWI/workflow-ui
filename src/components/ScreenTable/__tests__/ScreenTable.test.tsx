import {MemoryRouter} from "react-router";

import {cleanup, fireEvent, render, screen} from "@testing-library/react";
import {afterEach, expect, it, vi} from "vitest";

import {ScreenTable} from "../ScreenTable";
import {TableProgressCell} from "~/components/Table";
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

it.each([
    ["Grey", "bg-grey-600"],
    ["Blue", "bg-navy-600"],
    ["Orange", "bg-orange-600"],
    ["Green", "bg-green-600"],
    ["Red", "bg-red-600"],
    ["green", "bg-green-600"],
] as const)("shows a %s progress dot", (color, colorClass) => {
    const progress = {text: {en: color, nl: color}, color};
    const {container} = render(<TableProgressCell progress={progress} />);
    expect(container.querySelector(".rounded-full")).toHaveClass(colorClass);
});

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
        columnType: "Identifier",
        link: true,
    },
    {
        ...columnDefaults,
        id: 1,
        title: {en: "Title", nl: "Titel"},
        property: "Title",
        link: true,
    },
    {...columnDefaults, id: 2, title: {en: "Course", nl: "Vak"}, property: "Course.Name"},
    {
        ...columnDefaults,
        id: 3,
        title: {en: "Progress", nl: "Voortgang"},
        dataType: "Object",
        columnType: "CurrentStep",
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
                    {name: "Paused", event: "Pause", color: "None" as const},
                    {name: "Zulu", color: null},
                    {name: "Stopped", event: stoppedEventId, color: "None" as const},
                    {name: "Alpha", color: "Green" as const},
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

    for (const status of ["Alpha", "Paused", "Stopped"]) {
        expect(screen.getByText(`${status} student`).closest(".line-through")).toBeNull();
        for (const field of ["title", "course"]) {
            expect(!!screen.getByText(`${status} ${field}`).closest(".line-through")).toBe(
                status === "Stopped",
            );
        }
    }

    if (withProgressColumn) {
        for (const status of ["Paused", "Stopped"]) {
            const progress = screen.getByText(status);
            expect(progress).toHaveClass("font-bold");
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
