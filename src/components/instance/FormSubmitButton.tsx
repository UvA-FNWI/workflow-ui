import {useState} from "react";

import type {FetchBaseQueryError} from "@reduxjs/toolkit/query";
import {Button, Modal, useToast} from "@uva-fnwi/datanose-ui";

import {MarkdownRenderer} from "~/components/MarkdownRenderer.tsx";
import {useTranslate} from "~/hooks/useTranslate.ts";
import {submissionsEndpoints} from "~/store/api/submissionsApi.ts";
import type {SubmitSubmissionResult} from "~/store/api/types/returnTypes.ts";
import type {Submission} from "~/store/api/types/submissions.ts";
import {getApiErrorMessage} from "~/utils/apiErrorMessage.ts";

type Props = {
    instanceId: string;
    submission: Submission;
    onSubmit: () => void;
    disabled?: boolean;
    size?: "small" | "medium" | "large";
};

export const FormSubmitButton = ({
    instanceId,
    submission,
    onSubmit,
    disabled,
    size = "medium",
}: Props) => {
    const {t, l} = useTranslate("workflow");
    const toast = useToast();

    const [submitSubmission, {isLoading}] = submissionsEndpoints.submitSubmission.useMutation();
    const [isModalOpen, setIsModalOpen] = useState(false);

    const hasConfirmationModal = !!submission.form.confirmation;

    const handleSubmit = async () => {
        const res = await submitSubmission({
            instanceId,
            submissionId: submission.id,
        });
        const fetchError = res.error as FetchBaseQueryError | undefined;
        const errorResult = fetchError?.data as SubmitSubmissionResult | undefined;
        if (errorResult?.validationErrors?.length) {
            // TODO: validation (DN-3424)
            toast.error(getApiErrorMessage(fetchError, t("action_failed"), l));
            return;
        }
        if (res.error) {
            toast.error(getApiErrorMessage(fetchError, t("action_failed"), l));
            return;
        }
        onSubmit();
    };

    const handleClick = () => {
        if (hasConfirmationModal) {
            setIsModalOpen(true);
        } else {
            void handleSubmit();
        }
    };

    return (
        <>
            <Button
                intent="primary"
                variant="destructive"
                size={size}
                disabled={disabled}
                isLoading={isLoading}
                onClick={handleClick}
            >
                {hasConfirmationModal ? t("review_and_submit") : t("submit")}
            </Button>

            {hasConfirmationModal && (
                <Modal isOpen={isModalOpen} onOpenChange={setIsModalOpen}>
                    <Modal.Header>{l(submission.form.confirmation!.title)}</Modal.Header>
                    <Modal.Body>
                        <div className="flex flex-col gap-2">
                            <MarkdownRenderer>
                                {l(submission.form.confirmation!.text)}
                            </MarkdownRenderer>
                        </div>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button
                            intent="primary"
                            variant="destructive"
                            size="large"
                            isLoading={isLoading}
                            onClick={handleSubmit}
                        >
                            {t("confirm", {ns: "common"})}
                        </Button>
                        <Button
                            intent="secondary"
                            variant="destructive"
                            size="large"
                            onClick={() => setIsModalOpen(false)}
                        >
                            {t("cancel", {ns: "common"})}
                        </Button>
                    </Modal.Footer>
                </Modal>
            )}
        </>
    );
};
