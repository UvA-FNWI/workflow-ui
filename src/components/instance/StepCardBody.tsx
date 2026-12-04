import {useEffect} from "react";

import {Button, Heading, Icon, Text} from "@uva-fnwi/datanose-ui";

import {AssessmentOverview} from "~/components/AssessmentOverview/AssessmentOverview.tsx";
import {ActionModal} from "~/components/instance/ActionModal.tsx";
import {FormPage} from "~/components/instance/FormPage.tsx";
import {FormSummary} from "~/components/instance/FormSummary.tsx";
import {resolveInstanceMessageSettings} from "~/components/instance/instanceMessageSettings.ts";
import {
    type ContentState,
    getPreviousFormVersion,
    getStepHierarchy,
    hasVersionHistory,
} from "~/components/instance/resolveContentState.ts";
import {VersionHistory} from "~/components/instance/VersionHistory.tsx";
import {useTranslate} from "~/hooks/useTranslate.ts";
import type {Action, WorkflowInstance, WorkflowStep} from "~/store/api/types/instances.ts";
import type {Submission} from "~/store/api/types/submissions.ts";
import {setOpenForm} from "~/store/openFormSlice.ts";
import {useAppDispatch} from "~/store/store.ts";
import {actionIntentToButtonProps} from "~/utils/actionIntentToButtonProps.ts";
import {
    documentLabelForAssuranceStepVersion,
    mergeAssuranceStepVersionsForDisplay,
} from "~/utils/stepVersions.ts";
import {hasSubmissionContent} from "~/utils/submissionUtils.ts";

type Props = {
    step: WorkflowStep;
    showChildHistory?: boolean;
    instance: WorkflowInstance;
    actions: Action[];
    submissions: Submission[];
    contentState: ContentState;
    activeAction: Action | null;
    emptyStateMessage: string | null;
    setActiveAction: (action: Action | null) => void;
};

