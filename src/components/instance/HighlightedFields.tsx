import {LoadingSpinner, Text} from "@uva-fnwi/datanose-ui";

import {useTranslate} from "~/hooks/useTranslate.ts";
import {instancesEndpoints} from "~/store/api/instancesApi.ts";

interface HighlightedFieldsProps {
    instanceId?: string;
}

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

export function HighlightedFields({instanceId}: HighlightedFieldsProps) {
    const {l} = useTranslate("workflow");
    const {data: instance, isLoading} = instancesEndpoints.getInstance.useQuery(instanceId ?? "", {
        skip: !instanceId,
    });

    if (!instance) return;

    if (isLoading) {
        return <LoadingSpinner size="xs" />;
    }

    const highlightedFields = instance.fields
        .filter((f) => f.isHighlighted && isMeaningfulFieldValue(f.value))
        .sort(
            (a, b) => (a.order ?? Number.MAX_SAFE_INTEGER) - (b.order ?? Number.MAX_SAFE_INTEGER),
        );

    if (highlightedFields.length === 0) return;

    const description = highlightedFields
        .map((f) => {
            const title = l(f.title);
            const value =
                typeof f.value === "string"
                    ? f.value
                    : f.value != null && typeof f.value === "object" && "en" in f.value
                      ? (l(f.value as Parameters<typeof l>[0]) ?? "")
                      : String(f.value);
            return `${title}: ${value}`;
        })
        .join(" | ");

    return <Text>{description}</Text>;
}
