import type {FetchBaseQueryError} from "@reduxjs/toolkit/query";

import type {LocalString} from "~/hooks/useTranslate.ts";
import type {SubmitSubmissionResult} from "~/store/api/types/returnTypes.ts";

type ApiErrorBody = {
    message?: string;
    error?: string;
    validationErrors?: SubmitSubmissionResult["validationErrors"];
};

export function getApiErrorMessage(
    error: FetchBaseQueryError | undefined,
    fallback: string,
    l?: (value?: LocalString | null) => string | undefined,
): string {
    const data = error?.data as ApiErrorBody | undefined;
    if (data?.validationErrors?.length && l) {
        const question = data.validationErrors[0];
        return `${question.questionName}: ${l(question.validationMessage) ?? ""}`;
    }
    if (typeof data?.message === "string" && data.message.length > 0) {
        return data.message;
    }
    return fallback;
}
