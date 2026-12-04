import {LoadingSpinner, Text} from "@uva-fnwi/datanose-ui";

import {useTranslate} from "~/hooks/useTranslate.ts";
import {instancesEndpoints} from "~/store/api/instancesApi.ts";
import type {WorkflowInstance} from "~/store/api/types/instances.ts";
import {
    collectReleasedDocumentVersions,
    resolveLatestReleasedDocumentLabel,
    resolveWorkingDocumentLabel,
    workingMatchesLatestRelease,
} from "~/utils/documentVersions.ts";

type Props = {
    instanceId?: string;
    applicationInstance?: WorkflowInstance;
};

function isMeaningfulFieldValue(value: unknown): boolean {
    if (value == null) return false;
    if (typeof value === "string") {
        const trimmed = value.trim();
        return trimmed.length > 0 && trimmed !== "—" && trimmed !== "-";
    }
    if (typeof value === "number" || typeof value === "boolean") return true;
    if (Array.isArray(value)) return value.length > 0;
    if (typeof value === "object" && ("en" in value || "nl" in value)) {
        const localized = value as {en?: string; nl?: string};
        return (localized.en?.trim().length ?? 0) > 0 || (localized.nl?.trim().length ?? 0) > 0;
    }
    const text = String(value).trim();
    return text.length > 0 && text !== "—" && text !== "-";
}

export function InstanceHeaderDescription({instanceId, applicationInstance}: Props) {
    const {t, l} = useTranslate("workflow");
    const {data: instance, isLoading} = instancesEndpoints.getInstance.useQuery(instanceId ?? "", {
        skip: !instanceId,
    });

    const resolved = applicationInstance ?? instance;

    if (!instanceId || !resolved) return null;
    if (isLoading && !applicationInstance) {
        return <LoadingSpinner size="xs" />;
    }

    const parts: string[] = [];

    resolved.fields
        .filter((f) => f.isHighlighted && isMeaningfulFieldValue(f.value))
        .sort((a, b) => (a.order ?? Number.MAX_SAFE_INTEGER) - (b.order ?? Number.MAX_SAFE_INTEGER))
        .forEach((f) => {
            const title = l(f.title);
            const value =
                typeof f.value === "string"
                    ? f.value
                    : f.value != null && typeof f.value === "object" && "en" in f.value
                      ? (l(f.value as Parameters<typeof l>[0]) ?? "")
                      : String(f.value);
            parts.push(`${title}: ${value}`);
        });

    if (applicationInstance) {
        const releases = collectReleasedDocumentVersions(applicationInstance);
        const workingLabel = resolveWorkingDocumentLabel(applicationInstance, releases);
        const latestLabel = resolveLatestReleasedDocumentLabel(releases);
        const unchanged = workingMatchesLatestRelease(workingLabel, releases);

        if (latestLabel) {
            parts.push(t("instance.document.latest_release", {version: latestLabel}));
        }
        if (workingLabel && (!unchanged || !latestLabel)) {
            parts.push(t("instance.document.working_copy", {version: workingLabel}));
        } else if (workingLabel && unchanged) {
            parts.push(t("instance.document.working_unchanged"));
        }
    }

    if (parts.length === 0) return null;

    return <Text>{parts.join(" · ")}</Text>;
}
