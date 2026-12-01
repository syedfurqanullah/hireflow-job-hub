
import { useEffect, useState } from "react";
import {
  Bookmark,
  BriefcaseBusiness,
  Building2,
  MapPin,
  Search,
} from "lucide-react";
import { Link } from "react-router-dom";

import { getJobs } from "../services/jobService";
import { getSavedJobs, toggleSavedJob } from "../services/savedJobs";
import { getApplications } from "../services/applications";
import { getCurrentUser } from "../services/auth";

import useToast from "../context/toast/useToast";

import CompanyLogo from "../components/common/CompanyLogo";
import DashboardStats from "../components/dashboard/DashboardStats";
import SavedJobCard from "../components/dashboard/SavedJobCard";
import ApplicationCard from "../components/dashboard/ApplicationCard";
import Sidebar from "../components/dashboard/Sidebar";

// Dashboard routes
const JOBS_ROUTE = "/jobs";

// Recommended jobs configuration
const RECOMMENDED_JOBS_LIMIT = 6;

// Dashboard header
const DashboardHeader = () => {
  return (
    <section className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <div>
          <p className="text-sm font-semibold text-blue-600">
            HireFlow dashboard
          </p>

          <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
            Your job workspace
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Browse current openings and manage the jobs you save.
          </p>
        </div>

        <Link
          to={JOBS_ROUTE}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
        >
          <Search size={17} />
          Find jobs
        </Link>
      </div>
    </section>
  );
};

// Display dashboard request or storage errors
const DashboardError = ({ message }) => {
  if (!message) return null;

  return (
    <p
      role="alert"
      className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800"
    >
      {message}
    </p>
  );
};

// Empty saved jobs state
const EmptySavedJobs = () => {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
      <Bookmark className="mx-auto text-slate-400" />

      <p className="mt-3 font-semibold text-slate-800">
        No saved jobs yet
      </p>

      <p className="mt-1 text-sm text-slate-500">
        Use the bookmark button on a listing to save it here.
      </p>

      <Link
        to={JOBS_ROUTE}
        className="mt-4 inline-flex rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white"
      >
        Browse live jobs
      </Link>
    </div>
  );
};

// Saved jobs section
const SavedJobsSection = ({ savedJobs, onRemove }) => {
  return (
    <section id="saved-jobs" className="scroll-mt-28">
      <div className="mb-5 flex items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Saved jobs
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Jobs you’ve saved for quick access.
          </p>
        </div>

        <span className="text-sm text-slate-500">
          {savedJobs.length} saved
        </span>
      </div>

      {savedJobs.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2">
          {savedJobs.map((job) => (
            <SavedJobCard
              key={job.id}
              job={job}
              onRemove={onRemove}
            />
          ))}
        </div>
      ) : (
        <EmptySavedJobs />
      )}
    </section>
  );
};

// Loading placeholders for recommended jobs
const RecommendedJobsSkeleton = () => {
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {[1, 2, 3].map((item) => (
        <div
          key={item}
          className="h-44 animate-pulse rounded-2xl bg-white"
        />
      ))}
    </div>
  );
};

// Individual recommended job card
const RecommendedJobCard = ({ job, isSaved, onToggleSaved }) => {
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center gap-3">
        <CompanyLogo
          name={job.company}
          src={job.companyLogo}
          className="h-11 w-11 text-base"
        />

        <div className="min-w-0">
          <Link
            to={`/jobs/${job.id}`}
            className="break-words font-bold text-slate-900 hover:text-blue-600 [overflow-wrap:anywhere]"
          >
            {job.title}
          </Link>

          <p className="mt-1 break-words text-sm text-slate-500 [overflow-wrap:anywhere]">
            {job.company}
          </p>
        </div>
      </div>

      <p className="mt-4 flex items-center gap-2 text-sm text-slate-500">
        <MapPin size={15} />
        {job.location}
      </p>

      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
        <span className="break-words text-sm font-semibold text-slate-700 [overflow-wrap:anywhere]">
          {job.salary}
        </span>

        <button
          type="button"
          onClick={() => onToggleSaved(job)}
          aria-label={isSaved ? "Remove saved job" : "Save job"}
          aria-pressed={isSaved}
          className="rounded-lg p-2 text-blue-600 hover:bg-blue-50"
        >
          <Bookmark
            size={17}
            className={isSaved ? "fill-current" : ""}
          />
        </button>
      </div>
    </article>
  );
};

