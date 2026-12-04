import type {LocalString} from "~/hooks/useTranslate";
import type {UiGroupSettings} from "~/store/api/types/settings";

export type SectionGroup<T> = {
    id: string;
    title: string;
    order: number;
    items: T[];
};

/** Stable section order: registry `order` first, then unregistered ids alphabetically. */
export function orderSectionIds(
    presentIds: Iterable<string>,
    groups: Record<string, UiGroupSettings> | null | undefined,
): string[] {
    const present = new Set(presentIds);
    const registryOrder = groups
        ? Object.entries(groups)
              .map(([id, settings]) => ({
                  id,
                  order: settings.order ?? Number.MAX_SAFE_INTEGER,
              }))
              .sort((left, right) => left.order - right.order || left.id.localeCompare(right.id))
              .map((row) => row.id)
        : [];

    return [
        ...registryOrder.filter((id) => present.has(id)),
        ...[...present].filter((id) => !registryOrder.includes(id)).sort(),
    ];
}

export function bucketBySectionId<T>(items: T[], resolveId: (item: T) => string): Map<string, T[]> {
    const buckets = new Map<string, T[]>();
    for (const item of items) {
        const id = resolveId(item);
        const bucket = buckets.get(id) ?? [];
        bucket.push(item);
        buckets.set(id, bucket);
    }
    return buckets;
}

export function buildSectionGroups<T>(
    items: T[],
    resolveId: (item: T) => string,
    groups: Record<string, UiGroupSettings> | null | undefined,
    resolveTitle: (groupId: string, configured?: LocalString | null) => string,
): SectionGroup<T>[] {
    const buckets = bucketBySectionId(items, resolveId);
    const orderedIds = orderSectionIds(buckets.keys(), groups);

    return orderedIds.map((id, index) => ({
        id,
        title: resolveTitle(id, groups?.[id]?.title),
        order: groups?.[id]?.order ?? index,
        items: buckets.get(id)!,
    }));
}
