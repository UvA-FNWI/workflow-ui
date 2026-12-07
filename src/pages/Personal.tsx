import {useMemo} from "react";

import {type ColumnDef} from "@tanstack/react-table";
import {Button, Card, Icon, Skeleton, Text} from "@uva-fnwi/datanose-ui";

import {HomePage} from "~/components/HomePage";
import {PersonalDisclosure} from "~/components/PersonalDisclosure";
import {TableLinkCell, TableProgressCell, TableTextCell} from "~/components/Table";
import {TableStaffCell} from "~/components/Table/TableStaffCell.tsx";
import {useDocumentTitle} from "~/hooks/useDocumentTitle";
import {usePersonalPageCopy} from "~/hooks/usePersonalPageCopy";
import {useTranslate} from "~/hooks/useTranslate";
import {useVersionedNavigate} from "~/hooks/useVersionedNavigate";
import {useGetPersonalInstancesQuery} from "~/store/api/personalApi";
import type {PersonalInstance, PersonalInstances} from "~/store/api/types/personal";
import {
    groupPersonalInstancesByRole,
    partitionPersonalInstancesByStatus,
    personalColumnVisibility,
} from "~/utils/personalInstances";
import {getComparableTableCellValue} from "~/utils/tableCellValues";

const noInstances: PersonalInstance[] = [];

export default function Personal() {
    const personalPage = usePersonalPageCopy();
    useDocumentTitle(personalPage.title);

    return (
        <HomePage title={personalPage.title}>
            <PersonalContent />
        </HomePage>
    );
}

export function PersonalContent({workflowDefinition}: {workflowDefinition?: string}) {
    const {data, isLoading, isError} = useGetPersonalInstancesQuery();
    return (
        <PersonalInstancesContent
            data={data}
            isLoading={isLoading}
            isError={isError}
            workflowDefinition={workflowDefinition}
        />
    );
}

