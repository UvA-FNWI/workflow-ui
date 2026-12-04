import {type ReactNode, useEffect, useId, useRef, useState} from "react";

import {
    Button,
    cn,
    Disclosure,
    Heading,
    Icon,
    Pill,
    type PillVariantProps,
    Text,
    Tooltip,
} from "@uva-fnwi/datanose-ui";
import i18n from "i18next";

import {ImportedStepCard} from "~/components/instance/ImportedStepCard";
import {
    getStepHierarchy,
    hasVersionHistory,
    resolveContentState,
} from "~/components/instance/resolveContentState.ts";
import {StepCardBody} from "~/components/instance/StepCardBody.tsx";
import {UndoControl} from "~/components/instance/UndoControl.tsx";
import {MarkdownRenderer} from "~/components/MarkdownRenderer.tsx";
import {useTranslate} from "~/hooks/useTranslate.ts";
import type {
    Action,
    StepHeaderStatus,
    WorkflowInstance,
    WorkflowStep,
} from "~/store/api/types/instances.ts";
import type {Submission} from "~/store/api/types/submissions.ts";
import {formatDateShort, formatDateShortWithRelevantTime} from "~/utils/formatDate.ts";
import {shouldOfferStepUndo} from "~/utils/undoPolicy.ts";

const HEADER_STATUS_VARIANT: Record<StepHeaderStatus["type"], PillVariantProps["variant"]> = {
    Info: "grey",
    Attention: "orange",
    Success: "green",
    Error: "red",
};

type Props = {
    step: WorkflowStep;
    instance: WorkflowInstance;
    nested?: boolean;
    sharedParticipants?: {displayName: string}[];
};

export const StepCard = (props: Props) =>
    props.step.importStatus ? <ImportedStepCard step={props.step} /> : <OwnedStepCard {...props} />;

