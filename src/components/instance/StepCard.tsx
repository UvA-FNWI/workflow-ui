import {type ReactNode, useId, useRef, useState} from "react";

import {
    Button,
    cn,
    Disclosure,
    Heading,
    Icon,
    Pill,
    type PillVariantProps,
    Separator,
    Text,
    Tooltip,
} from "@uva-fnwi/datanose-ui";
import i18n from "i18next";

import {FormPreviewButton} from "~/components/instance/FormPreviewButton";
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

const HEADER_STATUS_VARIANT: Record<StepHeaderStatus["type"], PillVariantProps["variant"]> = {
    Neutral: "grey",
    Info: "blue",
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
    const elements = contentSteps.flatMap((candidate) => candidate.elements ?? []);
    const allStepIds = new Set(fullHierarchy.map((candidate) => candidate.id));
    const contentStepIds = showChildRows ? new Set([step.id]) : allStepIds;
    const previews = instance.previewableForms ?? [];
    const languages = instance.workflowDefinition?.languages;
    const previewLanguage = languages?.length === 1 ? languages[0] : undefined;
    const stepPreviews = previews.filter((form) => form.step && contentStepIds.has(form.step));
    const childPreviews =
        showChildRows &&
        previews.some((form) => form.step && form.step !== step.id && allStepIds.has(form.step));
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
    const {activeAction, setActiveAction} = useStepActions(actions);
    const hasInlineForm =
        activeAction?.type === "SubmitForm" && activeAction.formLayout !== "Modal";

    const hasVisibleSubmission = submissions.length > 0 || contentSteps.some(hasVersionHistory);
    let emptyStateMessage: string | null = null;
    if (!hasInlineForm) {
        if (!hasVisibleSubmission && contentSteps.some((candidate) => candidate.hasSubmission)) {
            emptyStateMessage = t("instance.unauthorized_submission");
        } else if (
            !elements.length &&
            contentSteps.some((candidate) => candidate.expectsSubmission)
        ) {
            emptyStateMessage = t("instance.empty_step");
        }
    }

    const hasStepContent =
        elements.length > 0 ||
        actions.length > 0 ||
        submissions.length > 0 ||
        step.versions?.current != null ||
        hasVersionHistory(step) ||
        step.resultsType !== "Normal" ||
        emptyStateMessage !== null;
    const hasOtherContent =
        (step.isAvailable &&
            (deadlineMessages.length > 0 || hasStepContent || childRows.length > 0)) ||
        childPreviews;
    const hasPreview = stepPreviews.length > 0 || childPreviews;
    const hasBodyContent = hasOtherContent || stepPreviews.length > 0;
    const isContentless = step.isAvailable && !hasBodyContent;
    const isDisabled = !hasBodyContent;
    const [isExpanded, setIsExpanded] = useState(isCurrentStep && hasBodyContent);

    const headerStatus =
        !step.isAvailable || isDisabled
            ? null
            : showChildRows
              ? step.headerStatus
              : (step.headerStatus ??
                fullHierarchy.find((c) => c.id === instance.currentStep)?.headerStatus);

    const undoControl = step.undoCandidate && (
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
            isDisabled={isDisabled}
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
                headerStatus={headerStatus}
                deadlinePassed={fullHierarchy.some((candidate) => candidate.deadline?.isPassed)}
                leading={
                    <>
                        {sharedParticipants && (
                            <SharedStepIndicator participants={sharedParticipants} />
                        )}
                        {hasPreview && <PreviewStepIndicator language={previewLanguage} />}
                        {undoControl}
                    </>
                }
            />
            {hasBodyContent && isExpanded && (
                <Disclosure.Content padding={nested ? "none" : undefined}>
                    {step.isAvailable &&
                        deadlineMessages.map((candidate) => (
                            <div key={candidate.id} className="pt-4">
                                <MarkdownRenderer>
                                    {l(candidate.deadline?.message) ||
                                        t("instance.deadline_passed")}
                                </MarkdownRenderer>
                            </div>
                        ))}
                    {step.isAvailable && hasStepContent && (
                        <StepCardBody
                            step={step}
                            elements={elements}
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
                    {stepPreviews.length > 0 && (
                        <div className={nested ? "py-4" : "pt-4"}>
                            {hasOtherContent && <Separator className="mb-4" />}
                            <FormPreviewButton
                                instanceId={instance.id}
                                forms={stepPreviews}
                                language={previewLanguage}
                            />
                        </div>
                    )}
                </Disclosure.Content>
            )}
        </Disclosure>
    );
};

function PreviewStepIndicator({language}: {language?: string}) {
    const {t} = useTranslate("workflow", {lng: language});
    const label = t("form_preview.available");

    return (
        <Tooltip content={label}>
            <Icon name="visible-line" size="sm" color="current" label={label} />
        </Tooltip>
    );
}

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

function useStepActions(actions: Action[]) {
    const [onlyAction] = actions;
    const defaultAction =
        actions.length === 1 &&
        onlyAction.type === "SubmitForm" &&
        onlyAction.formLayout !== "Modal" &&
        onlyAction.autoOpenForm !== false
            ? onlyAction
            : null;
    const [selectedActionId, setSelectedActionId] = useState<string | null>(
        defaultAction?.id ?? null,
    );
    const activeAction = actions.find((action) => action.id === selectedActionId) ?? defaultAction;
    return {
        activeAction,
        setActiveAction: (action: Action | null) => setSelectedActionId(action?.id ?? null),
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
    headerStatus,
    deadlinePassed,
    leading,
}: {
    step: WorkflowStep;
    nested: boolean;
    hasBodyContent: boolean;
    isContentless: boolean;
    submissions: Submission[];
    headerStatus?: StepHeaderStatus | null;
    deadlinePassed: boolean;
    leading?: ReactNode;
}) {
    const {t, l} = useTranslate("workflow");

    const shownDate = getHeaderDate(step, submissions, nested);

    return (
        <Disclosure.Header
            aria-label={l(step.title)}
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
                    {headerStatus && (
                        <Pill variant={HEADER_STATUS_VARIANT[headerStatus.type]}>
                            {l(headerStatus.label) ||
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

function getHeaderDate(step: WorkflowStep, submissions: Submission[], nested: boolean) {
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

    const deadlineDate = (step.children ?? []).reduce((earliest, child) => {
        const date = child.isActive ? child.deadline?.date : undefined;
        if (date && (!earliest || Date.parse(date) < Date.parse(earliest))) {
            return date;
        }
        return earliest;
    }, step.deadline?.date);
    if (deadlineDate) return {date: deadlineDate, submitted: false};

    return null;
}
