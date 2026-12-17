import {useState} from "react";

import {Disclosure, Heading} from "@uva-fnwi/datanose-ui";

import {ScreenTable} from "~/components/ScreenTable";
import {ScreenTableToolbar} from "~/components/ScreenTable/ScreenTableToolbar.tsx";
import {useTranslate} from "~/hooks/useTranslate";
import {useGetScreenQuery} from "~/store/api/screensApi";
import type {RelatedScreen} from "~/store/api/types/instances.ts";

type RelatedScreenPanelProps = {
    parentId: string;
    screen: RelatedScreen;
};

function RelatedScreenPanel({parentId, screen}: RelatedScreenPanelProps) {
    const {l} = useTranslate("workflow");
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

    return (
        <Disclosure isExpanded={isExpanded} onExpandedChange={setIsExpanded}>
            <Disclosure.Header>
                <Heading className="font-semibold">{l(screen.title)}</Heading>
            </Disclosure.Header>
            <Disclosure.Content>
                <div className="flex flex-col gap-4 px-2 py-4">
                    <ScreenTableToolbar
                        search={search}
                        setSearch={setSearch}
                        canEdit={data.isBulkEditEnabled}
                        canCreate={canCreate}
                        workflowDefinition={screen.workflowDefinition}
                        parentId={parentId}
                    />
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