export function PersonalInstancesContent({
    data,
    isLoading,
    isError,
    workflowDefinition,
    personOverview = false,
}: {
    data: PersonalInstances | undefined;
    isLoading: boolean;
    isError: boolean;
    workflowDefinition?: string;
    personOverview?: boolean;
}) {
    const instances = data?.instances ?? noInstances;
    const {i18n, l, t} = useTranslate("screens");
    const {t: workflowT} = useTranslate("workflow");
    const personalPage = usePersonalPageCopy();
    const navigate = useVersionedNavigate();
    const workflowTitle = workflowDefinition
        ? l(
              instances.find((instance) => instance.workflowDefinition === workflowDefinition)
                  ?.workflowDefinitionTitle,
          )
        : undefined;
    const titleSuffix = workflowTitle ? ` (${workflowTitle})` : "";

    const {activeRoleGroups, completedRoleGroups, stoppedRoleGroups} = useMemo(() => {
        const workflowInstances = workflowDefinition
            ? instances.filter((instance) => instance.workflowDefinition === workflowDefinition)
            : instances;
        const {active, completed, stopped} = partitionPersonalInstancesByStatus(workflowInstances);
        return {
            activeRoleGroups: groupPersonalInstancesByRole(active, data?.roles ?? []),
            completedRoleGroups: groupPersonalInstancesByRole(completed, data?.roles ?? []),
            stoppedRoleGroups: groupPersonalInstancesByRole(stopped, data?.roles ?? []),
        };
    }, [data?.roles, instances, workflowDefinition]);
    const hasActive = activeRoleGroups.length > 0;
    const hasStopped = stoppedRoleGroups.length > 0;
    const hasRoleGroups = hasActive || completedRoleGroups.length > 0 || hasStopped;
    const workflowInstances = workflowDefinition
        ? instances.filter((instance) => instance.workflowDefinition === workflowDefinition)
        : instances;
    const columnVisibility = useMemo(
        () => personalColumnVisibility(workflowInstances),
        [workflowInstances],
    );
    const columns = useMemo<ColumnDef<PersonalInstance>[]>(
        () => [
            ...(columnVisibility.student
                ? [
                      {
                          id: "student",
                          size: 180,
                          accessorFn: (instance: PersonalInstance) =>
                              getComparableTableCellValue(
                                  instance.student,
                                  "String",
                                  i18n.language,
                              ),
                          header: () => t("columns.student_name"),
                          cell: ({row}: {row: {original: PersonalInstance}}) => (
                              <TableLinkCell to={`/instance/${row.original.id}`}>
                                  {row.original.student || "—"}
                              </TableLinkCell>
                          ),
                          enableSorting: true,
                      } satisfies ColumnDef<PersonalInstance>,
                  ]
                : [
                      {
                          id: "title",
                          size: 220,
                          accessorFn: (instance: PersonalInstance) =>
                              getComparableTableCellValue(
                                  instance.title ||
                                      l(instance.workflowDefinitionTitle) ||
                                      instance.id,
                                  "String",
                                  i18n.language,
                              ),
                          header: () => personalPage.primaryColumn,
                          cell: ({row}: {row: {original: PersonalInstance}}) => (
                              <TableLinkCell to={`/instance/${row.original.id}`}>
                                  {row.original.title ||
                                      l(row.original.workflowDefinitionTitle) ||
                                      row.original.id}
                              </TableLinkCell>
                          ),
                          enableSorting: true,
                      } satisfies ColumnDef<PersonalInstance>,
                  ]),
            ...(columnVisibility.student
                ? [
                      {
                          id: "title",
                          size: 220,
                          accessorFn: (instance: PersonalInstance) =>
                              getComparableTableCellValue(
                                  instance.title ||
                                      l(instance.workflowDefinitionTitle) ||
                                      instance.id,
                                  "String",
                                  i18n.language,
                              ),
                          header: () => personalPage.primaryColumn,
                          cell: ({row}: {row: {original: PersonalInstance}}) => (
                              <TableTextCell>
                                  {row.original.title ||
                                      l(row.original.workflowDefinitionTitle) ||
                                      row.original.id}
                              </TableTextCell>
                          ),
                          enableSorting: true,
                      } satisfies ColumnDef<PersonalInstance>,
                  ]
                : []),
            ...(columnVisibility.course
                ? [
                      {
                          id: "course",
                          size: 170,
                          accessorFn: (instance: PersonalInstance) =>
                              getComparableTableCellValue(instance.course, "String", i18n.language),
                          header: () => t("columns.course"),
                          cell: ({row}: {row: {original: PersonalInstance}}) => (
                              <TableTextCell>{row.original.course || "—"}</TableTextCell>
                          ),
                          enableSorting: true,
                      } satisfies ColumnDef<PersonalInstance>,
                  ]
                : []),
            {
                id: "staff",
                size: 200,
                accessorFn: (instance) =>
                    getComparableTableCellValue(
                        instance.staff.map((user) => user.displayName).join(", "),
                        "String",
                        i18n.language,
                    ),
                header: () => t("columns.staff"),
                cell: ({row}) =>
                    row.original.staff.length ? (
                        <TableStaffCell users={row.original.staff} />
                    ) : (
                        <TableTextCell>—</TableTextCell>
                    ),
                enableSorting: true,
            },
            {
                id: "progress",
                size: 220,
                accessorFn: (instance) =>
                    getComparableTableCellValue(instance.progress, "Object", i18n.language),
                header: () => t("columns.progress"),
                cell: ({row}) => <TableProgressCell progress={row.original.progress} />,
                enableSorting: true,
            },
            {
                id: "actions",
                size: 64,
                header: () => <span className="sr-only">{workflowT("screens.actions")}</span>,
                enableSorting: false,
                cell: ({row}) => (
                    <div className="flex w-auto justify-end p-0">
                        <Button
                            intent="primary"
                            variant="destructive"
                            size="square"
                            width="none"
                            className="flex items-center justify-center rounded-sm text-white"
                            aria-label={t("open_instance", {
                                title:
                                    row.original.title ||
                                    l(row.original.workflowDefinitionTitle) ||
                                    row.original.id,
                            })}
                            onClick={() => navigate(`/instance/${row.original.id}`)}
                        >
                            <Icon name="visible-line" color="current" />
                        </Button>
                    </div>
                ),
            },
        ],
        [columnVisibility, i18n.language, l, navigate, personalPage.primaryColumn, t, workflowT],
    );

    return (
        <div className="flex flex-col gap-6">
            {isLoading && <PersonalLoadingState />}

            {!isLoading && isError && (
                <Card>
                    <Text className="text-red-700">
                        {personOverview ? t("person.load_error") : t("load_error")}
                    </Text>
                </Card>
            )}

            {!isLoading && !isError && !hasRoleGroups && (
                <Card>
                    <Text>{personOverview ? t("person.empty") : t("empty_title")}</Text>
                </Card>
            )}

            {!isLoading && !isError && hasRoleGroups && (
                <>
                    <PersonalDisclosure
                        title={`${t("active")}${titleSuffix}`}
                        roleGroups={activeRoleGroups}
                        columns={columns}
                        defaultExpanded={hasActive || !hasStopped}
                        personOverview={personOverview}
                    />
                    <PersonalDisclosure
                        title={`${t("completed")}${titleSuffix}`}
                        roleGroups={completedRoleGroups}
                        columns={columns}
                        defaultExpanded={completedRoleGroups.length === 0 && !hasStopped}
                        personOverview={personOverview}
                    />
                    {hasStopped && (
                        <PersonalDisclosure
                            title={`${t("stopped")}${titleSuffix}`}
                            roleGroups={stoppedRoleGroups}
                            columns={columns}
                            defaultExpanded={!hasActive}
                        />
                    )}
                </>
            )}
        </div>
    );
}

function PersonalLoadingState() {
    return (
        <>
            {[0, 1].map((item) => (
                <Card key={item}>
                    <Skeleton className="mb-5 h-7 w-40" />
                    <Skeleton className="h-48 w-full" />
                </Card>
            ))}
        </>
    );
}
