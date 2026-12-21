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
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left">
        <thead>
          <tr className="border-b border-stone-300">
            <th className="py-2 pr-4">Product</th>
            <th className="py-2 pr-4">Quantity</th>
            <th className="py-2 pr-4">Price</th>
            <th className="py-2">Total</th>
          </tr>
        </thead>
        <tbody>
          {lines.map((line, index) => (
            <tr key={index} className="border-b border-stone-200">
              <td className="py-2 pr-4">
                <div>{line.name}</div>
                {(line.variantLabel || line.sku) && (
                  <div className="text-sm text-stone-600">
                    {line.variantLabel}
                    {line.sku ? ` · SKU: ${line.sku}` : ""}
                  </div>
                )}
              </td>
              <td className="py-2 pr-4">{String(line.quantity)}</td>
              <td className="py-2 pr-4">{yen(line.price)}</td>
              <td className="py-2">{yen(line.price * line.quantity)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