export const StepCardBody = ({
    step,
    showChildHistory = true,
    instance,
    actions,
    submissions,
    contentState,
    activeAction,
    emptyStateMessage,
    setActiveAction,
}: Props) => {
    const {t, l} = useTranslate("workflow");
    const dispatch = useAppDispatch();

    const inlineForm =
        activeAction?.type === "SubmitForm" && activeAction.formLayout !== "Modal"
            ? activeAction
            : null;
    const openFormId = inlineForm?.form;
    const messageUi = resolveInstanceMessageSettings(instance.workflowDefinition) ?? undefined;

    // Modal forms must not replace the step form registered for the admin helper.
    useEffect(() => {
        if (!openFormId) return;
        dispatch(setOpenForm({formId: openFormId, instanceId: instance.id}));
        return () => {
            dispatch(setOpenForm({formId: null, instanceId: instance.id}));
        };
    }, [openFormId, instance.id, dispatch]);

    const renderBackgroundContent = () => {
        switch (contentState.type) {
            case "empty":
                return emptyStateMessage ? (
                    <div className="pt-4">
                        <Text className="italic">{emptyStateMessage}</Text>
                    </div>
                ) : null;

            case "submissions": {
                const editingFormId = inlineForm?.form;
                const regular = editingFormId
                    ? contentState.regular.filter(
                          (submission) =>
                              submission.form.name !== editingFormId &&
                              submission.id !== editingFormId,
                      )
                    : contentState.regular;
                return (
                    <>
                        {regular.map((submission) => (
                            <div key={submission.id} className="flex flex-col gap-2">
                                <Heading
                                    as="h3"
                                    size="xs"
                                    className="py-4 pb-1 font-semibold text-red-brand"
                                >
                                    {l(submission.form.title)?.toUpperCase()}
                                </Heading>
                                <FormSummary
                                    instanceId={instance.id}
                                    submission={submission}
                                    messageUi={messageUi}
                                    allowInlineEdit={
                                        !actions.some(
                                            (action) =>
                                                action.type === "SubmitForm" &&
                                                action.form === submission.form.name,
                                        )
                                    }
                                />
                            </div>
                        ))}
                        {(contentState.assessments.length > 0 || step.resultsType !== "Normal") && (
                            <AssessmentOverview
                                instanceId={instance.id}
                                submissions={contentState.assessments}
                                combine={true}
                                step={step}
                                emptyMessage={emptyStateMessage}
                                messageUi={messageUi}
                            />
                        )}
                    </>
                );
            }
        }
    };

    const currentAttempt = step.versions?.current?.versionNumber;
    const currentDocumentLabel =
        currentAttempt != null
            ? documentLabelForAssuranceStepVersion(instance, currentAttempt)
            : undefined;
    const versionHeading =
        step.versions?.current && step.versions.history.length > 0 ? (
            <Heading fontType="heading" size="sm" as="h3" className="pt-4 font-semibold">
                {currentDocumentLabel
                    ? t("version_card.document_version", {label: currentDocumentLabel})
                    : t("version_card.version_nr", {
                          versionNumber: step.versions.current.versionNumber,
                      })}
            </Heading>
        ) : null;

    // Action buttons show when form is NOT open and actions exist
    const showActionButtons = !inlineForm && actions.length > 0;

    return (
        <>
            <div className="flex flex-col gap-4">
                {step.versions?.current?.submissions.some(hasSubmissionContent) && versionHeading}
                {/* Background content: submissions or empty */}
                {renderBackgroundContent()}

                {/* Form overlay: shown alongside submissions */}
                {inlineForm && (
                    <div className="py-4">
                        {versionHeading}
                        {actions.length > 1 && activeAction != null && (
                            <div className="flex justify-between gap-2">
                                <Text className="uppercase" intent="error" size="xl">
                                    {l(activeAction.title)}
                                </Text>
                                <Button
                                    intent="secondary"
                                    variant="default"
                                    onClick={() => setActiveAction(null)}
                                    className="mb-4"
                                    leftIcon={<Icon name="rotate-left-solid" color="current" />}
                                >
                                    {t("change_selection")}
                                </Button>
                            </div>
                        )}
                        <FormPage
                            key={inlineForm.form}
                            instanceId={instance.id}
                            submissionId={inlineForm.form ?? ""}
                            showMessages
                            messageUi={messageUi}
                            onClose={() => setActiveAction(null)}
                            previousVersion={getPreviousFormVersion(step, inlineForm.form)}
                        />
                    </div>
                )}

                {/* Action buttons */}
                {showActionButtons && (
                    <div className="flex flex-wrap gap-2 pt-2">
                        {actions.map((a) => (
                            <Button
                                key={a.id}
                                onClick={() => setActiveAction(a)}
                                {...actionIntentToButtonProps(a.intent)}
                            >
                                {l(a.title)}
                            </Button>
                        ))}
                    </div>
                )}

                {step.id !== "Review" && (
                    <VersionHistory
                        versions={mergeAssuranceStepVersionsForDisplay(instance, step)}
                        instanceId={instance.id}
                        defaultExpandFirst={!submissions.some(hasSubmissionContent)}
                        documentVersionForAttempt={(attempt) =>
                            documentLabelForAssuranceStepVersion(instance, attempt)
                        }
                    />
                )}
                {showChildHistory &&
                    getStepHierarchy(step)
                        .slice(1)
                        .filter(
                            (child) =>
                                child.versions?.current?.submissions.some(hasSubmissionContent) ||
                                hasVersionHistory(child),
                        )
                        .map((child) => (
                            <section key={child.id} className="pt-4">
                                <Heading as="h3" size="sm">
                                    {l(child.title)}
                                </Heading>
                                <VersionHistory
                                    versions={mergeAssuranceStepVersionsForDisplay(instance, child)}
                                    instanceId={instance.id}
                                    defaultExpandFirst={false}
                                    documentVersionForAttempt={(attempt) =>
                                        documentLabelForAssuranceStepVersion(instance, attempt)
                                    }
                                />
                            </section>
                        ))}
            </div>

            {activeAction && !inlineForm && (
                <ActionModal
                    key={activeAction.id}
                    action={activeAction}
                    onClose={() => setActiveAction(null)}
                    instanceId={instance.id}
                    previousVersion={getPreviousFormVersion(step, activeAction.form)}
                />
            )}
        </>
    );
};
