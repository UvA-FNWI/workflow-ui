import {render, screen} from "@testing-library/react";
import {describe, expect, it, vi} from "vitest";

import {ParentSubjectCard} from "../ParentSubjectCard";

const {getInstance} = vi.hoisted(() => ({
    getInstance: vi.fn(),
}));

vi.mock("~/hooks/useTranslate", () => ({
    useTranslate: () => ({
        t: (key: string) => key,
        l: (value?: {en?: string}) => value?.en ?? "",
    }),
}));

vi.mock("~/components/VersionedLink", () => ({
    VersionedLink: ({to, children}: {to: string; children: string}) => <a href={to}>{children}</a>,
}));

vi.mock("~/store/api/instancesApi", () => ({
    instancesEndpoints: {
        getInstance: {
            useQuery: (...args: unknown[]) => getInstance(...args),
        },
    },
}));

describe("ParentSubjectCard", () => {
    it("links back to the parent instance by title", () => {
        getInstance.mockReturnValue({
            data: {
                title: "Parent workflow",
                workflowDefinition: {title: {en: "Definition", nl: "Definitie"}},
            },
            isLoading: false,
        });

        render(<ParentSubjectCard parentId="parent-1" />);

        expect(screen.getByText("instance.subject.title")).toBeTruthy();
        expect(screen.getByRole("link", {name: "Parent workflow"})).toHaveAttribute(
            "href",
            "/instance/parent-1",
        );
    });
});
