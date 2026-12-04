import {Card, Heading, Pill, Separator, Skeleton} from "@uva-fnwi/datanose-ui";

import {WorkflowProgressBar} from "~/components/WorkflowProgressBar";
import {type LocalString, useTranslate} from "~/hooks/useTranslate";
import type {InfoCard, WorkflowInstance, WorkflowStep} from "~/store/api/types/instances";
import {
    filterApplicationProgressSteps,
    mapApplicationProgressCurrentStep,
} from "~/utils/applicationContentSteps.ts";

interface ProgressCardProps {
    card: InfoCard | undefined;
    isLoading: boolean;
    instance?: WorkflowInstance;
    steps: WorkflowStep[];
    currentStep: string;
    stopMessage?: LocalString | null;
}

export function ProgressCard({
    card,
    isLoading,
    instance,
    steps,
    currentStep,
    stopMessage,
}: ProgressCardProps) {
    const {l} = useTranslate("workflow");

    if (isLoading) {
        return (
            <Card>
                <div className="flex flex-col gap-4">
                    <Skeleton className="h-6 w-32" />
                    <Separator />
                    <Skeleton className="my-4 h-4" />
                </div>
            </Card>
        );
    }

    if (card === undefined || card.type !== "Progress") return null;

    const message = l(stopMessage);
    const progressSteps = instance ? filterApplicationProgressSteps(instance, steps) : steps;
    const progressCurrentStep = instance
        ? mapApplicationProgressCurrentStep(instance, currentStep)
        : currentStep;

    return (
        <Card>
            <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center gap-2">
                    <Heading as="h2" className="font-semibold">
                        {l(card.title)}
                    </Heading>
                    {message && <Pill variant="red">{message}</Pill>}
                </div>
                <Separator className="mt-2" />
                <WorkflowProgressBar steps={progressSteps} currentStep={progressCurrentStep} />
            </div>
        </Card>
    );
}
