import {useCallback, useMemo, useState} from "react";

import {
    type ColumnFilterValues,
    filterScreenRows,
    getFiltersByType,
} from "~/components/ScreenTable/filterScreenRows.ts";
import {useTranslate} from "~/hooks/useTranslate.ts";
import type {ScreenColumn, ScreenGroup, ScreenRow} from "~/store/api/types/screens.ts";

interface UseScreenFiltersOptions {
    columns: ScreenColumn[];
    rows?: ScreenRow[];
    groups?: ScreenGroup[];
}

export function useScreenFilters({columns, rows, groups}: UseScreenFiltersOptions) {
    const {i18n} = useTranslate("common");
    const language = i18n.language;

    const [search, setSearch] = useState("");
    const [columnFilters, setColumnFilters] = useState<ColumnFilterValues>({});

    // A screen without groups is treated as a single group
    const rowGroups = useMemo(
        () =>
            groups?.map((group) => ({columns: group.columns ?? columns, rows: group.rows})) ?? [
                {columns, rows: rows ?? []},
            ],
        [groups, columns, rows],
    );

    const filteredGroupRows = useMemo(
        () =>
            rowGroups.map((group) =>
                filterScreenRows(group.columns, group.rows, search, columnFilters, language),
            ),
        [rowGroups, search, columnFilters, language],
    );

    const pickTypeFilters = useMemo(() => {
        const filterColumns = new Map<number, {column: ScreenColumn; rowGroups: ScreenRow[][]}>();
        for (const group of rowGroups) {
            for (const column of group.columns) {
                if (column.filterType !== "Pick") continue;
                const filter = filterColumns.get(column.id);
                if (filter) {
                    filter.rowGroups.push(group.rows);
                } else {
                    filterColumns.set(column.id, {column, rowGroups: [group.rows]});
                }
            }
        }
        return [...filterColumns.values()].flatMap(({column, rowGroups}) =>
            getFiltersByType([column], rowGroups.flat(), language, "Pick"),
        );
    }, [rowGroups, language]);

    const isFiltering =
        search.trim() !== "" || Object.values(columnFilters).some((values) => values?.length > 0);

    const setColumnFilter = useCallback((name: string, values: string[]) => {
        setColumnFilters((prev) => ({...prev, [name]: values}));
    }, []);

    const clearColumnFilters = () => setColumnFilters({});

    return {
        search,
        setSearch,
        columnFilters,
        setColumnFilter,
        clearColumnFilters,
        isFiltering,
        pickTypeFilters,
        filteredGroupRows,
    };
}
