import {useTranslate} from "~/hooks/useTranslate";
import {useGetSettingsQuery} from "~/store/api/settingsApi";
import type {PersonalPageUiSettings} from "~/store/api/types/settings";

/**
 * Personal-page copy.
 *
 * Deployment-specific strings come from workflow-config `Settings.yaml` →
 * `ui.personalPage` via GET /Settings. workflow-ui provides generic fallbacks
 * when settings are absent so a milestones-oriented locale file cannot leak
 * into this deployment.
 */
export function usePersonalPageCopy(personalPage?: PersonalPageUiSettings | null) {
    const {l} = useTranslate("common");
    const {t: screensT} = useTranslate("screens");
    const {data: settings} = useGetSettingsQuery();
    const configured = personalPage ?? settings?.ui?.personalPage;

    return {
        title: (configured?.title && l(configured.title)) || screensT("title"),
        primaryColumn:
            (configured?.primaryColumn && l(configured.primaryColumn)) || screensT("columns.title"),
    };
}
