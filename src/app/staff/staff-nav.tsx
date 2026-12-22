import Link from "next/link";

const STAFF_LINKS = [
  { href: "/staff", label: "Overview" },
  { href: "/staff/products", label: "Products" },
  { href: "/staff/categories", label: "Categories" },
  { href: "/staff/orders", label: "Orders" },
  { href: "/staff/webhooks", label: "Webhooks" },
  { href: "/staff/emails", label: "Emails" },
];

export function StaffNav() {
  return (
    <nav
      aria-label="Staff navigation"
      className="mb-6 flex flex-wrap gap-2 border-b border-border pb-3.5 text-sm"
    >
      {STAFF_LINKS.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className="rounded-md border border-border bg-surface px-3 py-1.5 font-medium text-ink-muted transition-colors hover:border-forest/50 hover:bg-forest-soft hover:text-forest"
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
