import type {InstanceHistoryItem, WorkflowInstance} from "~/store/api/types/instances.ts";
import {
    collectReleasedDocumentVersions,
    type ReleasedDocumentVersion,
    resolveWorkingDocumentLabel,
} from "~/utils/documentVersions.ts";
import {
    getDocumentVersionsSettings,
    instanceUsesDocumentVersionHistory,
} from "~/utils/documentVersionsConfig.ts";

export type ApplicationHistoryRow = InstanceHistoryItem & {
    documentVersionLabel?: string;
};

export type ApplicationHistoryGroup = {
    id: string;
    versionLabel: string | null;
    releaseReason: string | null;
    releaseText: string | null;
    releasedAt: string | null;
    releasedBy: string | null;
    items: ApplicationHistoryRow[];
};

function isDocumentReleaseEvent(item: InstanceHistoryItem): boolean {
    if (item.type !== "Event") return false;
    const en = item.title?.en?.toLowerCase() ?? "";
    const nl = item.title?.nl?.toLowerCase() ?? "";
    return en.includes("document version released") || nl.includes("documentversie vrijgegeven");
}

function sameMinute(a: string, b: string): boolean {
    return Math.abs(new Date(a).getTime() - new Date(b).getTime()) <= 60_000;
}

function eventTitleEn(item: InstanceHistoryItem): string {
    return item.title?.en?.trim() ?? "";
}

function isBareAssuranceEvent(
    item: InstanceHistoryItem,
    all: InstanceHistoryItem[],
    bareTitles: Set<string>,
): boolean {
    if (item.type !== "Event") return false;
    const en = eventTitleEn(item);
    if (!bareTitles.has(en)) return false;

    if (en === "DocumentRelease" || en === "DocumentReleased") {
        return all.some(
            (other) =>
                other.id !== item.id &&
                isDocumentReleaseEvent(other) &&
                sameMinute(other.timestamp, item.timestamp),
        );
    }

    // Internal step/event ids (Spine, Security, …) must not appear as standalone history rows.
    return true;
}

function isHiddenFormSubmissionEvent(item: InstanceHistoryItem, hiddenForms: Set<string>): boolean {
    if (item.type !== "Event" || !item.sourceForm) return false;
    return hiddenForms.has(item.sourceForm);
}

function isHiddenPropertyEdit(item: InstanceHistoryItem, hiddenProperties: Set<string>): boolean {
    if (item.type !== "Property" || !item.propertyHistory) return false;
    const name = item.propertyHistory.question.name;
    if (hiddenProperties.has(name)) return true;
    return [...hiddenProperties].some(
        (hidden) => hidden.includes(".") && name.startsWith(`${hidden}.`),
    );
}

function isNoiseApplicationHistoryItem(
    item: InstanceHistoryItem,
    all: InstanceHistoryItem[],
    hiddenProperties: Set<string>,
    bareTitles: Set<string>,
    hiddenFormSubmissions: Set<string>,
    hideReleaseEvents: boolean,
): boolean {
    if (hideReleaseEvents && isDocumentReleaseEvent(item)) return true;
    if (isHiddenFormSubmissionEvent(item, hiddenFormSubmissions)) return true;
    if (isHiddenPropertyEdit(item, hiddenProperties)) return true;
    return isBareAssuranceEvent(item, all, bareTitles);
}

function resolveReleasedByDisplayName(
    registerBy: string | null | undefined,
    approverFromHistory: string | undefined,
): string | null {
    const candidate = registerBy ?? approverFromHistory ?? null;
    if (!candidate) return null;
    if (/^[a-f0-9]{24}$/i.test(candidate)) {
        return approverFromHistory && !/^[a-f0-9]{24}$/i.test(approverFromHistory)
            ? approverFromHistory
            : null;
    }
    return candidate;
}

function releaseTimeMs(release: ReleasedDocumentVersion): number | null {
    if (!release.completedAt) return null;
    return new Date(release.completedAt).getTime();
}

/** Latest release effective at timestamp; -1 before the first release (draft). */
export function resolveHistoryReleaseIndex(
    releases: ReleasedDocumentVersion[],
    timestamp: string,
): number {
    const t = new Date(timestamp).getTime();
    let index = -1;
    for (let i = 0; i < releases.length; i++) {
        const releaseMs = releaseTimeMs(releases[i]);
        if (releaseMs == null) continue;
        if (t + 60_000 >= releaseMs) index = i;
    }
    return index;
}

