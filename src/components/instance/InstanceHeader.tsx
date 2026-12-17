import {useState} from "react";

import {Button} from "@uva-fnwi/datanose-ui";

import {ActionModal} from "~/components/instance/ActionModal";
import {FormPreviewButton} from "~/components/instance/FormPreviewButton";
import {HighlightedFields} from "~/components/instance/HighlightedFields.tsx";
import {PageHeader} from "~/components/PageHeader";
import {type LocalString, useTranslate} from "~/hooks/useTranslate";
import type {PreviewableForm} from "~/store/api/types/formPreviews";
import type {Action} from "~/store/api/types/instances";
import {useAppSelector} from "~/store/store";
import {actionIntentToButtonProps} from "~/utils/actionIntentToButtonProps";

interface InstanceHeaderProps {
    courseName?: LocalString | string | null;
    instanceId?: string;
    parentId?: string | null;
    pinnedActions?: Action[];
    previewableForms?: PreviewableForm[];
    previewLanguage?: string;
    isLoading: boolean;
}

export function InstanceHeader({
    courseName,
    instanceId,
    parentId,
    pinnedActions = [],
    previewableForms = [],
    previewLanguage,
    isLoading,
}: InstanceHeaderProps) {
    const {t, l} = useTranslate("workflow");
    const [activeActionId, setActiveActionId] = useState<string | null>(null);
    const activeAction = pinnedActions.find((action) => action.id === activeActionId) ?? null;
    const homePath = useAppSelector((state) => state.homeNavigation.homePath);

    const displayTitle =
        (typeof courseName === "string" ? courseName : l(courseName)) ||
        t("instance.workflowInstance");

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
                    (pinnedActions.length > 0 || previewableForms.length > 0) && (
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
                            {!isLoading && (
                                <FormPreviewButton
                                    instanceId={instanceId}
                                    forms={previewableForms}
                                    language={previewLanguage}
                                />
                            )}
                        </div>
                    )
                }
                description={<HighlightedFields instanceId={instanceId} />}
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
