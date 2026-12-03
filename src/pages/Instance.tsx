import {useState} from "react";

import {Navigate, useParams} from "react-router";

import {Container, Grid, GridItem} from "@uva-fnwi/datanose-ui";

import {AdminCard} from "~/components/instance/AdminCard";
import {CommentsCard} from "~/components/instance/CommentsCard";
import {ContentCard} from "~/components/instance/ContentCard";
import {CorrespondenceCard} from "~/components/instance/CorrespondenceCard.tsx";
import {HistoryCard} from "~/components/instance/HistoryCard.tsx";
import {InfoCards} from "~/components/instance/InfoCard.tsx";
import {InstanceHeader} from "~/components/instance/InstanceHeader";
import {ProgressCard} from "~/components/instance/ProgressCard";
import {getStepHierarchy} from "~/components/instance/resolveContentState";
import {useDocumentTitle} from "~/hooks/useDocumentTitle";
import {instancesEndpoints} from "~/store/api/instancesApi";
import {useAppSelector} from "~/store/store";
import {getLocalStringField, getStringField} from "~/utils/fieldUtils";

// Temporary placement comparison for the DN-4037 UX walkthrough.
const showPreviewDemo =
    import.meta.env.DEV || window.location.hostname === "workflow-ui-pr-233.datanose.nl";

function Instance() {
    const {id} = useParams<{id: string}>();
    const [previewPlacement, setPreviewPlacement] = useState("assessment");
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

    const studentName = getStringField(instance?.fields, "Student.DisplayName");
    useDocumentTitle(studentName);

    // Error state: early return when not loading and no instance
    if (!isLoading && !instance) {
        return <div>Error loading instance</div>;
    }

    const isPropertyOnly = instance && instance.workflowDefinition.isPropertyOnly;
    if (isPropertyOnly && instance.canUseAdminTools) {
        return <Navigate to={`/instance/${id}/admin`} replace />;
    }
    const forms = instance?.previewableForms ?? [];
    const currentCard = showPreviewDemo
        ? instance?.steps.find(
              (step) =>
                  step.isAvailable &&
                  !step.importStatus &&
                  getStepHierarchy(step).some((candidate) => candidate.id === instance.currentStep),
          )
        : undefined;
    const placement =
        showPreviewDemo && (previewPlacement !== "current" || currentCard)
            ? previewPlacement
            : "assessment";
    const unplacedPreviews = forms.filter((form) => !form.step);
    const unplacedPreviewsInAdminCard =
        placement === "assessment" && instance?.canUseAdminTools && !isRoleImpersonating;
    let headerPreviews = unplacedPreviewsInAdminCard ? [] : unplacedPreviews;
    let contentInstance = instance;
    if (instance && placement === "header") {
        headerPreviews = forms;
        contentInstance = {...instance, previewableForms: []};
    } else if (instance && placement === "current" && currentCard) {
        headerPreviews = [];
        contentInstance = {
            ...instance,
            previewableForms: forms.map((form) => ({...form, step: currentCard.id})),
        };
    }
    const previewViewer = `${id}/${viewer}/${instance?.viewerRoles.join(",")}/${placement}`;
    const courseName = getLocalStringField(instance?.fields, "Course.Name");
    const progressCard = instance?.infoCards?.find((card) => card.type === "Progress");
    const messagesCard = instance?.infoCards?.find((card) => card.type === "Messages");
    const infoCards =
        instance?.infoCards?.filter(
            (card) => card.type !== "Progress" && card.type !== "Messages",
        ) ?? [];

    return (
        <Container maxWidth={1280}>
            <InstanceHeader
                key={previewViewer}
                courseName={courseName}
                instanceId={id}
                pinnedActions={instance?.pinnedActions ?? []}
                previewableForms={headerPreviews}
                isLoading={isLoading}
            />
            {showPreviewDemo && forms.length > 0 && (
                <label className="mb-4 flex flex-wrap items-center gap-2 text-sm">
                    Preview placement demo
                    <select
                        className="rounded border border-grey-400 bg-white px-2 py-1"
                        value={placement}
                        onChange={(event) => setPreviewPlacement(event.target.value)}
                    >
                        <option value="assessment">Assessment step footer (current PR)</option>
                        <option value="header">Project header</option>
                        <option value="current" disabled={!currentCard}>
                            Current step footer
                        </option>
                    </select>
                </label>
            )}
            <Grid>
                <GridItem span={{base: 12, md: 9}} className="flex flex-col gap-8">
                    <ProgressCard
                        isLoading={isLoading}
                        card={progressCard}
                        steps={instance?.steps ?? []}
                        currentStep={instance?.currentStep ?? ""}
                        stopMessage={instance?.stopMessage}
                    />
                    <ContentCard
                        key={previewViewer}
                        instance={contentInstance}
                        isLoading={isLoading}
                    />
                    {instance?.permissions.includes("ViewMessages") && id && messagesCard && (
                        <CommentsCard instance={instance} card={messagesCard} />
                    )}
                    {instance?.permissions.includes("ViewCorrespondence") && id && (
                        <CorrespondenceCard instanceId={id} />
                    )}
                    {instance?.permissions.includes("ViewHistory") && id && (
                        <HistoryCard instanceId={id} />
                    )}
                </GridItem>
                <GridItem span={{base: 12, md: 3}} className="flex flex-col gap-6">
                    <InfoCards cards={infoCards} instanceId={id ?? ""} isLoading={isLoading} />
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
