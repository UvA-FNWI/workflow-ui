import {Button, Card, Heading, Text} from "@uva-fnwi/datanose-ui";

import {useExportInstancePdf} from "~/hooks/useExportInstancePdf.ts";
import {useTranslate} from "~/hooks/useTranslate";
import type {WorkflowInstance} from "~/store/api/types/instances";

type Props = {
    instance: WorkflowInstance;
};

export function ExportPdfButton({instance}: Props) {
    const {t} = useTranslate("workflow");
    const {enabled, isLoading, exportPdfFile} = useExportInstancePdf(instance);

    if (!enabled) {
        return null;
    }

    return (
        <Card>
            <Heading as="h2" size="sm" className="font-semibold">
                {t("instance.export.title")}
            </Heading>
            <Text className="text-muted-foreground mt-2 text-sm">
                {t("instance.export.description")}
            </Text>
            <Button intent="primary" className="mt-3" onClick={exportPdfFile} disabled={isLoading}>
                {t("instance.export.pdf")}
            </Button>
        </Card>
    );
}
