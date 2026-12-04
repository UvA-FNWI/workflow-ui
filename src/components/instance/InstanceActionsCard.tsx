import {useState} from "react";

import {useTranslation} from "react-i18next";

import {Button, Card, Heading, Separator, useToast} from "@uva-fnwi/datanose-ui";

import {ActionModal} from "~/components/instance/ActionModal.tsx";
import {DocumentVersionsPanel} from "~/components/instance/DocumentVersionsPanel.tsx";
import {useTranslate} from "~/hooks/useTranslate.ts";
import {pdfEndpoints} from "~/store/api/pdfApi.ts";
import type {Action, WorkflowInstance} from "~/store/api/types/instances.ts";
import {actionIntentToButtonProps} from "~/utils/actionIntentToButtonProps.ts";
import {
    applicationShowsDocumentRegister,
    isApplicationWorkflow,
} from "~/utils/applicationContentSteps.ts";
import {collectReleasedDocumentVersions} from "~/utils/documentVersions.ts";
import {canExportInstancePdf} from "~/utils/exportPdf.ts";

type Props = {
    instance: WorkflowInstance;
};

export function InstanceActionsCard({instance}: Props) {
    const {t, l} = useTranslate("workflow");
    const {i18n} = useTranslation();
    const toast = useToast();
    const [exportPdf, {isLoading: exportLoading}] = pdfEndpoints.exportInstancePdf.useMutation();
    const [activeAction, setActiveAction] = useState<Action | null>(null);

    const pinnedActions = isApplicationWorkflow(instance) ? instance.pinnedActions : [];
    const showExport = canExportInstancePdf(instance);
    const showRegister = applicationShowsDocumentRegister(instance);
    const releases = collectReleasedDocumentVersions(instance);
    const registerForceShow = showRegister && releases.length === 0;

    if (pinnedActions.length === 0 && !showExport && !showRegister) {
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
        <>
            <Card>
                <Heading as="h2" size="sm" className="font-semibold">
                    {t("instance.actions.title")}
                </Heading>
                {(pinnedActions.length > 0 || showExport) && (
                    <div className="mt-4 flex flex-col gap-3">
                        {pinnedActions.map((action) => (
                            <Button
                                key={action.id}
                                className="w-full justify-center"
                                onClick={() => setActiveAction(action)}
                                {...actionIntentToButtonProps(action.intent)}
                            >
                                {l(action.title)}
                            </Button>
                        ))}
                        {showExport && (
                            <Button
                                className="w-full justify-center"
                                intent="secondary"
                                onClick={handleExport}
                                isDisabled={exportLoading}
                            >
                                {t("instance.export.pdf")}
                            </Button>
                        )}
                    </div>
                )}
                {showRegister && (pinnedActions.length > 0 || showExport) && (
                    <Separator className="my-4" />
                )}
                {showRegister && (
                    <DocumentVersionsPanel
                        instance={instance}
                        compact
                        forceShow={registerForceShow}
                    />
                )}
            </Card>
            {activeAction && (
                <ActionModal
                    key={activeAction.id}
                    instanceId={instance.id}
                    action={activeAction}
                    onClose={() => setActiveAction(null)}
                />
            )}
        </>
    );
}
