import {useState} from "react";

import {linkClassGenerator} from "@uva-fnwi/datanose-ui";

import {MarkdownRenderer} from "~/components/MarkdownRenderer.tsx";
import {useTranslate} from "~/hooks/useTranslate";
import type {PageElement} from "~/store/api/types/submissions";

export function TextElement({text, collapsible}: Pick<PageElement, "text" | "collapsible">) {
    const {l} = useTranslate("workflow");
    const [expanded, setExpanded] = useState(false);
    const content = l(text);
    if (!content) return null;

    const body = (
        <div className="flex flex-col gap-2">
            <MarkdownRenderer>{content}</MarkdownRenderer>
        </div>
    );
    if (!collapsible) return body;

    return (
        <>
            <button
                type="button"
                className={`self-start text-left ${linkClassGenerator({intent: "destructive", underline: true})}`}
                aria-expanded={expanded}
                onClick={() => setExpanded((open) => !open)}
            >
                {l(expanded ? collapsible.collapse : collapsible.expand)}
            </button>
            {expanded && body}
        </>
    );
}
