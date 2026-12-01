
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search,
  MapPin,
  ArrowRight,
  BriefcaseBusiness,
  Building2,
  Users,
  Star,
  CheckCircle2,
} from "lucide-react";

import heroImage from "../../assets/hireflow-hero.jpg";

import {
  getCategoryCounts,
  getJobs,
} from "../../services/jobService";

// Static configuration
const JOBS_FETCH_LIMIT = 50;

// Statistics displayed in the hero section.
const HERO_STATS = [
  {
    label: "Active Jobs",
    note: "Open roles from current listings",
    Icon: BriefcaseBusiness,
    boxClass: "bg-blue-500/15",
    iconClass: "text-blue-300",
  },
  {
    label: "Companies",
    note: "Companies with current openings",
    Icon: Building2,
    boxClass: "bg-cyan-500/15",
    iconClass: "text-cyan-300",
  },
  {
    label: "Job Seekers",
    value: "10K+",
    note: "Professionals exploring opportunities",
    Icon: Users,
    boxClass: "bg-violet-500/15",
    iconClass: "text-violet-300",
  },
  {
    label: "User Rating",
    value: "4.8/5",
    note: "A better way to find your next role",
    Icon: Star,
    boxClass: "bg-amber-500/15",
    iconClass: "fill-amber-300 text-amber-300",
  },
];

// Creates URL parameters for job searches.
const createJobSearchParams = ({ search, location, category }) => {
  const params = new URLSearchParams();

  if (search?.trim()) {
    params.set("search", search.trim());
  }

  if (location?.trim()) {
    params.set("location", location.trim());
  }

  if (category) {
    params.set("category", category);
  }

  return params;
};

