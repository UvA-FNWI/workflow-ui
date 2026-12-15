import {type ComponentProps, useMemo, useState} from "react";

import {useParams} from "react-router";

import type {RowSelectionState} from "@tanstack/react-table";
import {
    Card,
    Pill,
    Tab,
    TabList,
    TabPanel,
    TabPanels,
    Tabs,
    useTabsWithLocalStorage,
} from "@uva-fnwi/datanose-ui";
import {uniqBy} from "lodash-es";

import {HomePage} from "~/components/HomePage";
import {ScreenTable} from "~/components/ScreenTable";
import {BulkActionModal} from "~/components/ScreenTable/BulkActionModal";
import {ScreenTableToolbar} from "~/components/ScreenTable/ScreenTableToolbar.tsx";
import {useScreenFilters} from "~/components/ScreenTable/useScreenFilters.ts";
import {useDocumentTitle} from "~/hooks/useDocumentTitle.ts";
import {useOverviewCopy} from "~/hooks/useOverviewCopy";
import {useTranslate} from "~/hooks/useTranslate";
import {PersonalContent} from "~/pages/Personal";
import {useGetScreenQuery} from "~/store/api/screensApi";
import {useGetSettingsQuery} from "~/store/api/settingsApi";
import type {BulkAction, ScreenColumn, ScreenRow} from "~/store/api/types/screens";

function getScreenTabStorageKey(workflowDefinition = "", screenName = "") {
    return ["workflow", "screen", workflowDefinition, screenName, "active-tab"]
        .map(encodeURIComponent)
        .join(":");
}

export const ScreenView = () => {
    const {workflowDefinition, screenName} = useParams();
    return <ScreenContent key={`${workflowDefinition}:${screenName}`} />;
};

const ScreenContent = () => {
    const {l} = useTranslate("common");
    const {data: settings} = useGetSettingsQuery();
    const copy = useOverviewCopy(settings?.ui);
    const {workflowDefinition, screenName} = useParams();
    const {currentData: screen, isFetching} = useGetScreenQuery(
        {workflowDefinition: workflowDefinition ?? "", screenName: screenName ?? ""},
        {skip: !workflowDefinition || !screenName},
    );
    const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
    const [bulkSelection, setBulkSelection] = useState<{
        action: BulkAction;
        columns: ScreenColumn[];
        rows: ScreenRow[];
    } | null>(null);
    const {activeIndex: activeTab, onTabChange: setActiveTab} = useTabsWithLocalStorage({
        tabs: screen?.groups?.map((group) => group.name) ?? [],
        storageKey: getScreenTabStorageKey(workflowDefinition, screenName),
    });
    const columns = useMemo(() => screen?.columns ?? [], [screen]);
    const {
        search,
        setSearch,
        columnFilters,
        setColumnFilter,
        clearColumnFilters,
        pickTypeFilters,
        isFiltering,
        filteredGroupRows,
    } = useScreenFilters({
        columns,
        rows: screen?.rows,
        groups: screen?.groups,
    });

    useDocumentTitle(
        screen ? (screen.title ? l(screen.title) : l(screen.workflowDefinition.title)) : null,
    );

    const bulkActions = screen?.bulkActions ?? [];
    const selectedRows = useMemo(() => {
        const allRows = screen?.groups
            ? screen.groups.flatMap((group) => group.rows)
            : (screen?.rows ?? []);
        return allRows.filter((row) => rowSelection[row.id]);
    }, [screen, rowSelection]);

    const hiddenSelectedCount = useMemo(() => {
        const visibleIds = new Set(filteredGroupRows.flat().map((row) => row.id));
        return selectedRows.filter((row) => !visibleIds.has(row.id)).length;
    }, [filteredGroupRows, selectedRows]);

    const toolbarBulkProps = {
        bulkActions,
        selectedCount: selectedRows.length,
        onBulkAction: (action: BulkAction) => {
            const selectedGroups = screen?.groups?.filter((group) =>
                group.rows.some((row) => rowSelection[row.id]),
            );
            const bulkColumns = selectedGroups
                ? uniqBy(
                      selectedGroups.flatMap((group) => group.columns ?? columns),
                      "id",
                  ).sort((a, b) => a.id - b.id)
                : columns;
            setBulkSelection({
                action,
                columns: bulkColumns,
                rows: selectedRows,
            });
        },
    } satisfies Partial<ComponentProps<typeof ScreenTableToolbar>>;

    const filterProps = {
        filters: pickTypeFilters,
        filterValues: columnFilters,
        onFilterChange: setColumnFilter,
        onClearFilters: clearColumnFilters,
    } satisfies Partial<ComponentProps<typeof ScreenTableToolbar>>;

    const selectionProps = bulkActions.length
        ? {rowSelection, onRowSelectionChange: setRowSelection}
        : {};

    if (!screen || !workflowDefinition || !screenName) {
        return isFetching ? (
            <HomePage title={null} isLoading>
                {null}
            </HomePage>
        ) : null;
    }

    const title = screen.title ? l(screen.title) : l(screen.workflowDefinition.title);
    return (
        <HomePage
            title={title}
            coordinatorTabLabel={title}
            personalTabLabel={copy.personalTab}
            personalContent={<PersonalContent workflowDefinition={workflowDefinition} />}
        >
            <Card>
                <ScreenTableToolbar
                    search={search}
                    setSearch={setSearch}
                    canEdit={screen.isBulkEditEnabled}
                    canCreate={screen.workflowDefinition.canCreateInstance}
                    workflowDefinition={workflowDefinition}
                    screenName={screenName}
                    {...toolbarBulkProps}
                    {...filterProps}
                />
                {screen.groups ? (
                    <Tabs activeIndex={activeTab} onTabChange={(index) => setActiveTab(index)}>
                        <TabList className="my-4">
                            {screen.groups.map((group, index) => (
                                <Tab key={group.name}>
                                    <div className="flex w-full justify-between gap-2">
                                        <span>{l(group.title)}</span>
                                        <Pill variant={activeTab === index ? "darkRed" : "grey"}>
                                            {isFiltering
                                                ? `${filteredGroupRows[index].length}/${group.rows.length}`
                                                : group.rows.length}
                                        </Pill>
                                    </div>
                                </Tab>
                            ))}
                        </TabList>
                        <TabPanels>
                            {screen.groups.map((group, index) => (
                                <TabPanel key={group.name}>
                                    <ScreenTable
                                        columns={group.columns ?? columns}
                                        rows={filteredGroupRows[index]}
                                        {...selectionProps}
                                    />
                                </TabPanel>
                            ))}
                        </TabPanels>
                    </Tabs>
                ) : (
                    <ScreenTable
                        columns={columns}
                        rows={filteredGroupRows[0]}
                        {...selectionProps}
                    />
                )}
            </Card>
            {bulkSelection && (
                <BulkActionModal
                    workflowDefinition={workflowDefinition}
                    screenName={screenName}
                    action={bulkSelection.action}
                    columns={bulkSelection.columns}
                    rows={bulkSelection.rows}
                    onClose={() => setBulkSelection(null)}
                    onComplete={() => setRowSelection({})}
                    hiddenSelectedCount={hiddenSelectedCount}
                />
            )}
        </HomePage>
    );
};
