import {useLayoutEffect, useRef, useState} from "react";

import {Icon, Text, Tooltip} from "@uva-fnwi/datanose-ui";
import {cva} from "class-variance-authority";

import {useTranslate} from "~/hooks/useTranslate";
import type {WorkflowStep} from "~/store/api/types/instances";

const MIN_POSITION = 10;
const MAX_POSITION = 90;
const POSITION_RANGE = MAX_POSITION - MIN_POSITION;

const iconClassGenerator = cva("flex items-center justify-center rounded-full border p-1", {
    variants: {
        color: {
            danger: "",
            success: "",
        },
        completed: {
            true: "",
            false: "border-red-brand bg-white text-red-brand",
        },
    },
    compoundVariants: [
        {
            color: "danger",
            completed: true,
            className: "border-red-brand bg-red-brand text-white",
        },
        {
            color: "success",
            completed: true,
            className: "border-green-600 bg-green-600 text-white",
        },
    ],
    defaultVariants: {
        color: "danger",
        completed: false,
    },
});

interface WorkflowProgressBarProps {
    steps: WorkflowStep[];
    currentStep: string;
}

/**
 * Flattens the steps array for display purposes:
 * - Steps with sequential or parallel children are replaced by their children (recursively).
 * - Leaf steps remain as-is.
 */
const flattenSteps = (steps: WorkflowStep[]): WorkflowStep[] =>
    steps.flatMap((step) => {
        if (!step.children?.length) return [step];
        if (step.hierarchyMode === "Sequential" || step.hierarchyMode === "Parallel") {
            return flattenSteps(step.children);
        }
        return [step];
    });

/** True if `currentStep` is this step or any descendant, at any depth. */
const containsStep = (step: WorkflowStep, currentStep: string): boolean =>
    step.id === currentStep ||
    (step.children?.some((child) => containsStep(child, currentStep)) ?? false);

/** Index of the top-level step whose subtree contains the current step. */
const getCurrentStepIndex = (steps: WorkflowStep[], currentStep: string): number =>
    steps.findIndex((step) => containsStep(step, currentStep));

const getEvenPosition = (index: number, totalSteps: number): number => {
    if (totalSteps <= 1) return MIN_POSITION;
    return MIN_POSITION + (index / (totalSteps - 1)) * POSITION_RANGE;
};

/** Linearly interpolate positions for steps strictly between two anchor points. */
const interpolateBetween = (
    positions: (number | null)[],
    fromAnchorIdx: number,
    fromAnchorPos: number,
    toAnchorIdx: number,
    toAnchorPos: number,
) => {
    const span = toAnchorIdx - fromAnchorIdx;
    if (span <= 1) return;
    for (let i = fromAnchorIdx + 1; i < toAnchorIdx; i++) {
        positions[i] = fromAnchorPos + ((i - fromAnchorIdx) / span) * (toAnchorPos - fromAnchorPos);
    }
};

/**
 * Calculates the horizontal position (as a percentage between MIN_POSITION and MAX_POSITION)
 * for each step along the progress bar.
 *
 * Position strategy:
 * - If there are fewer than 2 steps with deadlines, all steps are spaced evenly.
 * - If all deadlines are identical, all steps are spaced evenly.
 * - Otherwise, steps that have a deadline are positioned proportionally to their deadline
 *   timestamp: the earliest deadline maps to the left anchor and the latest to the right anchor.
 *   The anchors themselves are derived from evenly-spaced positions so that steps without
 *   deadlines at the edges still get reasonable padding.
 * - Steps without a deadline that fall between two deadline-anchored steps are linearly
 *   interpolated between those two anchors.
 * - Steps without a deadline before the first deadline-anchored step are interpolated between
 *   MIN_POSITION and that anchor.
 * - Steps without a deadline after the last deadline-anchored step are interpolated between
 *   that anchor and MAX_POSITION.
 */
const getStepPositions = (steps: WorkflowStep[]): number[] => {
    if (steps.length <= 1) return steps.map(() => MIN_POSITION);

    const deadlines = steps.map((step) =>
        step.deadline?.date ? new Date(step.deadline.date).getTime() : null,
    );
    const deadlineIndices = deadlines.reduce<number[]>((acc, d, i) => {
        if (d !== null) acc.push(i);
        return acc;
    }, []);

    if (deadlineIndices.length < 2) {
        return steps.map((_, i) => getEvenPosition(i, steps.length));
    }

    const deadlineValues = deadlineIndices.map((i) => deadlines[i]!);
    const minDeadline = Math.min(...deadlineValues);
    const maxDeadline = Math.max(...deadlineValues);

    if (minDeadline === maxDeadline) {
        return steps.map((_, i) => getEvenPosition(i, steps.length));
    }

    // Reserve space for non-deadline boundary steps by mapping deadlines to a sub-range
    const firstIdx = deadlineIndices[0];
    const lastIdx = deadlineIndices[deadlineIndices.length - 1];
    const rangeStart = getEvenPosition(firstIdx, steps.length);
    const rangeEnd = getEvenPosition(lastIdx, steps.length);
    const deadlineRange = rangeEnd - rangeStart;

    const positions: (number | null)[] = steps.map((_, i) => {
        if (deadlines[i] === null) return null;
        return (
            rangeStart +
            ((deadlines[i]! - minDeadline) / (maxDeadline - minDeadline)) * deadlineRange
        );
    });

    // Set and interpolate non-deadline steps before the first deadline
    if (firstIdx > 0) {
        positions[0] = MIN_POSITION;
        interpolateBetween(positions, 0, MIN_POSITION, firstIdx, positions[firstIdx]!);
    }

    // Interpolate non-deadline steps between deadline steps
    for (let d = 0; d < deadlineIndices.length - 1; d++) {
        interpolateBetween(
            positions,
            deadlineIndices[d],
            positions[deadlineIndices[d]]!,
            deadlineIndices[d + 1],
            positions[deadlineIndices[d + 1]]!,
        );
    }

    // Set and interpolate non-deadline steps after the last deadline
    if (lastIdx < steps.length - 1) {
        positions[steps.length - 1] = MAX_POSITION;
        interpolateBetween(positions, lastIdx, positions[lastIdx]!, steps.length - 1, MAX_POSITION);
    }

    return positions.map((position, i) => position ?? getEvenPosition(i, steps.length));
};

