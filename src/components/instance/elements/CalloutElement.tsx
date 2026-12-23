import {Callout, type CalloutType} from "@uva-fnwi/datanose-ui";

import {MarkdownRenderer} from "~/components/MarkdownRenderer.tsx";
import {useTranslate} from "~/hooks/useTranslate";
import type {Callout as FormCallout} from "~/store/api/types/submissions";

export function CalloutElement({callout}: {callout?: FormCallout}) {
    const {l} = useTranslate("workflow");
    if (!callout?.variant) return null;

    return (
        <Callout type={callout.variant.toLowerCase() as CalloutType} header={l(callout.title)}>
            {callout.text && (
                <MarkdownRenderer className="leading-tight">{l(callout.text)}</MarkdownRenderer>
            )}
        </Callout>
    );
}
