import {Navigate, useParams} from "react-router";

import {Container, Grid, GridItem} from "@uva-fnwi/datanose-ui";

import {AdminCard} from "~/components/instance/AdminCard";
import {CommentsCard} from "~/components/instance/CommentsCard";
import {ContentCard} from "~/components/instance/ContentCard";
import {CorrespondenceCard} from "~/components/instance/CorrespondenceCard.tsx";
import {ExportPdfButton} from "~/components/instance/ExportPdfButton";
import {HistoryCard} from "~/components/instance/HistoryCard.tsx";
import {InfoCards} from "~/components/instance/InfoCard.tsx";
import {InstanceActionsCard} from "~/components/instance/InstanceActionsCard.tsx";
import {InstanceHeader} from "~/components/instance/InstanceHeader";
import {ParentSubjectCard} from "~/components/instance/ParentSubjectCard";
import {ProgressCard} from "~/components/instance/ProgressCard";
import {RelatedScreens} from "~/components/instance/RelatedScreens";
import {useDocumentTitle} from "~/hooks/useDocumentTitle";
import {instancesEndpoints} from "~/store/api/instancesApi";
import {usesDocumentVersionDossierUx} from "~/utils/documentVersionsConfig.ts";
import {getLocalStringField, getStringField} from "~/utils/fieldUtils";

function Instance() {
    const {id} = useParams<{id: string}>();

    const {data: instance, isLoading} = instancesEndpoints.getInstance.useQuery(id ?? "", {
        skip: !id,
    });

    const studentName = getStringField(instance?.fields, "Student.DisplayName");
    useDocumentTitle(instance?.title ?? studentName);

    // Error state: early return when not loading and no instance
    if (!isLoading && !instance) {
        return <div>Error loading instance</div>;
    }

    const isPropertyOnly = instance && instance.workflowDefinition.isPropertyOnly;
    if (isPropertyOnly && instance.canUseAdminTools) {
        return <Navigate to={`/instance/${id}/admin`} replace />;
    }
    const courseName = getLocalStringField(instance?.fields, "Course.Name");
    const progressCard = instance?.infoCards?.find((card) => card.type === "Progress");
    const messagesCard = instance?.infoCards?.find((card) => card.type === "Messages");
    const infoCards =
        instance?.infoCards?.filter(
            (card) => card.type !== "Progress" && card.type !== "Messages",
        ) ?? [];

    const isFunctionAssignment = instance?.workflowDefinition.name === "FunctionAssignment";
    const relatedParentId = instance?.parentId ?? id ?? "";
    const showRelatedScreens =
        Boolean(relatedParentId) && (instance?.relatedScreens.length ?? 0) > 0;
    const showParentSubjectCard = Boolean(instance?.parentId) && !isFunctionAssignment;

    // Export sits directly below the last user card; with no user card it stays at the top.
    const lastUserCardIndex = infoCards.reduce(
        (last, card, index) => (card.type === "User" ? index : last),
        -1,
    );
    const infoCardsBeforeExport = infoCards.slice(0, lastUserCardIndex + 1);
    const infoCardsAfterExport = infoCards.slice(lastUserCardIndex + 1);

    return (
        <Container maxWidth={1280}>
            <InstanceHeader
                instanceTitle={instance?.title}
                courseName={courseName}
                instanceId={id}
                parentId={isFunctionAssignment ? null : instance?.parentId}
                pinnedActions={instance?.pinnedActions ?? []}
                documentDossierInstance={
                    instance && usesDocumentVersionDossierUx(instance) ? instance : undefined
                }
                instance={instance}
                isLoading={isLoading}
            />
            <Grid>
                <GridItem span={{base: 12, md: 9}} className="flex flex-col gap-8">
                    <ProgressCard
                        isLoading={isLoading}
                        card={progressCard}
                        instance={instance}
                        steps={instance?.steps ?? []}
                        currentStep={instance?.currentStep ?? ""}
                        stopMessage={instance?.stopMessage}
                    />
                    <ContentCard instance={instance} isLoading={isLoading} />
                    {instance?.permissions.includes("ViewMessages") && id && messagesCard && (
                        <CommentsCard instance={instance} card={messagesCard} />
                    )}
                    {instance?.permissions.includes("ViewCorrespondence") && id && (
                        <CorrespondenceCard instanceId={id} />
                    )}
                    {instance?.permissions.includes("ViewHistory") && id && (
                        <HistoryCard instanceId={id} instance={instance} />
                    )}
                    {showRelatedScreens && instance && (
                        <RelatedScreens
                            parentId={relatedParentId}
                            screens={instance.relatedScreens}
                            workflowDefinitionName={instance.workflowDefinition.name}
                            instanceCreateActions={instance.actions}
                        />
                    )}
                </GridItem>
                <GridItem span={{base: 12, md: 3}} className="flex flex-col gap-6">
                    {showParentSubjectCard && instance?.parentId && (
                        <ParentSubjectCard parentId={instance.parentId} />
                    )}
                    <InfoCards
                        cards={infoCardsBeforeExport}
                        instanceId={id ?? ""}
                        isLoading={isLoading}
                    />
                    {instance &&
                        (usesDocumentVersionDossierUx(instance) ? (
                            <InstanceActionsCard instance={instance} />
                        ) : (
                            <ExportPdfButton instance={instance} />
                        ))}
                    <InfoCards
                        cards={infoCardsAfterExport}
                        instanceId={id ?? ""}
                        isLoading={isLoading}
                    />
                    {(instance?.canUseAdminTools || instance?.canImpersonate) && (
                        <AdminCard
                            canUseAdminTools={instance.canUseAdminTools}
                            canImpersonate={instance.canImpersonate}
                        />
                    )}
                </GridItem>
            </Grid>
        </Container>
    );
}

export default Instance;
