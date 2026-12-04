import {Button, Modal, Text} from "@uva-fnwi/datanose-ui";

import {FormModal} from "~/components/instance/FormModal.tsx";
import {useTranslate} from "~/hooks/useTranslate";
import {useVersionedNavigate} from "~/hooks/useVersionedNavigate";
import {actionsEndpoints} from "~/store/api/actionsApi.ts";
import {instancesEndpoints} from "~/store/api/instancesApi.ts";
import type {Action} from "~/store/api/types/instances";
import {actionIntentToButtonProps} from "~/utils/actionIntentToButtonProps";

type Props = {
    instanceId: string;
    action: Action;
    onClose: () => void;
    previousVersion?: number;
};

export function ActionModal({instanceId, action, onClose, previousVersion}: Props) {
    const {t, l} = useTranslate(["workflow", "common"]);
    const navigate = useVersionedNavigate();
    const [executeAction, {isLoading: isExecuting, isError: executeFailed}] =
        actionsEndpoints.executeAction.useMutation();
    const [createInstance, {isLoading: isCreating, isError: createFailed}] =
        instancesEndpoints.createInstance.useMutation();

    if (action.type === "SubmitForm") {
        return (
            <FormModal
                onClose={onClose}
                instanceId={instanceId}
                submissionId={action.form ?? ""}
                previousVersion={previousVersion}
            />
        );
    }

    const isError = action.type === "CreateInstance" ? createFailed : executeFailed;
    const isLoading = action.type === "CreateInstance" ? isCreating : isExecuting;

    return (
        <Modal
            isOpen
            aria-label={l(action.title)}
            onOpenChange={(open) => {
                if (!open) onClose();
            }}
        >
            <Modal.Header className="pb-0">{l(action.title)}</Modal.Header>
            <Modal.Body className="mt-2">
                <p>{t("are_you_sure")}</p>
                {isError && (
                    <Text role="alert" intent="error">
                        {t("action_failed")}
                    </Text>
                )}
            </Modal.Body>
            <Modal.Footer>
                <Button
                    {...actionIntentToButtonProps(action.intent)}
                    isLoading={isLoading}
                    onClick={async () => {
                        if (action.type === "CreateInstance") {
                            if (!action.targetWorkflowDefinition) return;
                            const result = await createInstance({
                                workflowDefinition: action.targetWorkflowDefinition,
                                parentId: instanceId,
                            });
                            if (!result.error && result.data) {
                                navigate(`/instance/${result.data.id}`);
                            }
                            if (!result.error) onClose();
                            return;
                        }
                        const result = await executeAction({
                            instanceId,
                            name: action.name,
                            type: action.type,
                        });
                        if (result.error) return;
                        const payload = result.data;
                        if (payload?.createdInstance) {
                            navigate(`/instance/${payload.createdInstance.id}`);
                        }
                        onClose();
                    }}
                >
                    {t("common:confirm")}
                </Button>
                <Button intent="secondary" onClick={onClose}>
                    {t("common:cancel")}
                </Button>
            </Modal.Footer>
        </Modal>
    );
}
