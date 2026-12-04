import {render, screen} from "@testing-library/react";
import {afterEach, describe, expect, it, vi} from "vitest";

import {HighlightedFields} from "../HighlightedFields";

const {getInstance} = vi.hoisted(() => ({
    getInstance: vi.fn(),
}));

vi.mock("~/hooks/useTranslate", () => ({
    useTranslate: () => ({
        l: (value?: {en?: string} | string) =>
            typeof value === "string" ? value : (value?.en ?? ""),
    }),
}));

vi.mock("~/store/api/instancesApi", () => ({
    instancesEndpoints: {
        getInstance: {useQuery: (...args: unknown[]) => getInstance(...args)},
    },
}));

afterEach(() => {
    vi.clearAllMocks();
});

describe("HighlightedFields", () => {
    it("omits empty highlighted values and separators", () => {
        getInstance.mockReturnValue({
            data: {
                fields: [
                    {
                        key: "Institution",
                        title: {en: "Institution"},
                        value: "",
                        isHighlighted: true,
                        order: 1,
                    },
                    {
                        key: "Unit",
                        title: {en: "Unit"},
                        value: "FNWI",
                        isHighlighted: true,
                        order: 2,
                    },
                    {
                        key: "Status",
                        title: {en: "Status"},
                        value: "Active",
                        isHighlighted: true,
                        order: 3,
                    },
                ],
            },
            isLoading: false,
        });

        render(<HighlightedFields instanceId="fa-1" />);

        expect(screen.getByText("Unit: FNWI | Status: Active")).toBeInTheDocument();
        expect(screen.queryByText(/Institution:/)).toBeNull();
    });
});
