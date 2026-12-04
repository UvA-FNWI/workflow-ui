import {useMemo, useState} from "react";

import {Disclosure, Heading, Separator, Text} from "@uva-fnwi/datanose-ui";
import i18n from "i18next";

import {useTranslate} from "~/hooks/useTranslate.ts";
import {instancesEndpoints} from "~/store/api/instancesApi.ts";
import type {InstanceHistoryItem, WorkflowInstance} from "~/store/api/types/instances.ts";
import {
    collectReleasedDocumentVersions,
    type ReleasedDocumentVersion,
    resolveWorkingDocumentLabel,
    workingMatchesLatestRelease,
} from "~/utils/documentVersions.ts";
import {getLocalStringField} from "~/utils/fieldUtils.ts";
import {formatDateTimeShort} from "~/utils/formatDate.ts";

type Props = {
    instance: WorkflowInstance;
    /** When true, omit outer title (e.g. inside Approved step). */
    compact?: boolean;
    /** Approved step: show panel even when release rows are not returned by the API. */
    forceShow?: boolean;
};

function isDocumentReleaseEvent(item: InstanceHistoryItem): boolean {
    if (item.type !== "Event") return false;
    const en = item.title?.en?.toLowerCase() ?? "";
    const nl = item.title?.nl?.toLowerCase() ?? "";
    return en.includes("document version released") || nl.includes("documentversie vrijgegeven");
}

function matchApprovers(
    releases: ReleasedDocumentVersion[],
    history: InstanceHistoryItem[] | undefined,
): Map<number, InstanceHistoryItem> {
    const approvers = new Map<number, InstanceHistoryItem>();
    if (!history?.length) return approvers;

    const releaseEvents = history
        .filter(isDocumentReleaseEvent)
        .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

    releases.forEach((release, index) => {
        if (!release.completedAt) {
            const event = releaseEvents[index];
            if (event) approvers.set(release.majorVersion, event);
            return;
        }
        const completedMs = new Date(release.completedAt).getTime();
        const event = releaseEvents
            .filter((item) => new Date(item.timestamp).getTime() <= completedMs + 60_000)
            .at(-1);
        if (event) approvers.set(release.majorVersion, event);
    });

    return approvers;
}

export function DocumentVersionsPanel({instance, compact = false, forceShow = false}: Props) {
    const {t, l} = useTranslate("workflow");
    const releases = useMemo(() => collectReleasedDocumentVersions(instance), [instance]);
    const workingLabel = useMemo(
        () => resolveWorkingDocumentLabel(instance, releases),
        [instance, releases],
    );
    const workingUnchanged = workingMatchesLatestRelease(workingLabel, releases);
    const status = getLocalStringField(instance.fields, "StatusBadge");

    const canViewHistory = instance.permissions.includes("ViewHistory");
    const needsHistory = releases.length > 0 && canViewHistory;
    const [loadHistory, setLoadHistory] = useState(false);
    const {data: history, isFetching: historyLoading} = instancesEndpoints.getHistory.useQuery(
        instance.id,
        {skip: !needsHistory || !loadHistory},
    );

    const approvers = useMemo(() => matchApprovers(releases, history), [history, releases]);

    if (!forceShow && releases.length === 0 && !workingLabel) return null;

    return (
        <div className="flex flex-col gap-4">
            {!compact && (
                <Heading as="h3" size="sm" className="font-semibold">
                    {t("document_versions.title")}
                </Heading>
            )}
            {!workingUnchanged && (workingLabel || status) && (
                <div className="bg-grey-50 flex flex-col gap-1 rounded-sm border border-grey-200 p-4">
                    <Text fontWeight="semibold">{t("document_versions.working_heading")}</Text>
                    {workingLabel && (
                        <Text>{t("document_versions.working_label", {label: workingLabel})}</Text>
                    )}
                    {status && (
                        <Text>
                            {t("document_versions.status")}:{" "}
                            {typeof status === "string" ? status : l(status)}
                        </Text>
                    )}
                </div>
            )}
            {releases.length > 0 && (
                <div
                    className="flex flex-col"
                    onFocusCapture={() => setLoadHistory(true)}
                    onMouseEnter={() => setLoadHistory(true)}
                >
                    <Text className="pb-2 font-semibold">
                        {t("document_versions.released_heading")}
                    </Text>
                    {releases
                        .slice()
                        .reverse()
                        .map((release, index, arr) => (
                            <div key={release.stepVersionNumber}>
                                {index > 0 && <Separator />}
                                <Disclosure
                                    border="none"
                                    shadow="none"
                                    defaultExpanded={index === 0}
                                >
                                    <Disclosure.Header nested>
                                        <div className="flex w-full flex-col items-start gap-2 sm:flex-row sm:items-center sm:justify-between">
                                            <Heading as="h4" size="sm" className="font-semibold">
                                                {t("document_versions.released_version", {
                                                    label: release.versionLabel,
                                                })}
                                            </Heading>
                                            {release.completedAt && (
                                                <Text as="span" size="sm">
                                                    {formatDateTimeShort(
                                                        release.completedAt,
                                                        i18n.language,
                                                    )}
                                                </Text>
                                            )}
                                        </div>
                                    </Disclosure.Header>
                                    <Disclosure.Content padding="none">
                                        <div className="flex flex-col gap-2 pt-2 pb-4">
                                            {approvers.get(release.majorVersion)?.user && (
                                                <Text>
                                                    <Text as="span" fontWeight="semibold">
                                                        {t("history.by")}:
                                                    </Text>{" "}
                                                    {
                                                        approvers.get(release.majorVersion)!.user
                                                            .displayName
                                                    }
                                                </Text>
                                            )}
                                            {historyLoading &&
                                                !approvers.get(release.majorVersion) && (
                                                    <Text className="italic" size="sm">
                                                        {t("document_versions.loading_approver")}
                                                    </Text>
                                                )}
                                            {release.releaseReason && (
                                                <Text className="wrap-anywhere">
                                                    <Text as="span" fontWeight="semibold">
                                                        {t("document_versions.release_reason")}:
                                                    </Text>{" "}
                                                    {release.releaseReason}
                                                </Text>
                                            )}
                                        </div>
                                    </Disclosure.Content>
                                </Disclosure>
                                {index === arr.length - 1 && <Separator />}
                            </div>
                        ))}
                </div>
            )}
            {forceShow && releases.length === 0 && (
                <Text className="italic">{t("document_versions.releases_unavailable")}</Text>
            )}
        </div>
    );
}