export function filterApplicationHistory(
    instance: WorkflowInstance,
    items: InstanceHistoryItem[],
): ApplicationHistoryRow[] {
    if (!instanceUsesDocumentVersionHistory(instance)) return items;

    const settings = getDocumentVersionsSettings(instance)!;
    const hiddenProperties = new Set(settings.historyHiddenProperties);
    const bareTitles = new Set(settings.historyHideBareEvents);
    const hiddenForms = new Set(settings.historyHideFormSubmissions);
    const releases = collectReleasedDocumentVersions(instance);

    return items
        .filter(
            (item) =>
                !isNoiseApplicationHistoryItem(
                    item,
                    items,
                    hiddenProperties,
                    bareTitles,
                    hiddenForms,
                    true,
                ),
        )
        .map((item): ApplicationHistoryRow => {
            const documentVersionLabel = resolveDocumentVersionLabelAtTime(
                releases,
                item.timestamp,
            );
            return documentVersionLabel ? {...item, documentVersionLabel} : item;
        });
}

function resolveDocumentVersionLabelAtTime(
    releases: ReleasedDocumentVersion[],
    timestamp: string,
): string | undefined {
    const index = resolveHistoryReleaseIndex(releases, timestamp);
    if (index < 0) return undefined;
    return releases[index]?.versionLabel;
}

export function groupApplicationHistory(
    instance: WorkflowInstance,
    rows: ApplicationHistoryRow[],
    releaseApprovers?: Map<number, string>,
): ApplicationHistoryGroup[] {
    const releases = collectReleasedDocumentVersions(instance);
    const sortedRows = [...rows].sort(
        (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
    );

    const workingLabel = resolveWorkingDocumentLabel(instance, releases);
    const lastReleaseMs = releases.length > 0 ? releaseTimeMs(releases.at(-1)!) : null;

    const buckets = new Map<string, ApplicationHistoryRow[]>();
    const ensure = (key: string) => {
        if (!buckets.has(key)) buckets.set(key, []);
        return buckets.get(key)!;
    };

    for (const row of sortedRows) {
        const t = new Date(row.timestamp).getTime();
        if (lastReleaseMs != null && t > lastReleaseMs + 60_000) {
            ensure("working").push(row);
            continue;
        }
        const releaseIndex = resolveHistoryReleaseIndex(releases, row.timestamp);
        if (releaseIndex < 0) {
            if (releases.length > 0) {
                ensure(`release-${releases[0].majorVersion}`).push(row);
            } else {
                ensure("draft").push(row);
            }
            continue;
        }
        ensure(`release-${releases[releaseIndex].majorVersion}`).push(row);
    }

    const groups: ApplicationHistoryGroup[] = [];

    if (buckets.has("working")) {
        groups.push({
            id: "working",
            versionLabel: workingLabel ?? null,
            releaseReason: null,
            releaseText: null,
            releasedAt: null,
            releasedBy: null,
            items: buckets.get("working")!,
        });
    }

    for (let i = releases.length - 1; i >= 0; i--) {
        const release = releases[i];
        const key = `release-${release.majorVersion}`;
        const registerRow = instance.documentVersionReleases?.find(
            (entry) => entry.majorVersion === release.majorVersion,
        );
        groups.push({
            id: key,
            versionLabel: release.versionLabel,
            releaseReason: release.releaseReason,
            releaseText: release.releaseText ?? registerRow?.releaseNote ?? null,
            releasedAt: registerRow?.releasedAt ?? release.completedAt,
            releasedBy: resolveReleasedByDisplayName(
                registerRow?.releasedBy,
                releaseApprovers?.get(release.majorVersion),
            ),
            items: buckets.get(key) ?? [],
        });
    }

    const draftItems = buckets.get("draft");
    if (releases.length === 0 && draftItems?.length) {
        groups.push({
            id: "draft",
            versionLabel: null,
            releaseReason: null,
            releaseText: null,
            releasedAt: null,
            releasedBy: null,
            items: draftItems,
        });
    }

    return groups;
}
