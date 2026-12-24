import {cleanup, fireEvent, render, screen} from "@testing-library/react";
import {afterEach, expect, it, vi} from "vitest";

import {InfoCards} from "../InfoCard.tsx";
import type {InfoCard} from "~/store/api/types/instances.ts";

vi.mock("~/hooks/useTranslate", () => ({
    useTranslate: () => ({
        l: (value?: {en: string}) => value?.en ?? "",
        t: (key: string) => ({show_all: "Show all", show_less: "Show less"})[key] ?? key,
    }),
}));

vi.mock("~/store/api/instancesApi.ts", () => ({
    instancesEndpoints: {assignRelatedUser: {useMutation: () => [vi.fn()]}},
}));
vi.mock("~/components/StaffCard/AddStaffModal.tsx", () => ({default: () => null}));

afterEach(cleanup);

it("shows failed links as text and keeps working translations clickable", () => {
    const cards: InfoCard[] = [
        {
            name: "Student",
            type: "User",
            title: {en: "Student", nl: "Student"},
            user: {displayName: "Ada Student", picture: null},
            fields: [
                {
                    title: {en: "Profile", nl: "Profiel"},
                    value: "My profile",
                    href: null,
                    icon: null,
                    linkError: "[TEMPLATE ERROR]",
                },
                {
                    title: {en: "Email", nl: "E-mail"},
                    value: "Email Ada",
                    href: "mailto:ada@example.com",
                    icon: null,
                },
            ],
            emptyText: null,
        },
        {
            name: "Links",
            type: "Links",
            title: {en: "Useful links", nl: "Links"},
            items: [
                {
                    name: "Report",
                    type: "Download",
                    text: {en: "Report", nl: "Rapport"},
                    url: {en: "", nl: "/rapport"},
                    linkError: {en: "[TEMPLATE ERROR]", nl: ""},
                },
                {
                    name: "Guide",
                    type: "Download",
                    text: {en: "Guide", nl: "Gids"},
                    url: {en: "/guide", nl: ""},
                    linkError: {en: "", nl: "[TEMPLATE ERROR]"},
                },
                {
                    name: "Blank",
                    type: "Link",
                    text: {en: "Blank", nl: "Leeg"},
                    url: {en: " ", nl: "/leeg"},
                },
            ],
        },
    ];

    render(<InfoCards cards={cards} instanceId="project-1" />);

    expect(screen.getByText("My profile [TEMPLATE ERROR]").closest("a")).toBeNull();
    expect(screen.getByText("Report [TEMPLATE ERROR]").closest("a")).toBeNull();
    expect(screen.queryByText("Blank")).toBeNull();
    const email = screen.getByRole("link", {name: "Email Ada"});
    expect(email.getAttribute("href")).toBe("mailto:ada@example.com");
    expect(email.hasAttribute("target")).toBe(false);
    const guide = screen.getByRole("link", {name: "Guide"});
    expect(guide.getAttribute("href")).toBe("/guide");
    expect(guide.hasAttribute("download")).toBe(true);
});

it("shows a failed related user link without a clickable destination", () => {
    const cards: InfoCard[] = [
        {
            name: "Team",
            type: "RelatedUsers",
            title: {en: "Team", nl: "Team"},
            items: [
                {
                    name: "Directory",
                    type: "Link",
                    text: {en: "Directory", nl: "Adresboek"},
                    url: {en: "", nl: ""},
                    linkError: {en: "[TEMPLATE ERROR]", nl: "[TEMPLATE ERROR]"},
                },
                {
                    name: "Contact",
                    type: "Link",
                    text: {en: "Contact", nl: "Contact"},
                    url: {en: "https://example.com/team", nl: "https://example.com/team"},
                },
            ],
        },
    ];

    render(<InfoCards cards={cards} instanceId="project-1" />);
    fireEvent.click(screen.getByText("Team"));
    expect(screen.getByText("Directory [TEMPLATE ERROR]").closest("a")).toBeNull();
    const contact = screen.getByRole("link", {name: "example.com/team"});
    expect(contact.getAttribute("href")).toBe("https://example.com/team");
    expect(contact.getAttribute("target")).toBe("_blank");
});

