import type {LocalString} from "~/hooks/useTranslate";
import type {WorkflowStep} from "~/store/api/types/instances";
import type {UiGroupSettings} from "~/store/api/types/settings";
import {DEFAULT_OVERVIEW_SECTION_ID} from "~/utils/overviewEntries";
import {buildSectionGroups, type SectionGroup} from "~/utils/sectionGroups";

export type WorkflowStepGroup = SectionGroup<WorkflowStep>;

export function groupWorkflowSteps(
    steps: WorkflowStep[],
    groups: Record<string, UiGroupSettings> | null | undefined,
    resolveTitle: (groupId: string, configured?: LocalString | null) => string,
): WorkflowStepGroup[] {
    return buildSectionGroups(
        steps,
        (step) => step.group || DEFAULT_OVERVIEW_SECTION_ID,
        groups,
        resolveTitle,
    );
}