const OwnedStepCard = ({step, instance, nested = false, sharedParticipants}: Props) => {
    const {t, l} = useTranslate("workflow");
    const cardRef = useRef<HTMLDivElement>(null);

    const childRows =
        !nested && step.childrenLayout === "CollapsibleRows" ? (step.children ?? []) : [];
    const showChildRows = childRows.length > 0;

    // Child rows own their content; combined cards include the whole hierarchy.
    const fullHierarchy = getStepHierarchy(step);
    const contentSteps = showChildRows ? [step] : fullHierarchy;
    const allStepIds = new Set(fullHierarchy.map((candidate) => candidate.id));
    const contentStepIds = showChildRows ? new Set([step.id]) : allStepIds;
    const actions = instance.actions.filter((action) =>
        action.steps.some((actionStepId) => contentStepIds.has(actionStepId)),
    );
    const submissions = showChildRows
        ? step.submissions.filter((s) => s.form.step === step.id)
        : step.submissions;

    const deadlineMessages = contentSteps.filter(
        (candidate) =>
            candidate.deadline?.message != null ||
            (candidate.deadline?.type === "Hard" && candidate.deadline.isPassed),
    );

    const isCurrentStep = allStepIds.has(instance.currentStep ?? "");
    const hasVisibleSubmission = submissions.length > 0 || contentSteps.some(hasVersionHistory);
    const hasRecordedSubmission =
        hasVisibleSubmission || contentSteps.some((candidate) => candidate.hasSubmission);
    const {activeAction, setActiveAction} = useStepActions(actions, {
        skipAutoOpen: hasRecordedSubmission,
    });
    const hasInlineForm =
        activeAction?.type === "SubmitForm" && activeAction.formLayout !== "Modal";
    let emptyStateMessage: string | null = null;
    if (!hasInlineForm && actions.length === 0) {
        if (!hasVisibleSubmission && contentSteps.some((candidate) => candidate.hasSubmission)) {
            emptyStateMessage = t("instance.unauthorized_submission");
        } else if (contentSteps.some((candidate) => candidate.expectsSubmission)) {
            emptyStateMessage = t("instance.empty_step");
        }
    }

    const hasStepContent =
        actions.length > 0 ||
        submissions.length > 0 ||
        step.versions?.current != null ||
        hasVersionHistory(step) ||
        step.resultsType !== "Normal" ||
        emptyStateMessage !== null;
    const hasBodyContent = deadlineMessages.length > 0 || hasStepContent || childRows.length > 0;
    const isContentless = step.isAvailable && !hasBodyContent;
    // Keep finished intake steps open (e.g. FunctionAssignment grant form) when standing steps follow.
    const defaultExpanded =
        hasBodyContent && (isCurrentStep || (Boolean(step.dateCompleted) && hasRecordedSubmission));
    const [isExpanded, setIsExpanded] = useState(defaultExpanded);

    const undoControl = step.undoCandidate &&
        shouldOfferStepUndo(instance.workflowDefinition.name, step.id, step.undoCandidate, l) && (
            <UndoControl
                candidate={step.undoCandidate}
                instanceId={instance.id}
                returnFocusRef={cardRef}
            />
        );

    return (
        <Disclosure
            isExpanded={isExpanded}
            onExpandedChange={setIsExpanded}
            ref={cardRef}
            role="group"
            aria-label={l(step.title)}
            tabIndex={-1}
            isDisabled={!step.isAvailable || !hasBodyContent}
            shadow={nested ? "none" : undefined}
            border={nested ? "none" : undefined}
            className={cn(
                nested && "rounded-none! border-b border-grey-300",
                isContentless && "cursor-default! opacity-100!",
            )}
        >
            <StepCardHeader
                step={step}
                nested={nested}
                hasBodyContent={hasBodyContent}
                isContentless={isContentless}
                submissions={submissions}
                currentStep={instance.currentStep}
                deadlinePassed={fullHierarchy.some((candidate) => candidate.deadline?.isPassed)}
                leading={
                    <>
                        {sharedParticipants && (
                            <SharedStepIndicator participants={sharedParticipants} />
                        )}
                        {undoControl}
                    </>
                }
            />
            {hasBodyContent && isExpanded && (
                <Disclosure.Content padding={nested ? "none" : undefined}>
                    {deadlineMessages.map((candidate) => (
                        <div key={candidate.id} className="pt-4">
                            <MarkdownRenderer>
                                {l(candidate.deadline?.message) || t("instance.deadline_passed")}
                            </MarkdownRenderer>
                        </div>
                    ))}
                    {hasStepContent && (
                        <StepCardBody
                            step={step}
                            showChildHistory={!showChildRows}
                            instance={instance}
                            actions={actions}
                            submissions={submissions}
                            contentState={resolveContentState(step, submissions)}
                            activeAction={activeAction}
                            emptyStateMessage={emptyStateMessage}
                            setActiveAction={setActiveAction}
                        />
                    )}
                    {childRows.map((child) => (
                        <StepCard key={child.id} step={child} instance={instance} nested />
                    ))}
                </Disclosure.Content>
            )}
        </Disclosure>
    );
};

function SharedStepIndicator({participants}: {participants: {displayName: string}[]}) {
    const {t} = useTranslate("workflow");
    const [isOpen, setIsOpen] = useState(false);
    const descriptionId = useId();
    return (
        <Tooltip
            isOpen={isOpen}
            onOpenChange={setIsOpen}
            content={
                <div id={descriptionId}>
                    {participants.map((participant, index) => (
                        <div key={index}>{participant.displayName}</div>
                    ))}
                </div>
            }
        >
            <Button
                intent="ghost"
                variant="default"
                size="small"
                type="button"
                aria-label={t("instance.shared_step")}
                aria-describedby={isOpen ? descriptionId : undefined}
                onFocus={() => setIsOpen(true)}
                onBlur={() => setIsOpen(false)}
            >
                <Icon name="users-line" color="current" />
            </Button>
        </Tooltip>
    );
}

