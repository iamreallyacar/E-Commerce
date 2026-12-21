import Link from "next/link";

export function StaffNav() {
  return (
    <nav aria-label="Staff navigation" className="mb-6 flex flex-wrap gap-4 border-b border-stone-300 pb-3 text-sm">
      <Link href="/staff" className="underline">
        Overview
      </Link>
      <Link href="/staff/products" className="underline">
        Products
      </Link>
      <Link href="/staff/categories" className="underline">
        Categories
      </Link>
      <Link href="/staff/orders" className="underline">
        Orders
      </Link>
      <Link href="/staff/webhooks" className="underline">
        Webhooks
      </Link>
      <Link href="/staff/emails" className="underline">
        Emails
      </Link>
    </nav>
  );
}