it("renders configured cards in order and expands compact user fields", () => {
    const cards: InfoCard[] = [
        {
            name: "Student",
            type: "User",
            title: {en: "Student", nl: "Student"},
            user: {displayName: "Ada Student", picture: null},
            fields: ["Email", "Number", "Programme", "Cohort"].map((title) => ({
                title: {en: title, nl: title},
                value: title,
                href: null,
                icon: null,
            })),
            emptyText: null,
        },
        {
            name: "Links",
            type: "Links",
            title: {en: "Useful links", nl: "Links"},
            items: [
                {
                    name: "Handbook",
                    type: "Link",
                    text: {en: "Handbook", nl: "Handboek"},
                    url: {en: "https://example.com", nl: "https://example.com"},
                },
            ],
        },
        {
            name: "Notice",
            type: "Text",
            title: {en: "Notice", nl: "Melding"},
            content: {en: "**Maintenance** Friday", nl: "**Onderhoud** vrijdag"},
        },
    ];

    render(<InfoCards cards={cards} instanceId="project-1" />);

    expect(screen.getAllByRole("heading").map((heading) => heading.textContent)).toEqual([
        "Ada Student",
        "Useful links",
        "Notice",
    ]);
    expect(screen.queryByText("Cohort")).toBeNull();
    expect(screen.getByRole("link", {name: "Handbook"}).hasAttribute("download")).toBe(false);
    fireEvent.click(screen.getByText("Show all"));
    expect(screen.getByText("Cohort")).toBeTruthy();
    expect(screen.getByText("Maintenance")).toBeTruthy();
});

it("shows the link count without brackets before and after expanding", () => {
    const card: InfoCard = {
        name: "Links",
        type: "Links",
        title: {en: "Useful links", nl: "Links"},
        items: ["One", "Two", "Three", "Four", "Five"].map((name) => ({
            name,
            type: "Link" as const,
            text: {en: name, nl: name},
            url: {en: "https://example.com", nl: "https://example.com"},
        })),
    };
    render(<InfoCards cards={[card]} instanceId="project-1" />);

    const heading = screen.getByRole("heading");
    expect(heading).toHaveAccessibleName("5x Useful links");
    expect(screen.queryByText("Five")).toBeNull();
    fireEvent.click(screen.getByText("Show all"));
    expect(screen.getByText("Five")).toBeVisible();
    expect(heading).toHaveAccessibleName("5x Useful links");
    fireEvent.click(screen.getByText("Show less"));
    expect(screen.queryByText("Five")).toBeNull();
});

it("keeps the introduction visible and toggles each Markdown block independently", () => {
    const cards: InfoCard[] = [
        {
            name: "Schedule",
            type: "Text",
            title: {en: "Overall schedule", nl: "Globale tijdsplanning"},
            elements: [
                {text: {en: "Introduction", nl: "Introductie"}},
                {
                    text: {en: "**Week 1**", nl: "**Week 1**"},
                    collapsible: {
                        expand: {en: "Show schedule", nl: "Toon planning"},
                        collapse: {en: "Hide schedule", nl: "Verberg planning"},
                    },
                },
                {
                    text: {en: "Details", nl: "Details"},
                    collapsible: {
                        expand: {en: "Show details", nl: "Toon details"},
                        collapse: {en: "Hide details", nl: "Verberg details"},
                    },
                },
            ],
        },
    ];
    render(<InfoCards cards={cards} instanceId="project-1" />);

    const toggle = screen.getByRole("button", {name: "Show schedule", expanded: false});
    expect(screen.getByText("Introduction")).toBeVisible();
    expect(screen.queryByText("Week 1")).toBeNull();
    fireEvent.click(toggle);
    expect(toggle).toHaveAccessibleName("Hide schedule");
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    const week = screen.getByText("Week 1");
    expect(week.tagName).toBe("STRONG");
    expect(toggle.compareDocumentPosition(week)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);

    fireEvent.click(screen.getByRole("button", {name: "Show details"}));
    fireEvent.click(toggle);
    expect(screen.queryByText("Week 1")).toBeNull();
    expect(screen.getByText("Details")).toBeVisible();
    expect(screen.getByText("Introduction")).toBeVisible();
});

it("leaves Progress and Messages cards to the main column", () => {
    const cards: InfoCard[] = [
        {name: "Progress", type: "Progress", title: {en: "Progress", nl: "Voortgang"}},
        {
            name: "Messages",
            type: "Messages",
            title: {en: "Review notes", nl: "Beoordelingsnotities"},
        },
        {
            name: "Notice",
            type: "Text",
            title: {en: "Notice", nl: "Melding"},
            content: {en: "Some content", nl: "Wat inhoud"},
        },
    ];

    render(<InfoCards cards={cards} instanceId="project-1" />);

    expect(screen.queryByText("Progress")).toBeNull();
    expect(screen.queryByText("Review notes")).toBeNull();
    expect(screen.getAllByRole("heading").map((heading) => heading.textContent)).toEqual([
        "Notice",
    ]);
});

it("renders a skeleton loader when isLoading is true, regardless of cards", () => {
    const cards: InfoCard[] = [
        {name: "Progress", type: "Progress", title: {en: "Progress", nl: "Voortgang"}},
    ];
    const {container} = render(<InfoCards cards={cards} instanceId="project-1" isLoading />);

    expect(container.querySelectorAll("[class*='animate-pulse']").length).toBeGreaterThan(0);
    expect(screen.queryByRole("heading")).toBeNull();
});
