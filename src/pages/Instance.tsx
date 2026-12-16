import {Navigate, useParams} from "react-router";

import {Container, Grid, GridItem, Heading} from "@uva-fnwi/datanose-ui";

import {AdminCard} from "~/components/instance/AdminCard";
import {CommentsCard} from "~/components/instance/CommentsCard";
import {ContentCard} from "~/components/instance/ContentCard";
import {CorrespondenceCard} from "~/components/instance/CorrespondenceCard.tsx";
import {ExportPdfButton} from "~/components/instance/ExportPdfButton";
import {HistoryCard} from "~/components/instance/HistoryCard.tsx";
import {InfoCards} from "~/components/instance/InfoCard.tsx";
import {InstanceHeader} from "~/components/instance/InstanceHeader";
import {ParentSubjectCard} from "~/components/instance/ParentSubjectCard";
import {ProgressCard} from "~/components/instance/ProgressCard";
import {RelatedScreens} from "~/components/instance/RelatedScreens";
import {useDocumentTitle} from "~/hooks/useDocumentTitle";
import {useTranslate} from "~/hooks/useTranslate";
import {instancesEndpoints} from "~/store/api/instancesApi";
import {useGetSettingsQuery} from "~/store/api/settingsApi";
import {useAppSelector} from "~/store/store";
import {isApplicationWorkflow} from "~/utils/applicationContentSteps";
import {usesDocumentVersionDossierUx} from "~/utils/documentVersionsConfig.ts";
import {getLocalStringField, getStringField} from "~/utils/fieldUtils";
import {instanceShowsParentInChrome} from "~/utils/instanceParentChrome.ts";
import {relatedScreensScopeParentId} from "~/utils/relatedScreensScope.ts";
import {resolveInstanceDisplayTitle} from "~/utils/resolveInstanceDisplayTitle.ts";

function Instance() {
    const {id} = useParams<{id: string}>();
    const {l, t} = useTranslate("workflow");
    const {data: settings} = useGetSettingsQuery();
    const viewer = useAppSelector((state) =>
        [
            state.auth.currentUser?.userName,
            state.auth.userImpersonation?.targetUserName,
            state.auth.roleImpersonation?.instanceId,
            state.auth.roleImpersonation?.role.name,
        ].join("/"),
    );

    const isRoleImpersonating = useAppSelector(
        (state) => state.auth.roleImpersonation?.instanceId === id && id != null,
    );
    const {data: instance, isLoading} = instancesEndpoints.getInstance.useQuery(id ?? "", {
        skip: !id,
    });

    const courseName = getLocalStringField(instance?.fields, "Course.Name");
    const studentName = getStringField(instance?.fields, "Student.DisplayName");
    const documentTitle =
        studentName ||
        (instance
            ? resolveInstanceDisplayTitle({
                  instanceTitle: instance.title,
                  courseName,
                  workflowDefinition: instance.workflowDefinition,
                  t,
                  l,
              })
            : null);
    useDocumentTitle(documentTitle);

    // Error state: early return when not loading and no instance
    if (!isLoading && !instance) {
        return <div>Error loading instance</div>;
    }

    const isPropertyOnly = instance && instance.workflowDefinition.isPropertyOnly;
    if (isPropertyOnly && instance.canUseAdminTools) {
        return <Navigate to={`/instance/${id}/admin`} replace />;
    }
    const unplacedPreviews = instance?.previewableForms?.filter((form) => !form.step) ?? [];
    const unplacedPreviewsInAdminCard = instance?.canUseAdminTools && !isRoleImpersonating;
    const previewViewer = `${id}/${viewer}/${instance?.viewerRoles?.join(",") ?? ""}`;
    const progressCard = instance?.infoCards?.find((card) => card.type === "Progress");
    const messagesCard = instance?.infoCards?.find((card) => card.type === "Messages");
    const infoCards =
        instance?.infoCards?.filter(
            (card) => card.type !== "Progress" && card.type !== "Messages",
        ) ?? [];

    const showParentInChrome = instanceShowsParentInChrome(instance);
    const relatedParentId = relatedScreensScopeParentId(instance, id ?? "");
    const showRelatedScreens =
        Boolean(relatedParentId) && (instance?.relatedScreens?.length ?? 0) > 0;
    const showComments = Boolean(
        instance?.permissions.includes("ViewMessages") && id && messagesCard,
    );
    const showCorrespondence = Boolean(instance?.permissions.includes("ViewCorrespondence") && id);
    const showHistory = Boolean(instance?.permissions.includes("ViewHistory") && id);
    const showDossierActivity =
        Boolean(instance && isApplicationWorkflow(instance)) &&
        (showComments || showCorrespondence || showHistory || showRelatedScreens);
    const dossierActivityTitle =
        l(settings?.ui?.groups?.meta?.title) ||
        l({en: "Dossier activity", nl: "Dossieractiviteit"});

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
                key={previewViewer}
                instanceTitle={instance?.title}
                courseName={courseName}
                instanceId={id}
                parentId={showParentInChrome ? instance?.parentId : null}
                pinnedActions={instance?.pinnedActions ?? []}
                documentDossierInstance={
                    instance && usesDocumentVersionDossierUx(instance) ? instance : undefined
                }
                instance={instance}
                previewableForms={unplacedPreviewsInAdminCard ? [] : unplacedPreviews}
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
                    <ContentCard key={previewViewer} instance={instance} isLoading={isLoading} />
                    {showDossierActivity ? (
                        <Heading as="h2" size="sm" className="text-grey-700">
                            {dossierActivityTitle}
                        </Heading>
                    ) : null}
                    {showComments && instance && messagesCard && (
                        <CommentsCard instance={instance} card={messagesCard} />
                    )}
                    {showCorrespondence && id && <CorrespondenceCard instanceId={id} />}
                    {showHistory && id && instance && (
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
                    {showParentInChrome && instance?.parentId && (
                        <ParentSubjectCard parentId={instance.parentId} />
                    )}
                    <InfoCards
                        cards={infoCardsBeforeExport}
                        instanceId={id ?? ""}
                        isLoading={isLoading}
                    />
                    {instance && !usesDocumentVersionDossierUx(instance) && (
                        <ExportPdfButton instance={instance} />
                    )}
                    <InfoCards
                        cards={infoCardsAfterExport}
                        instanceId={id ?? ""}
                        isLoading={isLoading}
                    />
                    {(instance?.canUseAdminTools || instance?.canImpersonate) && (
                        <AdminCard
                            key={previewViewer}
                            previewableForms={unplacedPreviewsInAdminCard ? unplacedPreviews : []}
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
