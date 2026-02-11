export default function Newsletter() {
  return (
    <section className="bg-white">
      <div className="px-6 py-20 text-center space-y-6">
        <p className="text-xs uppercase tracking-[0.4em] text-slate-500">
          Drop alerts
        </p>
        <h2 className="text-3xl sm:text-4xl font-semibold text-slate-900">
          Be first in line when colors drop.
        </h2>
        <p className="text-slate-600 text-sm sm:text-base max-w-2xl mx-auto">
          Limited runs disappear fast. Join the crew for early access, restock
          alerts, and behind-the-scenes testing sessions.
        </p>
        <form className="flex flex-col sm:flex-row gap-3 justify-center pt-4">
          <input
            type="email"
            placeholder="Enter your email"
            required
            className="w-full sm:w-72 rounded-full border border-slate-300 px-5 py-3 text-sm focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-200"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center rounded-full bg-slate-900 px-6 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            Subscribe
          </button>
        </form>
        <p className="text-xs text-slate-400">
          No spam — just drops, tactics, and gear we stand behind.
        </p>
      </div>
    </section>
  );
}
