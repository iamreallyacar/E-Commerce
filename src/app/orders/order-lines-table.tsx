import { yen } from "@/pages-support/showing";

export interface OrderLineRow {
  name: string;
  variantLabel?: string;
  sku?: string;
  quantity: number;
  price: number;
}

export function OrderLinesTable({ lines }: { lines: OrderLineRow[] }) {
  return (
    <div className="brand-table-wrap">
      <table className="w-full border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-border bg-surface-subtle/70 text-xs font-semibold uppercase tracking-wide text-ink-muted">
            <th className="px-4 py-3">Product</th>
            <th className="px-4 py-3">Quantity</th>
            <th className="px-4 py-3">Price</th>
            <th className="px-4 py-3 text-right">Total</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border-subtle">
          {lines.map((line, index) => (
            <tr key={index}>
              <td className="px-4 py-3">
                <div className="font-medium text-foreground">{line.name}</div>
                {(line.variantLabel || line.sku) && (
                  <div className="text-xs text-ink-muted">
                    {line.variantLabel}
                    {line.sku ? ` · SKU: ${line.sku}` : ""}
                  </div>
                )}
              </td>
              <td className="px-4 py-3 tabular-nums text-ink-muted">{String(line.quantity)}</td>
              <td className="px-4 py-3 tabular-nums text-ink-muted">{yen(line.price)}</td>
              <td className="px-4 py-3 text-right tabular-nums font-medium text-foreground">
                {yen(line.price * line.quantity)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