// Recommended jobs section
const RecommendedJobsSection = ({
  jobs,
  loading,
  error,
  savedJobs,
  onToggleSaved,
}) => {
  const recommendedJobs = jobs.slice(0, RECOMMENDED_JOBS_LIMIT);

  return (
    <section id="recommended-jobs" className="scroll-mt-28">
      <div className="mb-5">
        <h2 className="text-xl font-bold text-slate-900">
          Recommended jobs
        </h2>

        <p className="mt-1 text-sm text-slate-500">
          Recent opportunities from current listings.
        </p>
      </div>

      {loading ? (
        <RecommendedJobsSkeleton />
      ) : recommendedJobs.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {recommendedJobs.map((job) => {
            const isSaved = savedJobs.some(
              (savedJob) => savedJob.id === job.id
            );

            return (
              <RecommendedJobCard
                key={job.id}
                job={job}
                isSaved={isSaved}
                onToggleSaved={onToggleSaved}
              />
            );
          })}
        </div>
      ) : (
        <p className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
          {error || "No live jobs are available right now."}
        </p>
      )}
    </section>
  );
};

// Calculate dashboard statistics
const getDashboardStats = (jobs, savedJobs, applications) => {
  const companies = new Set(
    jobs.map((job) => job.companyName).filter(Boolean)
  ).size;

  const categories = new Set(
    jobs.map((job) => job.category)
  ).size;

  return [
    {
      label: "Live jobs loaded",
      value: jobs.length,
      Icon: BriefcaseBusiness,
    },
    {
      label: "Companies hiring",
      value: companies,
      Icon: Building2,
    },
    {
      label: "Saved jobs",
      value: savedJobs.length,
      Icon: Bookmark,
    },
    {
      label: "Applications",
      value: applications.length,
      Icon: BriefcaseBusiness,
    },
    {
      label: "Job categories",
      value: categories,
      Icon: Search,
    },
  ];
};

// Main dashboard page
const Dashboard = () => {
  const [jobs, setJobs] = useState([]);
  const [savedJobs, setSavedJobs] = useState(getSavedJobs);

  const [applications, setApplications] = useState(() =>
    getApplications(getCurrentUser()?.email)
  );

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const { showToast } = useToast();

  // Load jobs and synchronize saved jobs and applications.
  useEffect(() => {
    let active = true;

    const loadJobs = async () => {
      try {
        const items = await getJobs();

        if (active) {
          setJobs(items);
        }
      } catch (requestError) {
        if (active) {
          setError(
            requestError?.message || "Unable to load live jobs."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    // Refresh locally stored data when another tab changes it.
    const syncSavedJobs = () => {
      setSavedJobs(getSavedJobs());
    };

    const syncApplications = () => {
      setApplications(
        getApplications(getCurrentUser()?.email)
      );
    };

    loadJobs();

    window.addEventListener("storage", syncSavedJobs);
    window.addEventListener("storage", syncApplications);

    return () => {
      active = false;

      window.removeEventListener("storage", syncSavedJobs);
      window.removeEventListener("storage", syncApplications);
    };
  }, []);

  // Handle saving and removing jobs.
  const handleToggleSaved = (job) => {
    try {
      const updatedJobs = toggleSavedJob(job);

      setSavedJobs(updatedJobs);

      const isSaved = updatedJobs.some(
        (item) => item.id === job.id
      );

      showToast({
        type: "success",
        message: isSaved
          ? "Job saved successfully."
          : "Job removed from your saved jobs.",
      });
    } catch (storageError) {
      const message =
        storageError?.message ||
        "Something went wrong on our end. Please try again.";

      setError(message);

      showToast({
        type: "error",
        message,
      });
    }
  };

  const stats = getDashboardStats(jobs, savedJobs, applications);

  return (
    <main className="min-h-screen bg-slate-50">
      <DashboardHeader />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <DashboardError message={error} />

        <div className="dashboard-layout mt-6 grid grid-cols-1 gap-6 md:items-start lg:gap-8">
          <Sidebar />

          <div className="min-w-0 space-y-10">
            <DashboardStats stats={stats} loading={loading} />

            <SavedJobsSection
              savedJobs={savedJobs}
              onRemove={handleToggleSaved}
            />

            <RecommendedJobsSection
              jobs={jobs}
              loading={loading}
              error={error}
              savedJobs={savedJobs}
              onToggleSaved={handleToggleSaved}
            />

            <ApplicationCard applications={applications} />
          </div>
        </div>
      </div>
    </main>
  );
};

export default Dashboard;
