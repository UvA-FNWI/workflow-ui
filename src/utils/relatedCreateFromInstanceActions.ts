import type {LocalString} from "~/hooks/useTranslate";
import type {Action} from "~/store/api/types/instances";

/** Parent collection property → child workflow definition name (IB&P assessments). */
const CREATE_RELATED_WORKFLOW_BY_PROPERTY: Record<string, string> = {
    DpiaAssessments: "DpiaAssessment",
    DpiaWaivers: "DpiaWaiver",
    LiaAssessments: "LiaAssessment",
    DtiaAssessments: "DtiaAssessment",
    TprmAssessments: "TprmAssessment",
    BomAssessments: "BomAssessment",
};

export type CreatableRelatedAssessment = {
    workflowDefinition: string;
    titleLabel: string;
    menuId: string;
};

export function resolveCreatableRelatedFromInstanceActions(
    actions: Action[],
    resolveTitle: (title: LocalString) => string,
): CreatableRelatedAssessment[] {
    return actions
        .filter((action) => action.type === "CreateInstance" && action.property != null)
        .map((action) => {
            const workflowDefinition = CREATE_RELATED_WORKFLOW_BY_PROPERTY[action.property!];
            if (!workflowDefinition) return null;
            const titleLabel = resolveTitle(action.title).trim() || workflowDefinition;
            return {
                workflowDefinition,
                titleLabel,
                menuId: action.id,
            };
        })
        .filter((item): item is CreatableRelatedAssessment => item != null)
        .sort((left, right) => left.titleLabel.localeCompare(right.titleLabel));
}
