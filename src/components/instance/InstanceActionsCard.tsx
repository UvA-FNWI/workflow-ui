import {Card} from "@uva-fnwi/datanose-ui";

import {DocumentVersionsPanel} from "~/components/instance/DocumentVersionsPanel.tsx";
import type {WorkflowInstance} from "~/store/api/types/instances.ts";
import {applicationShowsDocumentRegister} from "~/utils/applicationContentSteps.ts";
import {collectReleasedDocumentVersions} from "~/utils/documentVersions.ts";
import {instanceUsesDocumentVersionHistory} from "~/utils/documentVersionsConfig.ts";

type Props = {
    instance: WorkflowInstance;
};

/** Sidebar document register when YAML has no documentVersions block (legacy). */
export function InstanceActionsCard({instance}: Props) {
    if (instanceUsesDocumentVersionHistory(instance)) {
        return null;
    }

    const showRegister = applicationShowsDocumentRegister(instance);
    const releases = collectReleasedDocumentVersions(instance);
    const registerForceShow = showRegister && releases.length === 0;

    if (!showRegister) {
        return null;
    }

    return (
        <Card>
            <DocumentVersionsPanel instance={instance} compact forceShow={registerForceShow} />
        </Card>
    );
}
