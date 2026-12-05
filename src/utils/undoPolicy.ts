import type {LocalString} from "~/hooks/useTranslate.ts";
import type {UndoCandidate, WorkflowInstance} from "~/store/api/types/instances.ts";
import {instanceUsesDocumentVersionHistory} from "~/utils/documentVersionsConfig.ts";

function titleText(
    title: LocalString | undefined,
    l: (value?: LocalString) => string | undefined,
): string {
    return (l(title) ?? title?.en ?? title?.nl ?? "").toLowerCase();
}

/** Document releases must not be reversed from the dossier UI (use audit trail only). */
export function shouldOfferStepUndo(
    instance: WorkflowInstance,
    stepId: string,
    candidate: UndoCandidate,
    l: (value?: LocalString) => string | undefined,
): boolean {
    if (!instanceUsesDocumentVersionHistory(instance)) return true;
    if (stepId === "Review" || stepId === "Approved") return false;
    const source = titleText(candidate.sourceTitle, l);
    if (source.includes("release document") || source.includes("documentversie vrijgeven"))
        return false;
    return true;
}
