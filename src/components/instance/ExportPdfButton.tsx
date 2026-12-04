import {useTranslation} from "react-i18next";

import {Button, Card, Heading, Text, useToast} from "@uva-fnwi/datanose-ui";

import {useTranslate} from "~/hooks/useTranslate";
import {pdfEndpoints} from "~/store/api/pdfApi";
import type {WorkflowInstance} from "~/store/api/types/instances";
import {canExportInstancePdf} from "~/utils/exportPdf.ts";

type Props = {
    instance: WorkflowInstance;
};

export function ExportPdfButton({instance}: Props) {
    const {t} = useTranslate("workflow");
    const {i18n} = useTranslation();
    const toast = useToast();
    const [exportPdf, {isLoading}] = pdfEndpoints.exportInstancePdf.useMutation();

    if (!canExportInstancePdf(instance)) {
        return null;
    }

    const handleExport = async () => {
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

    return (
        <Card>
            <Heading as="h2" size="sm" className="font-semibold">
                {t("instance.export.title")}
            </Heading>
            <Text className="text-muted-foreground mt-2 text-sm">
                {t("instance.export.description")}
            </Text>
            <Button className="mt-3" onClick={handleExport} isDisabled={isLoading}>
                {t("instance.export.pdf")}
            </Button>
        </Card>
    );
}