function useStepActions(actions: Action[], options?: {skipAutoOpen?: boolean}) {
    const [onlyAction] = actions;
    const defaultAction =
        !options?.skipAutoOpen &&
        actions.length === 1 &&
        onlyAction?.type === "SubmitForm" &&
        onlyAction.formLayout !== "Modal" &&
        onlyAction.autoOpenForm !== false
            ? onlyAction
            : null;
    const [selectedActionId, setSelectedActionId] = useState<string | null>(null);
    const userDismissedForm = useRef(false);

    useEffect(() => {
        if (userDismissedForm.current || selectedActionId != null || !defaultAction) return;
        setSelectedActionId(defaultAction.id);
    }, [defaultAction, selectedActionId]);

    const activeAction =
        selectedActionId != null
            ? (actions.find((action) => action.id === selectedActionId) ?? null)
            : null;
    return {
        activeAction,
        setActiveAction: (action: Action | null) => {
            if (action == null) userDismissedForm.current = true;
            setSelectedActionId(action?.id ?? null);
        },
    };
}

function latestDate(dates: (string | null | undefined)[]): string | null {
    return (
        dates
            .filter((date): date is string => Boolean(date))
            .sort((a, b) => new Date(b).getTime() - new Date(a).getTime())[0] ?? null
    );
}

function StepCardHeader({
    step,
    nested,
    hasBodyContent,
    isContentless,
    submissions,
    currentStep,
    deadlinePassed,
    leading,
}: {
    step: WorkflowStep;
    nested: boolean;
    hasBodyContent: boolean;
    isContentless: boolean;
    submissions: Submission[];
    currentStep: WorkflowInstance["currentStep"];
    deadlinePassed: boolean;
    leading?: ReactNode;
}) {
    const {t, l} = useTranslate("workflow");

    const shownDate = getHeaderDate(step, submissions, nested, currentStep);

    return (
        <Disclosure.Header
            nested={nested}
            showChevron={hasBodyContent}
            className={isContentless ? "cursor-default!" : undefined}
            leading={leading}
        >
            <div className="flex w-full flex-col items-start gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <Heading
                        as={nested ? "h3" : "h2"}
                        size={nested ? "sm" : "md"}
                        className="font-semibold"
                    >
                        {l(step.title)}
                    </Heading>
                    {step.dateCompleted && !step.headerStatus && (
                        <Pill variant="green">
                            {t("status.completed_on")}{" "}
                            {formatDateShort(step.dateCompleted, i18n.language)}
                        </Pill>
                    )}
                    {step.headerStatus && (
                        <Pill variant={HEADER_STATUS_VARIANT[step.headerStatus.type]}>
                            {l(step.headerStatus.label) ||
                                (deadlinePassed ? t("status.deadline_passed") : null)}
                        </Pill>
                    )}
                </div>
                {shownDate && (
                    <Text as="span" className="shrink-0">
                        <Text fontWeight="semibold">
                            {shownDate.submitted ? t("status.submitted") : t("progress.deadline")}
                        </Text>
                        {":\t"}
                        {shownDate.submitted
                            ? formatDateShort(shownDate.date, i18n.language)
                            : formatDateShortWithRelevantTime(
                                  shownDate.date,
                                  i18n.language,
                                  `(${t("progress.amsterdam_time")})`,
                              )}
                    </Text>
                )}
            </div>
        </Disclosure.Header>
    );
}

function getHeaderDate(
    step: WorkflowStep,
    submissions: Submission[],
    nested: boolean,
    currentStep: WorkflowInstance["currentStep"],
) {
    // Outer cards retain their completion date; rows use visible submissions and history.
    const submissionDates = nested
        ? [
              ...submissions.map((submission) => submission.dateSubmitted),
              ...(step.versions?.history
                  .filter((version) => version.submissions.length > 0)
                  .map((version) => version.completionTimestamp) ?? []),
          ]
        : [step.dateCompleted, ...(step.children?.map((child) => child.dateCompleted) ?? [])];
    const submittedDate = latestDate(submissionDates);
    if (submittedDate) return {date: submittedDate, submitted: true};

    const deadlineDate =
        step.deadline?.date ??
        step.children?.find((child) => child.id === currentStep)?.deadline?.date;
    if (deadlineDate) return {date: deadlineDate, submitted: false};

    return null;
}
