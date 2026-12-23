import {MarkdownRenderer} from "~/components/MarkdownRenderer.tsx";
import {type LocalString, useTranslate} from "~/hooks/useTranslate";

export function TextElement({text}: {text?: LocalString}) {
    const {l} = useTranslate("workflow");
    const content = l(text);
    if (!content) return null;

    return (
        <div className="flex flex-col gap-2">
            <MarkdownRenderer>{content}</MarkdownRenderer>
        </div>
    );
}
