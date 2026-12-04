import {Separator} from "@uva-fnwi/datanose-ui";

import {VersionCard} from "~/components/instance/VersionCard.tsx";
import type {WorkflowStepVersion} from "~/store/api/types/instances.ts";
import {sortStepVersionsByNumber} from "~/utils/stepVersions.ts";
import {hasSubmissionContent} from "~/utils/submissionUtils.ts";

type Props = {
    versions: WorkflowStepVersion[];
    instanceId: string;
    defaultExpandFirst: boolean;
    documentVersionForAttempt?: (attemptNumber: number) => string | undefined;
};

export const VersionHistory = ({
    versions,
    instanceId,
    defaultExpandFirst,
    documentVersionForAttempt,
}: Props) => {
    const visibleVersions = sortStepVersionsByNumber(versions).filter((version) =>
        version.submissions.some(hasSubmissionContent),
    );
    if (visibleVersions.length === 0) return null;

    return (
        <div className="flex flex-col">
            {visibleVersions.map((v, index, arr) => (
                <div key={v.versionNumber}>
                    {index > 0 && <Separator />}
                    <VersionCard
                        version={v}
                        instanceId={instanceId}
                        isExpandedByDefault={
                            defaultExpandFirst && index === visibleVersions.length - 1
                        }
                        documentVersionLabel={documentVersionForAttempt?.(v.versionNumber)}
                    />
                    {index === arr.length - 1 && <Separator />}
                </div>
            ))}
        </div>
    );
};
