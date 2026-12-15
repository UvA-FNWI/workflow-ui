import {baseApi} from "./baseApi";

export type PdfExportResult = {
    blob: Blob;
    filename: string;
};

export function filenameFromContentDisposition(header: string | null): string | null {
    if (!header) {
        return null;
    }

    const utf8Match = header.match(/filename\*=UTF-8''([^;]+)/i);
    if (utf8Match?.[1]) {
        try {
            return decodeURIComponent(utf8Match[1]);
        } catch {
            return utf8Match[1];
        }
    }

    const quotedMatch = header.match(/filename="([^"]+)"/i);
    if (quotedMatch?.[1]) {
        return quotedMatch[1];
    }

    const plainMatch = header.match(/filename=([^;]+)/i);
    if (plainMatch?.[1]) {
        return plainMatch[1].trim();
    }

    return null;
}

export type PdfLanguage = "En" | "Nl";

export const pdfApi = baseApi.injectEndpoints({
    endpoints: (builder) => ({
        exportInstancePdf: builder.mutation<
            PdfExportResult,
            {instanceId: string; language: PdfLanguage}
        >({
            query: ({instanceId, language}) => ({
                url: `/Pdf/${instanceId}/Document`,
                params: {language},
                responseHandler: async (response: Response) => {
                    const blob = await response.blob();
                    const filename =
                        filenameFromContentDisposition(
                            response.headers.get("Content-Disposition"),
                        ) ?? "export.pdf";
                    return {blob, filename};
                },
            }),
        }),
    }),
});

export const {endpoints: pdfEndpoints} = pdfApi;
