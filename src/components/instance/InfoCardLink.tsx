import {Icon, Link, Text} from "@uva-fnwi/datanose-ui";

import type {InfoCardItem} from "~/store/api/types/instances.ts";

interface InfoCardLinkProps {
    type: InfoCardItem["type"] | "Field" | "Url";
    label: string | undefined;
    href: string | null | undefined;
    error?: string | null;
}

export function InfoCardLink({type, label, href, error}: InfoCardLinkProps) {
    if (error)
        return (
            <Text>
                {label} {error}
            </Text>
        );
    if (!href?.trim()) return type === "Field" ? <Text>{label}</Text> : null;

    if (type === "Field")
        return (
            <Link href={href} underline className="wrap-anywhere">
                {label}
            </Link>
        );

    if (type === "Url")
        return (
            <div className="flex flex-col gap-1">
                <Text fontWeight="semibold">{label}</Text>
                <Link
                    underline
                    className="break-all"
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                >
                    {href.replace(/^https?:\/\//, "")}
                </Link>
            </div>
        );

    const download = type === "Download";
    return (
        <div className="flex items-center gap-1">
            <Icon name={download ? "download-line" : "link-line"} className="min-w-5" />
            <Link
                href={href}
                underline
                target="_blank"
                className="wrap-anywhere"
                download={download}
            >
                {label}
            </Link>
        </div>
    );
}
