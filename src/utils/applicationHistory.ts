import type {InstanceHistoryItem, WorkflowInstance} from "~/store/api/types/instances.ts";
import {isApplicationWorkflow} from "~/utils/applicationContentSteps.ts";
import {collectReleasedDocumentVersions} from "~/utils/documentVersions.ts";

/** Property paths that clutter IB&P audit without adding governance signal. */
const NOISE_PROPERTY_PATHS = new Set([
    "DocumentWorkingMinor",
    "DocumentVersionLabel",
    "DocumentReleaseLog",
    "OpenMessageThreadCount",
]);

function isDocumentReleaseEvent(item: InstanceHistoryItem): boolean {
    if (item.type !== "Event") return false;
    const en = item.title?.en?.toLowerCase() ?? "";
    const nl = item.title?.nl?.toLowerCase() ?? "";
    return en.includes("document version released") || nl.includes("documentversie vrijgegeven");
}

export function filterApplicationHistory(
    instance: WorkflowInstance,
    items: InstanceHistoryItem[],
): InstanceHistoryItem[] {
    if (!isApplicationWorkflow(instance)) return items;

    const releases = collectReleasedDocumentVersions(instance);
    const releaseTimes = releases
        .map((release) => (release.completedAt ? new Date(release.completedAt).getTime() : null))
        .filter((time): time is number => time != null)
        .sort((a, b) => a - b);

    return items
        .filter((item) => {
            if (item.type === "Property" && item.propertyHistory) {
                const path = item.propertyHistory.question.name;
                if (NOISE_PROPERTY_PATHS.has(path)) return false;
            }
            return true;
        })
        .map((item) => {
            if (!isDocumentReleaseEvent(item)) return item;
            const time = new Date(item.timestamp).getTime();
            const index = releaseTimes.findIndex(
                (releaseTime) => Math.abs(releaseTime - time) <= 60_000,
            );
            const label =
                index >= 0 ? releases[index]?.versionLabel : releases.at(-1)?.versionLabel;
            if (!label) return item;
            return {
                ...item,
                title: {
                    en: `${item.title?.en ?? "Document version released"} (${label})`,
                    nl: `${item.title?.nl ?? "Documentversie vrijgegeven"} (${label})`,
                },
            };
        });
}
