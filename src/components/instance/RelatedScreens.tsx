import {useState} from "react";

import {Button, Disclosure, Heading, SearchInput} from "@uva-fnwi/datanose-ui";

import {ScreenTable} from "~/components/ScreenTable";
import {useTranslate} from "~/hooks/useTranslate";
import {useVersionedNavigate} from "~/hooks/useVersionedNavigate";
import {useCreateInstanceMutation} from "~/store/api/instancesApi";
import {useGetScreenQuery} from "~/store/api/screensApi";
import type {RelatedScreen} from "~/store/api/types/instances.ts";

type RelatedScreenPanelProps = {
    parentId: string;
    screen: RelatedScreen;
};

function RelatedScreenPanel({parentId, screen}: RelatedScreenPanelProps) {
    const {l} = useTranslate("workflow");
    const {t} = useTranslate("screens");
    const navigate = useVersionedNavigate();
    const [createInstance, {isLoading: isCreating}] = useCreateInstanceMutation();
    const [isExpanded, setIsExpanded] = useState(true);
    const [search, setSearch] = useState("");
    const {data} = useGetScreenQuery({
        workflowDefinition: screen.workflowDefinition,
        screenName: screen.screenName,
        parentId,
    });

    if (!data) return null;

    const canCreate = data.workflowDefinition.canCreateInstance;
    if (data.rows.length === 0 && !canCreate) return null;

    const handleCreate = async () => {
        const result = await createInstance({
            workflowDefinition: screen.workflowDefinition,
            parentId,
        });
        if (result.data) {
            navigate(`/instance/${result.data.id}`);
        }
    };

    return (
        <Disclosure isExpanded={isExpanded} onExpandedChange={setIsExpanded}>
            <Disclosure.Header>
                <Heading className="font-semibold">{l(screen.title)}</Heading>
            </Disclosure.Header>
            <Disclosure.Content>
                <div className="flex flex-col gap-4 px-2 py-4">
                    <div className="flex w-full flex-wrap items-center gap-4">
                        {canCreate ? (
                            <div className="lg:ml-auto">
                                <Button
                                    intent="secondary"
                                    variant="destructive"
                                    onClick={handleCreate}
                                    isLoading={isCreating}
                                >
                                    {t("create_new")}
                                </Button>
                            </div>
                        ) : null}
                        <div
                            className={`order-first w-full lg:order-0 lg:w-auto ${canCreate ? "" : "lg:ml-auto"}`}
                        >
                            <SearchInput
                                aria-label={t("search_placeholder")}
                                value={search}
                                onChange={setSearch}
                                placeholder={t("search_placeholder")}
                                size="md"
                                className="w-full"
                            />
                        </div>
                    </div>
                    {data.rows.length > 0 && (
                        <ScreenTable
                            columns={data.columns}
                            rows={data.rows}
                            globalFilter={search}
                        />
                    )}
                </div>
            </Disclosure.Content>
        </Disclosure>
    );
}

type RelatedScreensProps = {
    parentId: string;
    screens: RelatedScreen[];
};

export function RelatedScreens({parentId, screens}: RelatedScreensProps) {
    if (screens.length === 0) return null;

    return (
        <div className="flex flex-col gap-8">
            {screens.map((screen) => (
                <RelatedScreenPanel
                    key={`${screen.workflowDefinition}-${screen.screenName}`}
                    parentId={parentId}
                    screen={screen}
                />
            ))}
        </div>
    );
}
