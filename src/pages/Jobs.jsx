
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Search,
  SlidersHorizontal,
  ChevronDown,
  ArrowUpDown,
} from "lucide-react";
import { useSearchParams } from "react-router-dom";

import {
  getJobs,
  JOB_CATEGORIES,
  searchJobs,
} from "../services/jobService";

import JobSearch from "../components/jobs/JobSearch";
import JobFilters from "../components/jobs/JobFilters";
import JobCard from "../components/jobs/JobCard";
import Loader from "../components/common/Loader";
import Pagination from "../components/common/Pagination";
import Modal from "../components/common/Modal";

import useToast from "../context/toast/useToast";

// Constants
const JOBS_PER_PAGE = 10;
const DEFAULT_FILTER = "All";

// Error message shown to users
const getErrorToastMessage = (message = "") => {
  const isNetworkError =
    /timed out|could not load|network|connection/i.test(message);

  const isRateLimited =
    /request limit reached|status 429/i.test(message);

  if (isNetworkError) {
    return "Connection lost. Please check your internet and try again.";
  }

  if (isRateLimited) {
    return "There are too many job requests right now. Please try again shortly.";
  }

  return "Something went wrong on our end. Please try again.";
};

const Jobs = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useToast();

  // URL filters
  const requestedCategory =
    searchParams.get("category") || DEFAULT_FILTER;

  // Jobs data
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState("");

  // Search inputs
  const [searchInput, setSearchInput] = useState(
    searchParams.get("search") || "",
  );

  const [locationInput, setLocationInput] = useState(
    searchParams.get("location") || "",
  );

  // Applied search values
  const [search, setSearch] = useState(
    searchParams.get("search") || "",
  );

  const [location, setLocation] = useState(
    searchParams.get("location") || "",
  );

  // Filter states
  const [category, setCategory] = useState(requestedCategory);

  const [jobType, setJobType] = useState(
    searchParams.get("jobType") || DEFAULT_FILTER,
  );

  const [experienceLevel, setExperienceLevel] = useState(
    searchParams.get("experience") || DEFAULT_FILTER,
  );

  const [salaryMin, setSalaryMin] = useState(
    searchParams.get("salaryMin") || "",
  );

  const [salaryMax, setSalaryMax] = useState(
    searchParams.get("salaryMax") || "",
  );

  const [salaryMinInput, setSalaryMinInput] = useState(
    searchParams.get("salaryMin") || "",
  );

  const [salaryMaxInput, setSalaryMaxInput] = useState(
    searchParams.get("salaryMax") || "",
  );

  // Sorting and pagination
  const [sortBy, setSortBy] = useState("Latest");
  const [currentPage, setCurrentPage] = useState(1);

  // Mobile filters modal
  const [showFilters, setShowFilters] = useState(false);

  const closeFilterModal = useCallback(() => {
    setShowFilters(false);
  }, []);

  // Fetch jobs when applied filters change
  useEffect(() => {
    let active = true;

    const fetchJobs = async () => {
      try {
        const items = await getJobs({
          category: category === DEFAULT_FILTER ? "" : category,
          search,
          location,
          jobType,
          experienceLevel,
          salaryMin,
          salaryMax,
        });

        if (!active) return;

        setJobs(items);
        setApiError("");
      } catch (error) {
        if (!active) return;

        const message =
          error?.message || "Unable to load job listings.";

        setApiError(message);

        showToast({
          type: "error",
          message: getErrorToastMessage(message),
        });
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    fetchJobs();

    // Prevent state updates after this effect is cleaned up
    return () => {
      active = false;
    };
  }, [
    category,
    search,
    location,
    jobType,
    experienceLevel,
    salaryMin,
    salaryMax,
    showToast,
  ]);

  // Filter handlers
  const changeCategory = (nextCategory) => {
    setApiError("");
    setLoading(true);
    setCurrentPage(1);
    setCategory(nextCategory);
  };

  const changeJobType = (nextJobType) => {
    setLoading(true);
    setCurrentPage(1);
    setJobType(nextJobType);
  };

  const changeExperienceLevel = (nextExperienceLevel) => {
    setLoading(true);
    setCurrentPage(1);
    setExperienceLevel(nextExperienceLevel);
  };

  // Apply search and salary filters
  const handleSearch = () => {
    const minSalary = salaryMinInput.trim();
    const maxSalary = salaryMaxInput.trim();

    if (
      minSalary &&
      maxSalary &&
      Number(minSalary) > Number(maxSalary)
    ) {
      setApiError(
        "Minimum salary must be less than or equal to maximum salary.",
      );

      return false;
    }

    const appliedSearch = searchInput.trim();
    const appliedLocation = locationInput.trim();

    setApiError("");
    setLoading(true);
    setCurrentPage(1);

    setSearch(appliedSearch);
    setLocation(appliedLocation);
    setSalaryMin(minSalary);
    setSalaryMax(maxSalary);

    // Keep applied filters in the URL
    const params = new URLSearchParams();

    if (appliedSearch) params.set("search", appliedSearch);
    if (appliedLocation) params.set("location", appliedLocation);
    if (category !== DEFAULT_FILTER) {
      params.set("category", category);
    }
    if (jobType !== DEFAULT_FILTER) {
      params.set("jobType", jobType);
    }
    if (experienceLevel !== DEFAULT_FILTER) {
      params.set("experience", experienceLevel);
    }
    if (minSalary) params.set("salaryMin", minSalary);
    if (maxSalary) params.set("salaryMax", maxSalary);

    setSearchParams(params);

    return true;
  };

  const handleSearchKeyDown = (event) => {
    if (event.key === "Enter") {
      handleSearch();
    }
  };

  // Available categories
  const categoryOptions = useMemo(() => {
    const jobCategories = jobs
      .map((job) => job.category)
      .filter(Boolean);

    const availableCategories = [
      ...JOB_CATEGORIES,
      category === DEFAULT_FILTER ? "" : category,
      ...jobCategories,
    ].filter(Boolean);

    return [
      DEFAULT_FILTER,
      ...new Set(availableCategories),
    ];
  }, [jobs, category]);

  // Apply local search filters and sorting
  const filteredJobs = useMemo(() => {
    const result = searchJobs(jobs, {
      search,
      location,
      category: category === DEFAULT_FILTER ? "" : category,
    });

    if (sortBy === "Company") {
      return [...result].sort((a, b) =>
        a.company.localeCompare(b.company),
      );
    }

    if (sortBy === "Title") {
      return [...result].sort((a, b) =>
        a.title.localeCompare(b.title),
      );
    }

    return result;
  }, [jobs, search, location, category, sortBy]);

  // Pagination calculations
  const totalPages = Math.ceil(
    filteredJobs.length / JOBS_PER_PAGE,
  );

  const visibleJobs = filteredJobs.slice(
    (currentPage - 1) * JOBS_PER_PAGE,
    currentPage * JOBS_PER_PAGE,
  );

  // Reset all filters and search values
  const resetFilters = () => {
    setLoading(true);
    setCurrentPage(1);

    setSearchInput("");
    setLocationInput("");

    setSearch("");
    setLocation("");

    changeCategory(DEFAULT_FILTER);
    setJobType(DEFAULT_FILTER);
    setExperienceLevel(DEFAULT_FILTER);

    setSalaryMin("");
    setSalaryMax("");

    setSalaryMinInput("");
    setSalaryMaxInput("");

    setSortBy("Latest");
    setSearchParams(new URLSearchParams());

    showToast({
      type: "info",
      message: "Filters have been cleared.",
    });
  };

  return (
    <main className="min-h-screen bg-slate-50">
      {/* API error message */}
      {apiError && (
        <p
          role="status"
          className="mx-auto max-w-7xl px-4 pt-4 text-sm text-amber-700"
        >
          Live listings are temporarily unavailable. {apiError}
        </p>
      )}

      {/* Hero and search section */}
      <section className="bg-slate-950 px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="max-w-2xl">
            <p className="mb-3 text-sm font-semibold uppercase tracking-wider text-blue-400">
              Find Your Next Opportunity
            </p>

            <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl">
              Find Jobs That Match
              <span className="text-blue-500"> Your Future</span>
            </h1>

            <p className="mt-4 text-sm leading-6 text-slate-400 sm:text-base">
              Explore opportunities from companies across industries and career
              fields.
            </p>
          </div>

          <JobSearch
            searchInput={searchInput}
            setSearchInput={setSearchInput}
            locationInput={locationInput}
            setLocationInput={setLocationInput}
            onSearch={handleSearch}
            onKeyDown={handleSearchKeyDown}
            loading={loading}
          />
        </div>
      </section>

      {/* Jobs listing section */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Mobile filters toolbar */}
        <div className="mb-5 flex items-center justify-between lg:hidden">
          <button
            type="button"
            onClick={() => setShowFilters(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-sm"
          >
            <SlidersHorizontal size={18} />
            Filters
          </button>

          <span className="text-sm font-medium text-slate-500">
            {loading ? "Loading..." : `${filteredJobs.length} jobs`}
          </span>
        </div>

        {/* Filters and job results */}
        <div className="grid gap-8 lg:grid-cols-[260px_minmax(0,1fr)]">
          {/* Desktop filters */}
          <aside className="hidden h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:block">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-slate-900">
                Filters
              </h2>

              <button
                type="button"
                onClick={resetFilters}
                className="text-xs font-semibold text-blue-600 transition hover:text-blue-700"
              >
                Reset
              </button>
            </div>

            <div className="mt-7">
              <JobFilters
                idPrefix="desktop-filter"
                category={category}
                categoryOptions={categoryOptions}
                setCategory={changeCategory}
                jobType={jobType}
                setJobType={changeJobType}
                experienceLevel={experienceLevel}
                setExperienceLevel={changeExperienceLevel}
                salaryMinInput={salaryMinInput}
                setSalaryMinInput={setSalaryMinInput}
                salaryMaxInput={salaryMaxInput}
                setSalaryMaxInput={setSalaryMaxInput}
                locationInput={locationInput}
                setLocationInput={setLocationInput}
              />

              <button
                type="button"
                onClick={handleSearch}
                className="mt-5 w-full rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
              >
                Apply Filters
              </button>
            </div>

            {/* Active filters */}
            {(category !== DEFAULT_FILTER ||
              jobType !== DEFAULT_FILTER ||
              experienceLevel !== DEFAULT_FILTER ||
              salaryMin ||
              salaryMax ||
              search ||
              location) && (
              <div className="mt-7 rounded-xl bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Active filters
                </p>

                <div className="mt-3 flex flex-wrap gap-2">
                  {search && (
                    <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
                      {search}
                    </span>
                  )}

                  {location && (
                    <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
                      {location}
                    </span>
                  )}

                  {category !== DEFAULT_FILTER && (
                    <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
                      {category}
                    </span>
                  )}

                  {jobType !== DEFAULT_FILTER && (
                    <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
                      {jobType}
                    </span>
                  )}

                  {experienceLevel !== DEFAULT_FILTER && (
                    <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
                      {experienceLevel}
                    </span>
                  )}

                  {(salaryMin || salaryMax) && (
                    <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
                      ${salaryMin || "0"} – ${salaryMax || "Any"}
                    </span>
                  )}
                </div>
              </div>
            )}
          </aside>

          {/* Job results */}
          <div className="min-w-0">
            {/* Results header and sorting */}
            <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Latest Jobs
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  {loading
                    ? "Loading latest opportunities..."
                    : `${filteredJobs.length} opportunities found`}
                </p>
              </div>

              {/* Sorting */}
              <div className="relative w-fit">
                <ArrowUpDown
                  size={15}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <select
                  value={sortBy}
                  onChange={(event) => setSortBy(event.target.value)}
                  className="appearance-none rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-9 text-sm font-medium text-slate-700 outline-none transition focus:border-blue-500"
                >
                  <option value="Latest">Latest</option>
                  <option value="Company">Company</option>
                  <option value="Title">Job Title</option>
                </select>

                <ChevronDown
                  size={15}
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
              </div>
            </div>

            {/* Job cards and loading states */}
            <div className="space-y-4">
              {loading && (
                <Loader
                  text="Loading live jobs..."
                  className="min-h-40 rounded-2xl bg-white"
                />
              )}

              {!loading &&
                filteredJobs.length > 0 &&
                visibleJobs.map((job) => (
                  <JobCard key={job.id} job={job} />
                ))}

              {/* Empty state */}
              {!loading && filteredJobs.length === 0 && (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-slate-100">
                    <Search
                      size={24}
                      className="text-slate-400"
                    />
                  </div>

                  <h3 className="mt-5 text-lg font-bold text-slate-900">
                    {apiError ? "Could not load jobs" : "No jobs found"}
                  </h3>

                  <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
                    {apiError ||
                      "We could not find any opportunities matching your current search and filters. Try different keywords or clear the filters."}
                  </p>

                  <button
                    type="button"
                    onClick={resetFilters}
                    className="mt-5 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
                  >
                    Clear Filters
                  </button>
                </div>
              )}
            </div>

            {/* Pagination */}
            {!loading && (
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
                className="mt-7"
              />
            )}
          </div>
        </div>
      </section>

      {/* Mobile filters modal */}
      <Modal
        isOpen={showFilters}
        onClose={closeFilterModal}
        title="Refine Results"
        size="sm"
        footer={
          <div className="flex w-full gap-3">
            <button
              type="button"
              onClick={resetFilters}
              className="flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Reset
            </button>

            <button
              type="button"
              onClick={() => {
                if (handleSearch()) {
                  setShowFilters(false);
                }
              }}
              className="flex-1 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
            >
              Apply filters
            </button>
          </div>
        }
      >
        <div className="lg:hidden">
          <JobFilters
            idPrefix="mobile-filter"
            category={category}
            categoryOptions={categoryOptions}
            setCategory={changeCategory}
            jobType={jobType}
            setJobType={changeJobType}
            experienceLevel={experienceLevel}
            setExperienceLevel={changeExperienceLevel}
            salaryMinInput={salaryMinInput}
            setSalaryMinInput={setSalaryMinInput}
            salaryMaxInput={salaryMaxInput}
            setSalaryMaxInput={setSalaryMaxInput}
            locationInput={locationInput}
            setLocationInput={setLocationInput}
          />
        </div>
      </Modal>
    </main>
  );
};

export default Jobs;
