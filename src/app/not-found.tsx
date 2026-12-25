import Link from "next/link";

export default function NotFoundPage() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-col items-center gap-4 px-4 py-16 text-center">
      <h1 className="text-2xl font-semibold text-foreground">Page not found</h1>
      <p className="text-sm text-ink-muted">
        The page you are looking for does not exist or may have moved.
      </p>
      <Link href="/" className="brand-btn-primary text-sm">
        Browse catalogue
      </Link>
    </main>
  );
}
