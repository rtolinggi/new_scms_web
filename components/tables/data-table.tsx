'use client';

import { useMemo, useState } from 'react';
import {
    ColumnDef,
    ColumnFiltersState,
    PaginationState,
    RowSelectionState,
    SortingState,
    VisibilityState,
    type Updater,
    flexRender,
    getCoreRowModel,
    getFilteredRowModel,
    getPaginationRowModel,
    getSortedRowModel,
    useReactTable,
} from '@tanstack/react-table';
import {
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    ChevronsLeft,
    ChevronsRight,
    Search,
    SlidersHorizontal,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    DropdownMenu,
    DropdownMenuCheckboxItem,
    DropdownMenuContent,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { cn } from '@/lib/utils';

type TableColumnMeta = {
    headerClassName?: string;
    cellClassName?: string;
};

interface DataTableProps<TData, TValue> {
    columns: ColumnDef<TData, TValue>[];
    data: TData[];
    searchPlaceholder?: string;
    pagination?: PaginationState;
    onPaginationChange?: (updater: Updater<PaginationState>) => void;
    pageCount?: number;
    manualPagination?: boolean;
    totalRows?: number;
    initialColumnVisibility?: VisibilityState;
    rowSelection?: RowSelectionState;
    onRowSelectionChange?: (updater: Updater<RowSelectionState>) => void;
    enableRowSelection?: boolean;
    getRowId?: (originalRow: TData, index: number, parent?: unknown) => string;
    toolbarSlot?: React.ReactNode;
}

export function DataTable<TData, TValue>({
    columns,
    data,
    searchPlaceholder = 'Search records...',
    pagination,
    onPaginationChange,
    pageCount,
    manualPagination = false,
    totalRows,
    initialColumnVisibility,
    rowSelection,
    onRowSelectionChange,
    enableRowSelection = false,
    getRowId,
    toolbarSlot,
}: DataTableProps<TData, TValue>) {
    const [sorting, setSorting] = useState<SortingState>([]);
    const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
    const [columnVisibility, setColumnVisibility] = useState<VisibilityState>(initialColumnVisibility ?? {});
    const [globalFilter, setGlobalFilter] = useState('');
    const [internalPagination, setInternalPagination] = useState<PaginationState>({
        pageIndex: 0,
        pageSize: 10,
    });
    const [internalRowSelection, setInternalRowSelection] = useState<RowSelectionState>({});

    const resolvedPagination = pagination ?? internalPagination;
    const handlePaginationChange = onPaginationChange ?? setInternalPagination;
    const resolvedRowSelection = rowSelection ?? internalRowSelection;
    const handleRowSelectionChange = onRowSelectionChange ?? setInternalRowSelection;

    const tableColumns = useMemo(() => columns, [columns]);

    // eslint-disable-next-line react-hooks/incompatible-library
    const table = useReactTable({
        data,
        columns: tableColumns,
        state: {
            sorting,
            columnFilters,
            columnVisibility,
            globalFilter,
            pagination: resolvedPagination,
            rowSelection: resolvedRowSelection,
        },
        enableRowSelection,
        onSortingChange: setSorting,
        onColumnFiltersChange: setColumnFilters,
        onColumnVisibilityChange: setColumnVisibility,
        onGlobalFilterChange: setGlobalFilter,
        onPaginationChange: handlePaginationChange,
        onRowSelectionChange: handleRowSelectionChange,
        getCoreRowModel: getCoreRowModel(),
        getPaginationRowModel: getPaginationRowModel(),
        getSortedRowModel: getSortedRowModel(),
        getFilteredRowModel: getFilteredRowModel(),
        manualPagination,
        pageCount,
        globalFilterFn: 'includesString',
        getRowId,
    });

    return (
        <div className="space-y-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
                    <div className="relative w-full sm:max-w-sm">
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            value={globalFilter}
                            onChange={(event) => setGlobalFilter(event.target.value)}
                            placeholder={searchPlaceholder}
                            className="h-10 rounded-2xl border-border/70 bg-background/75 pl-9 shadow-sm"
                        />
                    </div>
                    {toolbarSlot}
                </div>

                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="outline" className="gap-2 rounded-2xl border-border/70 bg-background/75 shadow-sm">
                            <SlidersHorizontal className="h-4 w-4" />
                            Columns
                            <ChevronDown className="h-4 w-4" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-48 rounded-2xl">
                        {table
                            .getAllColumns()
                            .filter((column) => column.getCanHide())
                            .map((column) => {
                                return (
                                    <DropdownMenuCheckboxItem
                                        key={column.id}
                                        className="capitalize"
                                        checked={column.getIsVisible()}
                                        onCheckedChange={(value) => column.toggleVisibility(!!value)}
                                    >
                                        {column.id.replace('_', ' ')}
                                    </DropdownMenuCheckboxItem>
                                );
                            })}
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>

            <div className="overflow-hidden text-center rounded-3xl border border-border/70 bg-[linear-gradient(180deg,hsla(var(--card),0.96),hsla(var(--card),0.92))] shadow-[0_18px_55px_rgba(15,23,42,0.08)] backdrop-blur-sm">
                <Table>
                    <TableHeader className="bg-muted/35 backdrop-blur-sm">
                        {table.getHeaderGroups().map((headerGroup) => (
                            <TableRow key={headerGroup.id} className="border-border/70 hover:bg-transparent">
                                {headerGroup.headers.map((header) => {
                                    const meta = header.column.columnDef.meta as TableColumnMeta | undefined;
                                    return (
                                        <TableHead key={header.id} className={cn('h-12 px-4 pt-3.5 text-xs uppercase tracking-[0.16em] text-muted-foreground', meta?.headerClassName)}>
                                            {header.isPlaceholder ? null : (
                                                <button
                                                    className={cn(
                                                        'min-w-0 whitespace-normal wrap-break-word flex items-start gap-2 text-left font-semibold',
                                                        header.column.getCanSort() ? 'cursor-pointer select-none' : ''
                                                    )}
                                                    onClick={header.column.getToggleSortingHandler()}
                                                >
                                                    {flexRender(header.column.columnDef.header, header.getContext())}
                                                    {{
                                                        asc: <ChevronDown className="h-4 w-4 rotate-180 text-muted-foreground" />,
                                                        desc: <ChevronDown className="h-4 w-4 text-muted-foreground" />,
                                                    }[header.column.getIsSorted() as string] ?? null}
                                                </button>
                                            )}
                                        </TableHead>
                                    );
                                })}
                            </TableRow>
                        ))}
                    </TableHeader>

                    <TableBody>
                        {table.getRowModel().rows.length > 0 ? (
                            table.getRowModel().rows.map((row) => (
                                <TableRow key={row.id} data-state={row.getIsSelected() && 'selected'} className="border-border/60 hover:bg-muted/35">
                                    {row.getVisibleCells().map((cell) => {
                                        const meta = cell.column.columnDef.meta as TableColumnMeta | undefined;
                                        return (
                                            <TableCell key={cell.id} className={cn('px-4 py-3.5 text-start align-top', meta?.cellClassName)}>
                                                {flexRender(cell.column.columnDef.cell, cell.getContext())}
                                            </TableCell>
                                        );
                                    })}
                                </TableRow>
                            ))
                        ) : (
                            <TableRow>
                                <TableCell colSpan={columns.length} className="h-24 text-muted-foreground">
                                    No results found.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="text-sm text-muted-foreground">
                    {totalRows !== undefined ? (
                        <>Showing {table.getRowModel().rows.length} of {totalRows} row(s)</>
                    ) : (
                        <>Showing {table.getRowModel().rows.length} of {table.getFilteredRowModel().rows.length} row(s)</>
                    )}
                </div>

                <div className="flex items-center gap-2">
                    <Button
                        variant="outline"
                        size="icon"
                        className="rounded-2xl border-border/70 bg-background/75"
                        onClick={() => table.setPageIndex(0)}
                        disabled={!table.getCanPreviousPage()}
                    >
                        <ChevronsLeft className="h-4 w-4" />
                    </Button>
                    <Button
                        variant="outline"
                        size="icon"
                        className="rounded-2xl border-border/70 bg-background/75"
                        onClick={() => table.previousPage()}
                        disabled={!table.getCanPreviousPage()}
                    >
                        <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <span className="min-w-24 text-center text-sm font-medium">
                        Page {table.getState().pagination.pageIndex + 1} of {table.getPageCount()}
                    </span>
                    <Button
                        variant="outline"
                        size="icon"
                        className="rounded-2xl border-border/70 bg-background/75"
                        onClick={() => table.nextPage()}
                        disabled={!table.getCanNextPage()}
                    >
                        <ChevronRight className="h-4 w-4" />
                    </Button>
                    <Button
                        variant="outline"
                        size="icon"
                        className="rounded-2xl border-border/70 bg-background/75"
                        onClick={() => table.setPageIndex(table.getPageCount() - 1)}
                        disabled={!table.getCanNextPage()}
                    >
                        <ChevronsRight className="h-4 w-4" />
                    </Button>
                </div>
            </div>
        </div>
    );
}




