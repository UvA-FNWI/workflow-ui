import type {LocalString} from "~/hooks/useTranslate";
import type {WorkflowDefinition} from "~/store/api/types/workflowDefinitions.ts";

type ResolveInstanceDisplayTitleOptions = {
    instanceTitle?: string | null;
    courseName?: LocalString | string | null;
    workflowDefinition?: Pick<WorkflowDefinition, "title"> | null;
    t: (key: string, options?: Record<string, string>) => string;
    l: (value?: LocalString | null) => string | undefined;
};

/** Resolved header/list title when the API instance title template is still empty (e.g. before Start). */
export function resolveInstanceDisplayTitle({
    instanceTitle,
    courseName,
    workflowDefinition,
    t,
    l,
}: ResolveInstanceDisplayTitleOptions): string {
    const fromApi = instanceTitle?.trim();
    if (fromApi) return fromApi;

    const course =
        typeof courseName === "string" ? courseName.trim() : (l(courseName ?? null) ?? "").trim();
    if (course) return course;

    const workflowTitle = (l(workflowDefinition?.title ?? null) ?? "").trim();
    if (workflowTitle) {
        return t("instance.untitled_workflow", {workflow: workflowTitle});
    }

    return t("instance.untitled");
}
