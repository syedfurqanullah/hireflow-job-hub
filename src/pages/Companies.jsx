
import { useEffect, useMemo, useState } from "react";
import { AlertCircle, Building2, RefreshCw } from "lucide-react";

import { getCompanies } from "../services/jobService";
import CompanySearch from "../components/companies/CompanySearch";
import CompanyCard from "../components/companies/CompanyCard";

// Number of skeleton cards displayed while loading.
const SKELETON_COUNT = 6;

const Companies = () => {
  const [companies, setCompanies] = useState([]);
  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Changing this value triggers a fresh API request.
  const [retryCount, setRetryCount] = useState(0);

  // Fetch companies on page load and whenever the user retries.
  useEffect(() => {
    let active = true;

    const loadCompanies = async () => {
      setLoading(true);
      setError("");

      try {
        const data = await getCompanies();

        if (active) {
          setCompanies(Array.isArray(data) ? data : []);
        }
      } catch (requestError) {
        if (active) {
          setError(
            requestError?.message || "Unable to load companies.",
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadCompanies();

    // Prevent state updates after the component unmounts.
    return () => {
      active = false;
    };
  }, [retryCount]);

  // Retry by triggering the loading effect again.
  const handleRetry = () => {
    setRetryCount((previous) => previous + 1);
  };

  // Filter companies according to the search query.
  const filteredCompanies = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) {
      return companies;
    }

    return companies.filter((company) => {
      const name = String(company.name ?? "").toLowerCase();
      const industry = String(company.industry ?? "").toLowerCase();
      const location = String(company.location ?? "").toLowerCase();

      return (
        name.includes(query) ||
        industry.includes(query) ||
        location.includes(query)
      );
    });
  }, [companies, search]);

  return (
    <main className="min-h-screen bg-slate-50">
      {/* Hero section */}
      <section className="bg-slate-900">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <p className="text-sm font-semibold uppercase tracking-wider text-blue-400">
            Explore Companies
          </p>

          <h1 className="mt-3 text-3xl font-bold text-white sm:text-4xl lg:text-5xl">
            Discover Great Companies
          </h1>

          <p className="mt-5 max-w-2xl text-lg text-slate-300">
            Discover companies hiring across industries
          </p>
        </div>
      </section>

      {/* Company search */}
      <section className="-mt-7 px-4 sm:px-6 lg:px-8">
        <CompanySearch value={search} onChange={setSearch} />
      </section>

      {/* Company listings */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-7">
          <h2 className="text-2xl font-bold text-slate-900">
            Hiring Companies
          </h2>

          {!loading && !error && (
            <p className="mt-1 text-sm text-slate-500">
              {filteredCompanies.length} companies found
            </p>
          )}
        </div>

        {/* Loading skeletons */}
        {loading && (
          <div
            className="grid gap-6 md:grid-cols-2 xl:grid-cols-3"
            role="status"
            aria-label="Loading companies"
          >
            {Array.from({ length: SKELETON_COUNT }, (_, index) => (
              <div
                key={index}
                className="animate-pulse rounded-3xl bg-white p-6"
              >
                <div className="h-14 w-14 rounded-2xl bg-slate-200" />

                <div className="mt-6 h-5 w-2/3 rounded bg-slate-200" />

                <div className="mt-4 h-4 w-full rounded bg-slate-100" />

                <div className="mt-2 h-4 w-3/4 rounded bg-slate-100" />
              </div>
            ))}
          </div>
        )}

        {/* Error state */}
        {!loading && error && (
          <div className="rounded-3xl bg-white p-12 text-center">
            <AlertCircle
              className="mx-auto text-red-500"
              size={36}
              aria-hidden="true"
            />

            <h3 className="mt-4 font-bold">
              Unable to load companies
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              {error}
            </p>

            <button
              type="button"
              onClick={handleRetry}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
            >
              <RefreshCw size={16} aria-hidden="true" />
              Try Again
            </button>
          </div>
        )}

        {/* Company cards */}
        {!loading && !error && filteredCompanies.length > 0 && (
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {filteredCompanies.map((company) => (
              <CompanyCard
                key={company.id}
                company={company}
              />
            ))}
          </div>
        )}

        {/* Empty search results */}
        {!loading && !error && filteredCompanies.length === 0 && (
          <div className="rounded-3xl bg-white p-12 text-center">
            <Building2
              className="mx-auto text-slate-400"
              size={40}
              aria-hidden="true"
            />

            <h3 className="mt-4 font-bold">
              No companies found
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              Try another search.
            </p>
          </div>
        )}
      </section>
    </main>
  );
};

export default Companies;