const getProgressPercentage = (
    positions: number[],
    currentStepIndex: number,
    isComplete: boolean,
): number => {
    if (positions.length === 0) return 0;
    if (isComplete) return 100;

    return Math.round(positions[currentStepIndex] ?? 0);
};

/** Centres the label on its percentage position without overflowing the track. */
const CurrentStepLabel = ({position, label}: {position: number; label: string}) => {
    const trackRef = useRef<HTMLDivElement>(null);
    const labelRef = useRef<HTMLDivElement>(null);
    const [offset, setOffset] = useState(0);

    useLayoutEffect(() => {
        const track = trackRef.current;
        const labelEl = labelRef.current;
        if (!track || !labelEl) return;

        const clampToTrack = () => {
            const centred = (position / 100) * track.clientWidth - labelEl.offsetWidth / 2;
            setOffset(Math.max(0, Math.min(centred, track.clientWidth - labelEl.offsetWidth)));
        };

        clampToTrack();
        const observer = new ResizeObserver(clampToTrack);
        observer.observe(track);
        observer.observe(labelEl);
        return () => observer.disconnect();
    }, [position]);

    return (
        <div ref={trackRef} className="mb-1">
            <div
                ref={labelRef}
                className="w-fit transition-[margin-left] duration-50"
                style={{marginLeft: offset}}
            >
                <Text className="text-grey-700 dark:text-grey-400" size="sm">
                    {label}
                </Text>
            </div>
        </div>
    );
};

export const WorkflowProgressBar = ({steps, currentStep}: WorkflowProgressBarProps) => {
    const {l, t, i18n} = useTranslate("workflow");
    const displaySteps = flattenSteps(steps);
    const currentGroup = steps.find((step) => {
        if (step.id !== currentStep) {
            return step.children?.some((child) => containsStep(child, currentStep)) ?? false;
        }
        return step.hierarchyMode === "Sequential" || step.hierarchyMode === "Parallel";
    });
    const currentChild =
        currentGroup?.hierarchyMode === "Sequential"
            ? currentGroup.children?.find((child) => !child.dateCompleted)
            : (currentGroup?.children?.find((child) => child.id === currentStep) ??
              currentGroup?.children?.find((child) => !child.dateCompleted));
    const currentStepIndex = getCurrentStepIndex(displaySteps, currentChild?.id ?? currentStep);
    const currentMarker = displaySteps[currentStepIndex];
    const isComplete = currentStep === "";
    const positions = getStepPositions(displaySteps);
    const progress = getProgressPercentage(positions, currentStepIndex, isComplete);

    const formatDeadline = (deadline: string) =>
        new Date(deadline).toLocaleDateString(i18n.language, {
            timeZone: "Europe/Amsterdam",
            day: "numeric",
            month: "long",
            year: "numeric",
        });
    const getIconColor = (step: WorkflowStep) => {
        if (!step.icon) return undefined;
        if (step.icon.color === "Red") return "danger";
        if (step.icon.color === "Green") return "success";
        return undefined;
    };

    return (
        <div className="w-full overflow-x-auto overflow-y-visible">
            <div className="flex min-w-0 flex-col gap-2 sm:min-w-md">
                <div className="relative h-8">
                    {displaySteps.map((step, index) => {
                        const isCompleted = Boolean(step.dateCompleted);
                        const position = positions[index];

                        return (
                            <div
                                key={step.id}
                                className="absolute -translate-x-1/2"
                                style={{left: `${position}%`}}
                            >
                                <Tooltip
                                    content={
                                        <span className="flex flex-col items-center">
                                            <span>{l(step.title) ?? step.id}</span>
                                            {step.deadline?.date && (
                                                <span>
                                                    {t("progress.deadline")}:{" "}
                                                    {formatDeadline(step.deadline.date)}
                                                </span>
                                            )}
                                        </span>
                                    }
                                >
                                    <span
                                        className={iconClassGenerator({
                                            color: getIconColor(step),
                                            completed: isCompleted,
                                        })}
                                    >
                                        <Icon
                                            name={
                                                (step.icon?.type as Parameters<
                                                    typeof Icon
                                                >[0]["name"]) ??
                                                (isCompleted ? "checkmark-solid" : "circle-solid")
                                            }
                                            size="sm"
                                            color="current"
                                            decorative
                                        />
                                    </span>
                                </Tooltip>
                            </div>
                        );
                    })}
                </div>
                <div className="flex h-2 w-full overflow-hidden rounded-full bg-grey-200">
                    {progress > 0 && (
                        <div
                            className="bg-red-brand transition-all duration-300"
                            style={{width: `${progress}%`}}
                        />
                    )}
                </div>
                {(currentMarker || isComplete) && (
                    <CurrentStepLabel
                        position={positions[currentStepIndex] ?? 100}
                        label={
                            currentMarker
                                ? (l(currentMarker.title) ?? currentMarker.id)
                                : t("progress.completed")
                        }
                    />
                )}
            </div>
        </div>
    );
};
