import type {WorkflowStep} from "~/store/api/types/instances";

/** Renders parallel parents as their child step cards instead of one combined parent card. */
export function expandParallelStepsForDisplay(steps: WorkflowStep[]): WorkflowStep[] {
    return steps.flatMap((step) =>
        step.hierarchyMode === "Parallel" && step.children?.length ? step.children : [step],
    );
}
