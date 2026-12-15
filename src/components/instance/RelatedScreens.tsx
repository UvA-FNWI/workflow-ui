import {useCallback, useEffect, useMemo, useState} from "react";

import {Button, Disclosure, Heading, Menu, MenuItem, SearchInput} from "@uva-fnwi/datanose-ui";

import {ScreenTable} from "~/components/ScreenTable";
import {useTranslate} from "~/hooks/useTranslate";
import {useVersionedNavigate} from "~/hooks/useVersionedNavigate";
import {useCreateInstanceMutation} from "~/store/api/instancesApi";
import {screensApi} from "~/store/api/screensApi";
import type {Action, RelatedScreen} from "~/store/api/types/instances.ts";
import type {ScreenData} from "~/store/api/types/screens";
import {useAppDispatch} from "~/store/store";
import {
    hasRelatedAssessmentsContent,
    listCreatableRelatedScreens,
    mergeRelatedScreenRows,
    relatedScreenKey,
    unifiedRelatedColumns,
} from "~/utils/mergeRelatedScreenRows";
import {resolveCreatableRelatedFromInstanceActions} from "~/utils/relatedCreateFromInstanceActions";

const APPLICATION_WORKFLOW = "Application";

type RelatedScreensProps = {
    parentId: string;
    screens: RelatedScreen[];
    workflowDefinitionName?: string;
    instanceCreateActions?: Action[];
};

function useRelatedScreenData(parentId: string, screens: RelatedScreen[]) {
    const dispatch = useAppDispatch();
    const [dataByKey, setDataByKey] = useState<Map<string, ScreenData>>(() => new Map());
    const screenKey = useMemo(
        () => screens.map((screen) => relatedScreenKey(screen)).join("|"),
        [screens],
    );

    useEffect(() => {
        let cancelled = false;

        async function load() {
            const entries = await Promise.all(
                screens.map(async (screen) => {
                    const key = relatedScreenKey(screen);
                    try {
                        const data = await dispatch(
                            screensApi.endpoints.getScreen.initiate({
                                workflowDefinition: screen.workflowDefinition,
                                screenName: screen.screenName,
                                parentId,
                            }),
                        ).unwrap();
                        return [key, data] as const;
                    } catch {
                        return [key, undefined] as const;
                    }
                }),
            );

            if (cancelled) return;

            const next = new Map<string, ScreenData>();
            for (const [key, data] of entries) {
                if (data) next.set(key, data);
            }
            setDataByKey(next);
        }

        void load();

        return () => {
            cancelled = true;
        };
    }, [dispatch, parentId, screenKey, screens]);

    return dataByKey;
}

