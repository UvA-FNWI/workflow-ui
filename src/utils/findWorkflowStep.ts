import type {WorkflowStep} from "~/store/api/types/instances.ts";

export function findWorkflowStep(steps: WorkflowStep[], stepId: string): WorkflowStep | null {
    for (const step of steps) {
        if (step.id === stepId) return step;
        if (step.children?.length) {
            const child = findWorkflowStep(step.children, stepId);
            if (child) return child;
        }
    }
    return null;
}