function Hero() {
  const navigate = useNavigate();

  // Search form state
  const [searchTerm, setSearchTerm] = useState("");
  const [location, setLocation] = useState("");

  // Live statistics state
  const [liveStats, setLiveStats] = useState(null);

  // Popular categories state
  const [popularCategories, setPopularCategories] = useState([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);

  // Fetch job statistics when the component mounts.
  useEffect(() => {
    let isActive = true;

    getJobs({ limit: JOBS_FETCH_LIMIT })
      .then((jobs) => {
        if (!isActive) return;

        setLiveStats({
          jobs: jobs.length,
          companies: new Set(
            jobs.map((job) => job.companyName).filter(Boolean)
          ).size,
        });
      })
      .catch(() => {
        if (isActive) {
          setLiveStats({
            jobs: null,
            companies: null,
          });
        }
      });

    // Prevent state updates after the component unmounts.
    return () => {
      isActive = false;
    };
  }, []);

  // Fetch popular job categories when the component mounts.
  useEffect(() => {
    let isActive = true;

    getCategoryCounts()
      .then((categories) => {
        if (!isActive) return;

        setPopularCategories(
          categories.filter((category) => Number(category.count) > 0)
        );
      })
      .catch(() => {
        if (isActive) {
          setPopularCategories([]);
        }
      })
      .finally(() => {
        if (isActive) {
          setCategoriesLoading(false);
        }
      });

    // Prevent state updates after the component unmounts.
    return () => {
      isActive = false;
    };
  }, []);

  // Prepare statistics for display.
  const heroStats = HERO_STATS.map((stat) => {
    let value = stat.value;

    if (stat.label === "Active Jobs") {
      value = liveStats?.jobs?.toLocaleString() ?? "—";
    }

    if (stat.label === "Companies") {
      value = liveStats?.companies?.toLocaleString() ?? "—";
    }

    return {
      ...stat,
      value,
    };
  });

  // Handle job search form submission.
  const handleSearch = (event) => {
    event.preventDefault();

    const params = createJobSearchParams({
      search: searchTerm,
      location,
    });

    const queryString = params.toString();

    navigate(queryString ? `/jobs?${queryString}` : "/jobs");
  };

  // Navigate to jobs filtered by the selected category.
  const handlePopularCategory = (category) => {
    setSearchTerm("");

    const params = createJobSearchParams({
      category,
      location,
    });

    navigate(`/jobs?${params.toString()}`);
  };

  return (
    <section className="relative isolate overflow-hidden bg-[#061a3a] text-white">
      {/* Hero background image and overlays */}
      <div
        className="absolute inset-0 -z-30 bg-contain bg-right bg-no-repeat"
        style={{
          backgroundImage: `url(${heroImage})`,
        }}
      />

      <div className="absolute inset-0 -z-20 bg-[#031632]/45" />

      <div className="absolute inset-y-0 left-0 -z-10 w-full bg-gradient-to-r from-[#031936] via-[#061a3a]/90 to-transparent lg:w-[76%]" />

      <div className="absolute bottom-0 left-0 right-0 -z-10 h-48 bg-gradient-to-t from-[#031936] via-[#031936]/70 to-transparent" />

      <div className="pointer-events-none absolute -right-40 top-0 -z-10 h-[500px] w-[500px] rounded-full bg-blue-500/10 blur-3xl" />

      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <div className="relative grid min-h-[650px] items-center lg:min-h-[680px]">
          <div className="relative z-10 max-w-3xl py-16 sm:py-20 lg:py-24">
            {/* Hero heading and introduction */}
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-cyan-300/20 bg-cyan-400/10 px-4 py-2 text-xs font-semibold text-cyan-100 shadow-lg backdrop-blur-md sm:text-sm">
              <span>Find your next opportunity</span>
            </div>

            <h1 className="max-w-3xl text-3xl font-extrabold leading-[1.05] tracking-tight sm:text-4xl md:text-5xl lg:text-6xl xl:text-7xl">
              Find Your{" "}
              <span className="bg-gradient-to-r from-cyan-300 via-blue-300 to-sky-400 bg-clip-text text-transparent">
                Dream Job
              </span>
              <br />
              with HireFlow
            </h1>

            <p className="mt-6 max-w-2xl text-sm leading-7 text-slate-200 sm:text-base lg:text-lg">
              Discover thousands of job opportunities from top companies. Build
              your career with the right opportunity.
            </p>

            {/* Job search form */}
            <form
              onSubmit={handleSearch}
              className="mt-8 max-w-3xl rounded-2xl border border-white/20 bg-white p-2 shadow-2xl shadow-black/30 sm:p-2.5"
            >
              <div className="grid gap-2 md:grid-cols-[1fr_0.82fr_auto]">
                <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3.5 transition focus-within:border-blue-400 focus-within:ring-2 focus-within:ring-blue-100">
                  <Search className="h-5 w-5 shrink-0 text-slate-400" />

                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(event) => setSearchTerm(event.target.value)}
                    placeholder="Job title, skills, or company..."
                    className="min-w-0 w-full bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400"
                  />
                </div>

                <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3.5 transition focus-within:border-blue-400 focus-within:ring-2 focus-within:ring-blue-100">
                  <MapPin className="h-5 w-5 shrink-0 text-slate-400" />

                  <input
                    type="text"
                    value={location}
                    onChange={(event) => setLocation(event.target.value)}
                    placeholder="City or location"
                    className="min-w-0 w-full bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400"
                  />
                </div>

                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-900/20 transition hover:bg-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-300 md:px-7"
                >
                  Search Jobs
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </form>

            {/* Popular job categories */}
            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <span className="mr-1 text-xs font-semibold text-slate-300 sm:text-sm">
                Popular:
              </span>

              {popularCategories.map(({ name, count }) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => handlePopularCategory(name)}
                  className="rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium text-slate-100 backdrop-blur-sm transition hover:border-blue-300/40 hover:bg-blue-500/20 hover:text-white sm:text-sm"
                >
                  {name} ({Number(count).toLocaleString()})
                </button>
              ))}

              {categoriesLoading && popularCategories.length === 0 && (
                <span className="text-xs text-slate-300 sm:text-sm">
                  Loading live categories...
                </span>
              )}

              {!categoriesLoading && popularCategories.length === 0 && (
                <span className="text-xs text-slate-300 sm:text-sm">
                  Live categories are currently unavailable.
                </span>
              )}
            </div>

            {/* Platform trust indicators */}
            <div className="mt-7 flex flex-wrap gap-x-5 gap-y-3 text-xs text-slate-300 sm:text-sm">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                Verified opportunities
              </div>

              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                Trusted companies
              </div>

              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                Free for job seekers
              </div>
            </div>
          </div>
        </div>

        {/* Hero statistics */}
        <div className="relative z-10 border-t border-white/10 py-7 sm:py-8 lg:py-9">
          <div className="grid grid-cols-2 gap-y-7 sm:grid-cols-4 sm:divide-x sm:divide-white/10">
            {heroStats.map(
              ({ label, value, note, Icon, boxClass, iconClass }) => (
                <div
                  key={label}
                  className="flex items-center justify-center gap-3 sm:px-6"
                >
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${boxClass}`}
                  >
                    <Icon className={`h-5 w-5 ${iconClass}`} />
                  </div>

                  <div>
                    <p className="text-2xl font-extrabold sm:text-3xl">
                      {value}
                    </p>

                    <p className="mt-1 text-xs text-slate-300 sm:text-sm">
                      {label}
                    </p>

                    <p className="mt-0.5 max-w-40 text-xs leading-4 text-slate-400">
                      {note}
                    </p>
                  </div>
                </div>
              )
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export default Hero;
