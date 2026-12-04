import {renderHook} from "@testing-library/react";
import {describe, expect, it, vi} from "vitest";

import {usePersonalPageCopy} from "../usePersonalPageCopy";

const {getSettings} = vi.hoisted(() => ({
    getSettings: vi.fn(),
}));

vi.mock("~/store/api/settingsApi", () => ({
    useGetSettingsQuery: () => getSettings(),
}));

vi.mock("~/hooks/useTranslate", () => ({
    useTranslate: (namespace?: string) => ({
        t: (key: string) =>
            namespace === "screens" && key === "columns.title"
                ? "Title"
                : namespace === "screens" && key === "title"
                  ? "Theses"
                  : key,
        l: (value?: {en?: string}) => value?.en ?? "",
    }),
}));

describe("usePersonalPageCopy", () => {
    it("uses configured personal-page copy when provided", () => {
        getSettings.mockReturnValue({data: undefined});

        const {result} = renderHook(() =>
            usePersonalPageCopy({
                title: {en: "My dossiers", nl: "Mijn dossiers"},
                primaryColumn: {en: "Subject", nl: "Onderwerp"},
            }),
        );

        expect(result.current).toEqual({
            title: "My dossiers",
            primaryColumn: "Subject",
        });
    });

    it("prefers settings over locale fallbacks", () => {
        getSettings.mockReturnValue({
            data: {
                ui: {
                    personalPage: {
                        title: {en: "My work", nl: "Mijn werk"},
                        primaryColumn: {en: "Dossier", nl: "Dossier"},
                    },
                },
            },
        });

        const {result} = renderHook(() => usePersonalPageCopy());

        expect(result.current).toEqual({
            title: "My work",
            primaryColumn: "Dossier",
        });
    });

    it("falls back to generic locale copy when settings are absent", () => {
        getSettings.mockReturnValue({data: undefined});

        const {result} = renderHook(() => usePersonalPageCopy());

        expect(result.current).toEqual({
            title: "Theses",
            primaryColumn: "Title",
        });
    });
});
