import {expect, it} from "vitest";

import {parseCalendarDate} from "~/utils/formatDate";

it.each([
    "2027-03-19",
    "2027-03-19T00:00:00",
    "2027-03-19T00:00:00.000Z",
    "2027-03-19T00:00:00+02:00",
    "2027-03-19T23:59:59-05:00",
])("keeps the calendar day of %s", (value) => {
    expect(parseCalendarDate(value)?.toString()).toBe("2027-03-19");
});

it.each(["", "2027-02-29", "2027-03", "2027-03-19oops", "2027-03-19Tbad"])(
    "rejects an invalid date or timestamp %s",
    (value) => {
        expect(parseCalendarDate(value)).toBeNull();
    },
);
