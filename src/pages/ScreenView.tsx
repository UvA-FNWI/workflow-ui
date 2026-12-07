import {useState} from "react";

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
    TabToolbar,
    useTabsWithLocalStorage,
} from "@uva-fnwi/datanose-ui";

import {HomePage} from "~/components/HomePage";
import {ScreenTable} from "~/components/ScreenTable";
import {BulkActionModal} from "~/components/ScreenTable/BulkActionModal";
import {filterScreenRows} from "~/components/ScreenTable/filterScreenRows";
import {ScreenTableToolbar} from "~/components/ScreenTable/ScreenTableToolbar.tsx";
import {useDocumentTitle} from "~/hooks/useDocumentTitle.ts";
import {useOverviewCopy} from "~/hooks/useOverviewCopy";
import {useTranslate} from "~/hooks/useTranslate";
import {PersonalContent} from "~/pages/Personal";
import {useGetScreenQuery} from "~/store/api/screensApi";
import {useGetSettingsQuery} from "~/store/api/settingsApi";
import type {BulkAction, ScreenRow} from "~/store/api/types/screens";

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
    const {l, i18n} = useTranslate("common");
    const {data: settings} = useGetSettingsQuery();
    const copy = useOverviewCopy(settings?.ui);
    const {workflowDefinition, screenName} = useParams();
    const {currentData: screen, isFetching} = useGetScreenQuery(
        {workflowDefinition: workflowDefinition ?? "", screenName: screenName ?? ""},
        {skip: !workflowDefinition || !screenName},
    );
    const [search, setSearch] = useState("");
    const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
    const [bulkSelection, setBulkSelection] = useState<{
        action: BulkAction;
        rows: ScreenRow[];
        hiddenSelectedCount: number;
    } | null>(null);
    const {activeIndex: activeTab, onTabChange: setActiveTab} = useTabsWithLocalStorage({
        tabs: screen?.groups?.map((group) => group.name) ?? [],
        storageKey: getScreenTabStorageKey(workflowDefinition, screenName),
    });

    useDocumentTitle(
        screen ? (screen.title ? l(screen.title) : l(screen.workflowDefinition.title)) : null,
    );

    const rows = screen?.groups?.[activeTab]?.rows ?? screen?.rows ?? [];
    const bulkActions = screen?.bulkActions ?? [];
    const columns = screen?.columns ?? [];
    const allScreenRows = screen?.groups?.length
        ? screen.groups.flatMap((group) => group.rows)
        : (screen?.rows ?? []);
    const allSelectedRows = allScreenRows.filter((row) => rowSelection[row.id]);
    const visibleRowIds = new Set(
        filterScreenRows(columns, rows, search, {}, i18n.language).map((row) => row.id),
    );
    const hiddenSelectedCount = allSelectedRows.filter((row) => !visibleRowIds.has(row.id)).length;
    const toolbarBulkProps = {
        bulkActions,
        selectedCount: allSelectedRows.length,
        onBulkAction: (action: BulkAction) =>
            setBulkSelection({action, rows: allSelectedRows, hiddenSelectedCount}),
    };
    const selectionProps = bulkActions.length
        ? {rowSelection, onRowSelectionChange: setRowSelection}
        : {};
    const changeSearch = (value: string) => {
        setSearch(value);
    };

    if (!screen || !workflowDefinition || !screenName) {
        return isFetching ? (
            <HomePage title={null} isLoading>
                {null}
            </HomePage>
        ) : null;
    }

    const toolbar = (
        <ScreenTableToolbar
            search={search}
            setSearch={changeSearch}
            canEdit={screen.isBulkEditEnabled}
            canCreate={screen.workflowDefinition.canCreateInstance}
            workflowDefinition={workflowDefinition}
            {...toolbarBulkProps}
        />
    );
    const title = screen.title ? l(screen.title) : l(screen.workflowDefinition.title);
    return (
        <HomePage
            title={title}
            coordinatorTabLabel={title}
            personalTabLabel={copy.personalTab}
            personalContent={<PersonalContent workflowDefinition={workflowDefinition} />}
        >
            <Card>
                {screen.groups ? (
                    <Tabs
                        activeIndex={activeTab}
                        onTabChange={(index) => {
                            setActiveTab(index);
                        }}
                    >
                        <TabList>
                            {screen.groups.map((group, index) => (
                                <Tab key={group.name}>
                                    <div className="flex w-full justify-between gap-2">
                                        <span>{l(group.title)}</span>
                                        <Pill variant={activeTab === index ? "darkRed" : "grey"}>
                                            {group.rows.length}
                                        </Pill>
                                    </div>
                                </Tab>
                            ))}
                        </TabList>
                        <TabToolbar className="py-4">{toolbar}</TabToolbar>
                        <TabPanels>
                            {screen.groups.map((group) => (
                                <TabPanel key={group.name}>
                                    <ScreenTable
                                        columns={screen.columns}
                                        rows={group.rows}
                                        globalFilter={search}
                                        {...selectionProps}
                                    />
                                </TabPanel>
                            ))}
                        </TabPanels>
                    </Tabs>
                ) : (
                    <div className="flex flex-col gap-4">
                        {toolbar}
                        <ScreenTable
                            columns={screen.columns}
                            rows={screen.rows}
                            globalFilter={search}
                            {...selectionProps}
                        />
                    </div>
                )}
            </Card>
            {bulkSelection && (
                <BulkActionModal
                    workflowDefinition={workflowDefinition}
                    screenName={screenName}
                    action={bulkSelection.action}
                    columns={screen.columns}
                    rows={bulkSelection.rows}
                    hiddenSelectedCount={bulkSelection.hiddenSelectedCount}
                    onClose={() => setBulkSelection(null)}
                    onComplete={() => setRowSelection({})}
                />
            )}
        </HomePage>
    );
};
