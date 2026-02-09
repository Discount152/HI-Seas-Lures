export default function Footer() {
  return (
    <footer className="mt-10 border-t" style={{ borderColor: "var(--border)" }}>
      <div className="max-w-6xl 2xl:max-w-7xl mx-auto px-4 py-8 flex flex-col md:flex-row gap-4 md:items-center md:justify-between">
        <div className="text-sm muted">
          &copy; {new Date().getFullYear()} HI Seas Lures. Built with Django &amp; Next.js.
        </div>
      </div>
    </footer>
  );
}
