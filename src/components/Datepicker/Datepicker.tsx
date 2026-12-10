import {
    DatePicker as UIDatePicker,
    DateRangePicker as UIDateRangePicker,
} from "@uva-fnwi/datanose-ui";
import type {DatePickerProps, DateRangePickerProps} from "@uva-fnwi/datanose-ui";

import {useTranslate} from "~/hooks/useTranslate";

/**
 * Locale-aware DatePicker wrapper that automatically syncs with i18n language
 */
export const DatePicker = (props: Omit<DatePickerProps, "locale">) => {
    const {language} = useTranslate();

    const locale = language === "nl" ? "nl-NL" : "en-GB";

    return <UIDatePicker {...props} locale={locale} />;
};

/**
 * Locale-aware DateRangePicker wrapper that automatically syncs with i18n language
 */
export const DateRangePicker = (props: Omit<DateRangePickerProps, "locale">) => {
    const {language} = useTranslate();

    const locale = language === "nl" ? "nl-NL" : "en-GB";

    return <UIDateRangePicker {...props} locale={locale} />;
};

/**
 * Locale-aware DateRangePicker with time wrapper that automatically syncs with i18n language
 */
export const DateTimePicker = (props: Omit<DatePickerProps, "locale">) => {
    const {language} = useTranslate();

    const locale = language === "nl" ? "nl-NL" : "en-GB";

    return <UIDatePicker {...props} locale={locale} granularity="minute" />;
};
