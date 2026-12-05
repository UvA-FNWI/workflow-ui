import {useTranslation} from "react-i18next";

import {useToast} from "@uva-fnwi/datanose-ui";

import {useTranslate} from "~/hooks/useTranslate.ts";
import {pdfEndpoints} from "~/store/api/pdfApi.ts";
import type {WorkflowInstance} from "~/store/api/types/instances.ts";
import {canExportInstancePdf} from "~/utils/exportPdf.ts";

export function useExportInstancePdf(instance: WorkflowInstance | undefined) {
    const {t} = useTranslate("workflow");
    const {i18n} = useTranslation();
    const toast = useToast();
    const [exportPdf, {isLoading}] = pdfEndpoints.exportInstancePdf.useMutation();

    const enabled = instance != null && canExportInstancePdf(instance);

    const exportPdfFile = async () => {
        if (!instance) return;
        const language = i18n.language.startsWith("nl") ? "Nl" : "En";
        try {
            const {blob, filename} = await exportPdf({instanceId: instance.id, language}).unwrap();
            const url = URL.createObjectURL(blob);
            const anchor = document.createElement("a");
            anchor.href = url;
            anchor.download = filename;
            anchor.click();
            URL.revokeObjectURL(url);
        } catch (error: unknown) {
            const status =
                error &&
                typeof error === "object" &&
                "status" in error &&
                typeof (error as {status: unknown}).status === "number"
                    ? (error as {status: number}).status
                    : undefined;
            if (status === 403) {
                toast.error(t("instance.export.pdf_forbidden"));
            } else {
                toast.error(t("instance.export.pdf_error"));
            }
        }
    };

    return {enabled, isLoading, exportPdfFile};
}
