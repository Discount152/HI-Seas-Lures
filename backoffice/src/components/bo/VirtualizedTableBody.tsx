"use client";

import { FixedSizeList as List } from "react-window";
import { TBody } from "@/components/ui/Table";

type VirtualizedTableBodyProps<T> = {
  items: T[];
  height?: number;
  itemHeight?: number;
  renderRow: (item: T, index: number, style: React.CSSProperties) => React.ReactNode;
  emptyMessage?: string;
};

/**
 * Virtualized table body component for rendering large lists efficiently.
 * Only renders visible rows, dramatically improving performance for 100+ items.
 * Use this when you have many rows that need to be displayed at once.
 */
export function VirtualizedTableBody<T>({
  items,
  height = 600,
  itemHeight = 60,
  renderRow,
  emptyMessage = "No items",
}: VirtualizedTableBodyProps<T>) {
  if (items.length === 0) {
    return (
      <TBody>
        <tr>
          <td colSpan={100} className="text-center py-12 text-gray-500">
            {emptyMessage}
          </td>
        </tr>
      </TBody>
    );
  }

  const Row = ({ index, style }: { index: number; style: React.CSSProperties }) => (
    <div style={style}>{renderRow(items[index], index, style)}</div>
  );

  return (
    <div style={{ height, overflow: "auto" }}>
      <List
        height={height}
        itemCount={items.length}
        itemSize={itemHeight}
        width="100%"
      >
        {Row}
      </List>
    </div>
  );
}
