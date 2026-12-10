import {useContext} from "react";

import {useTranslation} from "react-i18next";

import {TranslationLanguageContext} from "./translationLanguage";

export interface LocalString {
    en: string;
    nl: string;
}

export type UseTranslationParams = Parameters<typeof useTranslation>;

export const useTranslate = (
    namespace?: UseTranslationParams[0],
    options?: UseTranslationParams[1],
) => {
    const scopedLanguage = useContext(TranslationLanguageContext);
    const lng = options?.lng ?? scopedLanguage;
    const {t, i18n} = useTranslation(namespace, lng ? {...options, lng} : options);
    const language = lng ?? i18n.language;

    return {
        t,
        l: (localString?: LocalString | null) =>
            language === "nl" ? localString?.nl : localString?.en,
        i18n,
        language,
    };
};
