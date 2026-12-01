
import {
  Code2,
  Palette,
  Megaphone,
  TrendingUp,
  Landmark,
  ArrowRight,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { getCategoryCounts } from "../../services/jobService";

// Home page par show hone wali popular job categories.
const categoryCards = [
  {
    id: 1,
    name: "IT Technology",
    jobs: null,
    query: "IT Technology",
    icon: Code2,
    iconBg: "bg-blue-100",
    iconColor: "text-blue-600",
  },
  {
    id: 2,
    name: "Designing",
    jobs: null,
    query: "Designing",
    icon: Palette,
    iconBg: "bg-purple-100",
    iconColor: "text-purple-600",
  },
  {
    id: 3,
    name: "Marketing",
    jobs: null,
    query: "Marketing",
    icon: Megaphone,
    iconBg: "bg-emerald-100",
    iconColor: "text-emerald-600",
  },
  {
    id: 4,
    name: "Sales",
    jobs: null,
    query: "Sales",
    icon: TrendingUp,
    iconBg: "bg-red-100",
    iconColor: "text-red-500",
  },
  {
    id: 5,
    name: "Finance",
    jobs: null,
    query: "Finance",
    icon: Landmark,
    iconBg: "bg-cyan-100",
    iconColor: "text-cyan-600",
  },
];

// Individual category card.
const CategoryCard = ({ category }) => {
  const Icon = category.icon;

  // Count ki availability ke mutabiq status show karein.
  const jobCount =
    category.jobs === null
      ? "Loading jobs…"
      : category.jobs === undefined
        ? "Unavailable"
        : `${category.jobs.toLocaleString()} jobs`;

  return (
    <Link
      to={`/jobs?category=${encodeURIComponent(category.query)}`}
      className="group rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-md"
    >
      {/* Category icon */}
      <div
        className={`mb-4 flex h-12 w-12 items-center justify-center rounded-xl ${category.iconBg}`}
      >
        <Icon
          size={24}
          strokeWidth={2}
          className={category.iconColor}
          aria-hidden="true"
        />
      </div>

      {/* Category name */}
      <h3 className="text-base font-semibold text-slate-900 transition-colors group-hover:text-blue-600">
        {category.name}
      </h3>

      {/* Available jobs count */}
      <p className="mt-1 text-sm font-medium text-slate-500">
        {jobCount}
      </p>
    </Link>
  );
};

const Categories = () => {
  const [categories, setCategories] = useState(categoryCards);
  const [loadError, setLoadError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  // API se category-wise job counts fetch karein.
  useEffect(() => {
    let active = true;

    getCategoryCounts()
      .then((results) => {
        // Component unmount hone ke baad state update na karein.
        if (!active) return;

        setCategories((currentCategories) =>
          currentCategories.map((category) => {
            const result = results.find(
              (item) =>
                item.name === category.query ||
                item.name === category.name,
            );

            return result
              ? { ...category, jobs: result.count }
              : { ...category, jobs: undefined };
          }),
        );
      })
      .catch((error) => {
        if (!active) return;

        setLoadError(
          error?.message || "Category counts are temporarily unavailable.",
        );

        setCategories((currentCategories) =>
          currentCategories.map((category) => ({
            ...category,
            jobs: undefined,
          })),
        );
      });

    // Cleanup: purani request ke results ko ignore karein.
    return () => {
      active = false;
    };
  }, [retryCount]);

  // Retry button ke zariye API request dobara chalayein.
  const handleRetry = () => {
    setLoadError("");
    setCategories(categoryCards);
    setRetryCount((count) => count + 1);
  };

  return (
    <section className="bg-slate-50 py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section heading and navigation */}
        <div className="mb-8 flex items-end justify-between gap-4 sm:mb-10">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Popular Job Categories
            </h2>

            <div className="mt-3 h-1 w-16 rounded-full bg-blue-600" />
          </div>

          <Link
            to="/jobs"
            className="group flex shrink-0 items-center gap-1.5 text-sm font-semibold text-blue-600 transition-colors hover:text-blue-700 sm:text-base"
          >
            View All

            <ArrowRight
              size={17}
              className="transition-transform duration-200 group-hover:translate-x-1"
              aria-hidden="true"
            />
          </Link>
        </div>

        {/* Category cards */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5 lg:gap-5">
          {categories.map((category) => (
            <CategoryCard key={category.id} category={category} />
          ))}
        </div>

        {/* API error and retry option */}
        {loadError && (
          <div
            className="mt-5 flex flex-wrap items-center gap-3 text-sm text-rose-600"
            role="alert"
          >
            <span>{loadError}</span>

            <button
              type="button"
              onClick={handleRetry}
              className="font-semibold underline underline-offset-2"
            >
              Retry
            </button>
          </div>
        )}
      </div>
    </section>
  );
};

export default Categories;
