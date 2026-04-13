import Link from "next/link";

export default function HomePage() {
  return (
    <div className="flex flex-col min-h-screen">
      {/* Navigation */}
      <nav className="border-b bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div className="flex items-center gap-2">
              <span className="text-xl font-bold text-brand-700">
                PatentXchange
              </span>
            </div>
            <div className="hidden md:flex items-center gap-6">
              <Link
                href="/patents"
                className="text-sm text-gray-600 hover:text-brand-600"
              >
                Browse Patents
              </Link>
              <Link
                href="/search"
                className="text-sm text-gray-600 hover:text-brand-600"
              >
                Search
              </Link>
              <Link
                href="/login"
                className="text-sm text-gray-600 hover:text-brand-600"
              >
                Sign In
              </Link>
              <Link
                href="/register"
                className="rounded-lg bg-brand-600 px-4 py-2 text-sm text-white hover:bg-brand-700"
              >
                Get Started
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <main className="flex-1">
        <section className="max-w-7xl mx-auto px-4 py-20 sm:px-6 lg:px-8">
          <div className="text-center">
            <h1 className="text-4xl font-bold tracking-tight text-gray-900 sm:text-6xl">
              The marketplace for
              <span className="text-brand-600"> patent innovation</span>
            </h1>
            <p className="mt-6 text-lg leading-8 text-gray-600 max-w-2xl mx-auto">
              Buy, sell, and license patents with AI-powered valuations, secure
              escrow, and a marketplace built for inventors and buyers.
            </p>
            <div className="mt-10 flex items-center justify-center gap-x-6">
              <Link
                href="/register"
                className="rounded-lg bg-brand-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-brand-700"
              >
                List a Patent
              </Link>
              <Link
                href="/patents"
                className="rounded-lg border border-gray-300 px-6 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50"
              >
                Browse Marketplace
              </Link>
            </div>
          </div>
        </section>

        {/* Feature grid */}
        <section className="bg-white py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <FeatureCard
                title="AI Valuations"
                description="Get instant, data-driven patent valuations based on citation analysis, claim strength, market comparables, and sector growth."
              />
              <FeatureCard
                title="Secure Transactions"
                description="Escrow-protected payments, standardized assignment agreements, and full audit trails for every transaction."
              />
              <FeatureCard
                title="Smart Discovery"
                description="Find patents by CPC code, jurisdiction, price range, and technology sector with faceted search and saved alerts."
              />
            </div>
          </div>
        </section>

        {/* Stats */}
        <section className="py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
              <StatCard label="Active Patents" value="--" />
              <StatCard label="Transactions" value="--" />
              <StatCard label="Jurisdictions" value="50+" />
              <StatCard label="Avg. Valuation Time" value="<1 min" />
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t bg-white py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-center text-sm text-gray-500">
            PatentXchange. Patent marketplace platform.
          </p>
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-xl border p-6">
      <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
      <p className="mt-2 text-sm text-gray-600">{description}</p>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-3xl font-bold text-brand-600">{value}</p>
      <p className="mt-1 text-sm text-gray-500">{label}</p>
    </div>
  );
}
