import {useState} from "react";

import {Disclosure, Heading, Link, Text, Tooltip} from "@uva-fnwi/datanose-ui";
import i18n from "i18next";

import {useTranslate} from "~/hooks/useTranslate.ts";
import type {InstanceHistoryItem} from "~/store/api/types/instances.ts";
import type {ApplicationHistoryGroup, ApplicationHistoryRow} from "~/utils/applicationHistory.ts";
import {formatDateTimeShort} from "~/utils/formatDate.ts";

type Props = {
    groups: ApplicationHistoryGroup[];
    onSelectItem: (item: InstanceHistoryItem) => void;
};

export function ApplicationHistoryGrouped({groups, onSelectItem}: Props) {
    const {t} = useTranslate("workflow");

    if (groups.length === 0) {
        return <Text className="italic">{t("history.empty")}</Text>;
    }

    const isClickable = (item: InstanceHistoryItem) =>
        item.type === "Property" || item.type === "Undo";

    return (
        <div className="flex flex-col gap-3">
            {groups.map((group) => (
                <VersionGroupDisclosure
                    key={group.id}
                    group={group}
                    isClickable={isClickable}
                    onSelectItem={onSelectItem}
                />
            ))}
        </div>
    );
}

function VersionGroupDisclosure({
    group,
    isClickable,
    onSelectItem,
}: {
    group: ApplicationHistoryGroup;
    isClickable: (item: InstanceHistoryItem) => boolean;
    onSelectItem: (item: InstanceHistoryItem) => void;
}) {
    const {t, l} = useTranslate("workflow");
    const [expanded, setExpanded] = useState(group.id !== "draft");
    const isReleaseGroup = group.id.startsWith("release-");

    const heading = groupHeading(t, group);
    const releaseNote = group.releaseText ?? group.releaseReason;

    return (
        <Disclosure isExpanded={expanded} onExpandedChange={setExpanded}>
            <Disclosure.Header>
                <div className="flex w-full flex-col items-start gap-1 py-1">
                    <Heading as="h4" size="sm" className="font-semibold">
                        {heading}
                    </Heading>
                    {isReleaseGroup && <ReleaseMetadata group={group} releaseNote={releaseNote} />}
                    {group.items.length > 0 && (
                        <Text size="sm" intent="secondary">
                            {t("history.group_entry_count", {count: group.items.length})}
                        </Text>
                    )}
                </div>
            </Disclosure.Header>
            <Disclosure.Content padding="none">
                <HistoryEntryList
                    items={group.items}
                    isClickable={isClickable}
                    onSelectItem={onSelectItem}
                    l={l}
                />
            </Disclosure.Content>
        </Disclosure>
    );
}

function ReleaseMetadata({
    group,
    releaseNote,
}: {
    group: ApplicationHistoryGroup;
    releaseNote: string | null;
}) {
    const {t} = useTranslate("workflow");

    return (
        <div className="flex w-full flex-col gap-1 pt-1">
            {group.releasedAt && (
                <Text size="sm" intent="secondary">
                    {t("history.group_released_at", {
                        date: formatDateTimeShort(group.releasedAt, i18n.language),
                    })}
                </Text>
            )}
            {group.releasedBy && (
                <Text size="sm" intent="secondary">
                    {t("history.group_released_by", {name: group.releasedBy})}
                </Text>
            )}
            {releaseNote ? (
                <Text size="sm" className="pt-1 wrap-anywhere whitespace-pre-wrap">
                    {releaseNote}
                </Text>
            ) : (
                <Text size="sm" intent="secondary" className="italic">
                    {t("history.group_release_note_missing")}
                </Text>
            )}
        </div>
    );
}

function groupHeading(
    t: (key: string, options?: Record<string, unknown>) => string,
    group: ApplicationHistoryGroup,
): string {
    if (group.id === "draft") return t("history.group_draft");
    if (group.id === "working") {
        return group.versionLabel
            ? t("history.group_working", {version: group.versionLabel})
            : t("history.group_working_unknown");
    }
    return t("history.group_released", {version: group.versionLabel ?? "—"});
}

function HistoryEntryList({
    items,
    isClickable,
    onSelectItem,
    l,
}: {
    items: ApplicationHistoryRow[];
    isClickable: (item: InstanceHistoryItem) => boolean;
    onSelectItem: (item: InstanceHistoryItem) => void;
    l: ReturnType<typeof useTranslate>["l"];
}) {
    if (items.length === 0) {
        return null;
    }

    return (
        <ul className="divide-y divide-grey-200 border-t border-grey-200">
            {items.map((item) => (
                <li
                    key={item.id}
                    className="grid gap-2 px-4 py-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]"
                >
                    <div>
                        {isClickable(item) ? (
                            <Link className="underline" onClick={() => onSelectItem(item)}>
                                {l(item.title) || "—"}
                            </Link>
                        ) : (
                            <Text className="wrap-anywhere">{l(item.title) || "—"}</Text>
                        )}
                    </div>
                    <Text size="sm">{formatDateTimeShort(item.timestamp, i18n.language)}</Text>
                    <Tooltip content={item.user?.email ?? ""} className="w-fit">
                        <Text size="sm">{item.user?.displayName ?? "—"}</Text>
                    </Tooltip>
                </li>
            ))}
        </ul>
    );
}