function UnifiedRelatedAssessments({
    parentId,
    screens,
    instanceCreateActions = [],
}: RelatedScreensProps) {
    const {l, t} = useTranslate("workflow");
    const {t: screenT} = useTranslate("screens");
    const navigate = useVersionedNavigate();
    const [createInstance, {isLoading: isCreating}] = useCreateInstanceMutation();
    const [isExpanded, setIsExpanded] = useState(true);
    const [search, setSearch] = useState("");
    const dataByKey = useRelatedScreenData(parentId, screens);

    const resolveTitle = useCallback((title: Parameters<typeof l>[0]) => l(title) ?? "", [l]);

    const rows = useMemo(
        () => mergeRelatedScreenRows(screens, dataByKey, resolveTitle),
        [screens, dataByKey, resolveTitle],
    );
    const creatableFromScreens = useMemo(
        () => listCreatableRelatedScreens(screens, dataByKey, resolveTitle),
        [screens, dataByKey, resolveTitle],
    );
    const creatableFromActions = useMemo(
        () => resolveCreatableRelatedFromInstanceActions(instanceCreateActions, resolveTitle),
        [instanceCreateActions, resolveTitle],
    );
    const creatable =
        creatableFromActions.length > 0
            ? creatableFromActions
            : creatableFromScreens.map((screen) => ({
                  workflowDefinition: screen.workflowDefinition,
                  titleLabel: screen.titleLabel,
                  menuId: relatedScreenKey(screen),
              }));

    if (!hasRelatedAssessmentsContent(screens, dataByKey) && creatableFromActions.length === 0) {
        return null;
    }

    const handleCreate = async (workflowDefinition: string) => {
        const result = await createInstance({
            workflowDefinition,
            parentId,
        });
        if (result.data) {
            navigate(`/instance/${result.data.id}`);
        }
    };

    return (
        <Disclosure isExpanded={isExpanded} onExpandedChange={setIsExpanded}>
            <Disclosure.Header>
                <Heading className="font-semibold">
                    {t("instance.related_assessments.title")}
                </Heading>
            </Disclosure.Header>
            <Disclosure.Content>
                <div className="flex flex-col gap-4 px-2 py-4">
                    <div className="flex w-full flex-wrap items-center gap-4">
                        {creatable.length > 0 ? (
                            <div className="lg:ml-auto">
                                {creatable.length === 1 ? (
                                    <Button
                                        intent="secondary"
                                        variant="destructive"
                                        onClick={() =>
                                            void handleCreate(creatable[0]!.workflowDefinition)
                                        }
                                        isLoading={isCreating}
                                    >
                                        {screenT("create_new")}
                                    </Button>
                                ) : (
                                    <Menu
                                        ariaLabel={t("instance.related_assessments.create")}
                                        trigger={({triggerProps, triggerRef}) => (
                                            <Button
                                                {...triggerProps}
                                                ref={triggerRef}
                                                intent="secondary"
                                                variant="destructive"
                                                isLoading={isCreating}
                                            >
                                                {t("instance.related_assessments.create")}
                                            </Button>
                                        )}
                                    >
                                        {creatable.map((item) => (
                                            <MenuItem
                                                key={item.menuId}
                                                id={item.menuId}
                                                label={item.titleLabel}
                                                onAction={() =>
                                                    void handleCreate(item.workflowDefinition)
                                                }
                                            />
                                        ))}
                                    </Menu>
                                )}
                            </div>
                        ) : null}
                        <div
                            className={`order-first w-full lg:order-0 lg:w-auto ${creatable.length > 0 ? "" : "lg:ml-auto"}`}
                        >
                            <SearchInput
                                aria-label={screenT("search_placeholder")}
                                value={search}
                                onChange={setSearch}
                                placeholder={screenT("search_placeholder")}
                                size="md"
                                className="w-full"
                            />
                        </div>
                    </div>
                    {rows.length > 0 && (
                        <ScreenTable
                            columns={unifiedRelatedColumns}
                            rows={rows}
                            globalFilter={search}
                        />
                    )}
                </div>
            </Disclosure.Content>
        </Disclosure>
    );
}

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
    const {data} = screensApi.useGetScreenQuery({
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
                                    onClick={() => void handleCreate()}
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

function PerScreenRelatedPanels({parentId, screens}: RelatedScreensProps) {
    if (screens.length === 0) return null;

    return (
        <div className="flex flex-col gap-8">
            {screens.map((screen) => (
                <RelatedScreenPanel
                    key={relatedScreenKey(screen)}
                    parentId={parentId}
                    screen={screen}
                />
            ))}
        </div>
    );
}

export function RelatedScreens({
    parentId,
    screens,
    workflowDefinitionName,
    instanceCreateActions,
}: RelatedScreensProps) {
    if (screens.length === 0) return null;

    if (workflowDefinitionName === APPLICATION_WORKFLOW) {
        return (
            <UnifiedRelatedAssessments
                parentId={parentId}
                screens={screens}
                instanceCreateActions={instanceCreateActions}
            />
        );
    }

    return <PerScreenRelatedPanels parentId={parentId} screens={screens} />;
}
