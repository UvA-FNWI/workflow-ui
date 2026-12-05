import type {InstanceHistoryItem} from "~/store/api/types/instances.ts";
import type {ReleasedDocumentVersion} from "~/utils/documentVersions.ts";

function isDocumentReleaseEvent(item: InstanceHistoryItem): boolean {
    if (item.type !== "Event") return false;
    const en = item.title?.en?.toLowerCase() ?? "";
    const nl = item.title?.nl?.toLowerCase() ?? "";
    return en.includes("document version released") || nl.includes("documentversie vrijgegeven");
}

export function matchReleaseApprovers(
    releases: ReleasedDocumentVersion[],
    history: InstanceHistoryItem[] | undefined,
): Map<number, string> {
    const approvers = new Map<number, string>();
    if (!history?.length) return approvers;

    const releaseEvents = history
        .filter(isDocumentReleaseEvent)
        .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

    releases.forEach((release, index) => {
        if (!release.completedAt) {
            const event = releaseEvents[index];
            if (event?.user?.displayName)
                approvers.set(release.majorVersion, event.user.displayName);
            return;
        }
        const completedMs = new Date(release.completedAt).getTime();
        const event = releaseEvents
            .filter((item) => new Date(item.timestamp).getTime() <= completedMs + 60_000)
            .at(-1);
        if (event?.user?.displayName) approvers.set(release.majorVersion, event.user.displayName);
    });

    return approvers;
}
