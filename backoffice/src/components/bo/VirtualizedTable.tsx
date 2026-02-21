"use client";

import { FixedSizeList as List } from "react-window";
import { useMemo } from "react";

type VirtualizedTableProps<T> = {
  items: T[];
  height?: number;
  itemHeight?: number;
  renderRow: (item: T, index: number) => React.ReactNode;
  emptyMessage?: string;
};

/**
 * Virtualized table component for rendering large lists efficiently.
 * Only renders visible rows, dramatically improving performance for 100+ items.
 */
export function VirtualizedTable<T>({
  items,
  height = 600,
  itemHeight = 60,
  renderRow,
  emptyMessage = "No items",
}: VirtualizedTableProps<T>) {
  const Row = useMemo(
    () => {
      // Named for React DevTools; displayName not set to avoid immutability lint
      function VirtualizedTableRow({ index, style }: { index: number; style: React.CSSProperties }) {
        return <div style={style}>{renderRow(items[index], index)}</div>;
      }
      return VirtualizedTableRow;
    },
    [items, renderRow]
  );

  if (items.length === 0) {
    return (
      <div className="flex items-center justify-center py-12 text-gray-500">
        {emptyMessage}
      </div>
    );
  }

  return (
    <List
      height={height}
      itemCount={items.length}
      itemSize={itemHeight}
      width="100%"
    >
      {Row}
    </List>
  );
}
