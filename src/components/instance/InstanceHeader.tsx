import {useState} from "react";

import {Button} from "@uva-fnwi/datanose-ui";

import {ActionModal} from "~/components/instance/ActionModal";
import {FormPreviewButton} from "~/components/instance/FormPreviewButton";
import {InstanceHeaderDescription} from "~/components/instance/InstanceHeaderDescription.tsx";
import {PageHeader} from "~/components/PageHeader";
import {useExportInstancePdf} from "~/hooks/useExportInstancePdf.ts";
import {type LocalString, useTranslate} from "~/hooks/useTranslate";
import type {PreviewableForm} from "~/store/api/types/formPreviews";
import type {Action, WorkflowInstance} from "~/store/api/types/instances";
import {useAppSelector} from "~/store/store";
import {actionIntentToButtonProps} from "~/utils/actionIntentToButtonProps";
import {resolveInstanceDisplayTitle} from "~/utils/resolveInstanceDisplayTitle.ts";

interface InstanceHeaderProps {
    /** Resolved dossier title from the API (preferred for Subject / IB&P). */
    instanceTitle?: string | null;
    courseName?: LocalString | string | null;
    instanceId?: string;
    parentId?: string | null;
    pinnedActions?: Action[];
    /** When set, show document version lines under highlighted fields (YAML `documentVersions`). */
    documentDossierInstance?: WorkflowInstance;
    /** Full instance for export action in the header (IB&P and others with PDF export). */
    instance?: WorkflowInstance;
    previewableForms?: PreviewableForm[];
    isLoading: boolean;
}

export function InstanceHeader({
    instanceTitle,
    courseName,
    instanceId,
    parentId,
    pinnedActions = [],
    documentDossierInstance,
    instance,
    previewableForms = [],
    isLoading,
}: InstanceHeaderProps) {
    const {t, l} = useTranslate("workflow");
    const {
        enabled: canExportPdf,
        isLoading: exportLoading,
        exportPdfFile,
    } = useExportInstancePdf(instance);
    const [activeActionId, setActiveActionId] = useState<string | null>(null);
    const activeAction = pinnedActions.find((action) => action.id === activeActionId) ?? null;
    const homePath = useAppSelector((state) => state.homeNavigation.homePath);

    const displayTitle = resolveInstanceDisplayTitle({
        instanceTitle,
        courseName,
        workflowDefinition: instance?.workflowDefinition,
        t,
        l,
    });

    const backTo = parentId ? `/instance/${parentId}` : homePath;
    const backLabel = parentId
        ? t("instance.parent")
        : homePath === "/"
          ? t("home")
          : t("admin_data.back_to_overview");

    return (
        <>
            <PageHeader
                title={displayTitle}
                backLabel={backLabel}
                backTo={backTo}
                isLoading={isLoading}
                actions={
                    instanceId &&
                    (pinnedActions.length > 0 || canExportPdf || previewableForms.length > 0) && (
                        <div className="flex flex-wrap gap-2">
                            {pinnedActions.map((action) => (
                                <Button
                                    key={action.id}
                                    {...actionIntentToButtonProps(action.intent)}
                                    onClick={() => setActiveActionId(action.id)}
                                >
                                    {l(action.title)}
                                </Button>
                            ))}
                            {canExportPdf && (
                                <Button
                                    intent="secondary"
                                    onClick={exportPdfFile}
                                    disabled={exportLoading}
                                >
                                    {t("instance.export.pdf")}
                                </Button>
                            )}
                            {!isLoading && (
                                <FormPreviewButton
                                    instanceId={instanceId}
                                    forms={previewableForms}
                                />
                            )}
                        </div>
                    )
                }
                description={
                    <InstanceHeaderDescription
                        instanceId={instanceId}
                        documentDossierInstance={documentDossierInstance}
                    />
                }
            />
            {instanceId && activeAction && (
                <ActionModal
                    key={activeAction.id}
                    instanceId={instanceId}
                    action={activeAction}
                    onClose={() => setActiveActionId(null)}
                />
            )}
        </>
    );
}
