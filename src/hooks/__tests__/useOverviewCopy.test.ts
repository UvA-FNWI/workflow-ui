import {renderHook} from "@testing-library/react";
import {describe, expect, it, vi} from "vitest";

import {useOverviewCopy} from "../useOverviewCopy";

vi.mock("~/hooks/useTranslate", () => ({
    useTranslate: () => ({
        t: (key: string) =>
            ({
                "overview.page_title": "Overview",
                "overview.hub_title": "Registers",
                "overview.no_access": "No access",
                "overview.coordinator_view": "Coordinator view",
                "overview.personal_view": "Personal view",
            })[key] ?? key,
        l: (value?: {en?: string}) => value?.en ?? "",
    }),
}));

describe("useOverviewCopy", () => {
    it("uses configured overview copy when provided", () => {
        const {result} = renderHook(() =>
            useOverviewCopy({
                overview: {
                    pageTitle: {en: "Hub", nl: "Hub"},
                    title: {en: "Security registers", nl: "Security registers"},
                    subtitle: {en: "Pick one", nl: "Pick one"},
                    noAccess: {en: "Nothing here", nl: "Nothing here"},
                    coordinatorTab: {en: "All registers", nl: "All registers"},
                    personalTab: {en: "My work", nl: "My work"},
                },
            }),
        );

        expect(result.current).toEqual({
            pageTitle: "Hub",
            title: "Security registers",
            subtitle: "Pick one",
            noAccess: "Nothing here",
            coordinatorTab: "All registers",
            personalTab: "My work",
        });
    });

    it("falls back to generic workflow copy when settings are absent", () => {
        const {result} = renderHook(() => useOverviewCopy());

        expect(result.current).toEqual({
            pageTitle: "Overview",
            title: "Registers",
            subtitle: undefined,
            noAccess: "No access",
            coordinatorTab: "Coordinator view",
            personalTab: "Personal view",
        });
    });

    it("omits subtitle when Settings.yaml has no overview.subtitle", () => {
        const {result} = renderHook(() =>
            useOverviewCopy({
                overview: {
                    title: {en: "Courses", nl: "Courses"},
                },
            }),
        );

        expect(result.current.subtitle).toBeUndefined();
        expect(result.current.title).toBe("Courses");
    });

    it("uses personalPage title for the personal tab when personalTab is unset", () => {
        const {result} = renderHook(() =>
            useOverviewCopy({
                personalPage: {
                    title: {en: "My dossiers", nl: "Mijn dossiers"},
                },
            }),
        );

        expect(result.current.personalTab).toBe("My dossiers");
    });
});
