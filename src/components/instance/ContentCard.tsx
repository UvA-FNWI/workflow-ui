import {Fragment, useMemo} from "react";

import {Card, Heading, Skeleton} from "@uva-fnwi/datanose-ui";

import {StepCard} from "~/components/instance/StepCard";
import {useTranslate} from "~/hooks/useTranslate";
import {useGetSettingsQuery} from "~/store/api/settingsApi";
import type {WorkflowInstance} from "~/store/api/types/instances";
import {filterApplicationContentSteps} from "~/utils/applicationContentSteps.ts";
import {expandParallelStepsForDisplay} from "~/utils/expandParallelSteps";
import {groupWorkflowSteps} from "~/utils/stepGroups";

interface ContentCardProps {
    isLoading: boolean;
    instance?: WorkflowInstance;
}

export function ContentCard({instance, isLoading}: ContentCardProps) {
    const {l} = useTranslate("workflow");
    const {data: settings} = useGetSettingsQuery();
    const stepGroups = useMemo(
        () =>
            instance
                ? groupWorkflowSteps(
                      filterApplicationContentSteps(
                          instance,
                          expandParallelStepsForDisplay(instance.steps),
                      ),
                      settings?.ui?.groups,
                      (groupId, configured) => (configured && l(configured)) || groupId,
                  )
                : [],
        [instance, l, settings?.ui?.groups],
    );

    if (isLoading)
        return (
            <Card>
                <div className="flex flex-col gap-4">
                    <Skeleton className="h-6 w-40" />
                    <Skeleton className="h-32 w-full" />
                </div>
            </Card>
        );

    if (!instance) return null;

    const showSectionHeadings = stepGroups.length > 1;

    return (
        <>
            {stepGroups.map((group) => (
                <Fragment key={group.id}>
                    {showSectionHeadings ? (
                        <Heading as="h2" size="sm" className="text-grey-700">
                            {group.title}
                        </Heading>
                    ) : null}
                    {group.items.map((step) => (
                        <StepCard step={step} instance={instance} key={step.id} />
                    ))}
                </Fragment>
            ))}
        </>
    );
}
