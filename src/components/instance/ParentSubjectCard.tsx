import {Card, Heading, Skeleton, Text} from "@uva-fnwi/datanose-ui";

import {VersionedLink} from "~/components/VersionedLink";
import {useTranslate} from "~/hooks/useTranslate";
import {instancesEndpoints} from "~/store/api/instancesApi";

type Props = {
    parentId: string;
};

export function ParentSubjectCard({parentId}: Props) {
    const {t, l} = useTranslate("workflow");
    const {data: parent, isLoading} = instancesEndpoints.getInstance.useQuery(parentId);

    const label =
        parent?.title ||
        (parent?.workflowDefinition.title ? l(parent.workflowDefinition.title) : undefined) ||
        parentId;

    return (
        <Card>
            <Heading as="h2" className="font-semibold">
                {t("instance.subject.title")}
            </Heading>
            <Text size="sm" className="mt-1 text-grey-600">
                {t("instance.subject.description")}
            </Text>
            <div className="mt-3">
                {isLoading ? (
                    <Skeleton className="h-5 w-48" />
                ) : (
                    <VersionedLink to={`/instance/${parentId}`} className="font-medium underline">
                        {label}
                    </VersionedLink>
                )}
            </div>
        </Card>
    );
}
