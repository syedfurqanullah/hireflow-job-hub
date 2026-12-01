
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  BriefcaseBusiness,
  ExternalLink,
  MapPin,
} from "lucide-react";
import { Link, useParams } from "react-router-dom";

import CompanyLogo from "../components/common/CompanyLogo";
import { getCompanyById } from "../services/jobService";

// Route constants
const COMPANIES_ROUTE = "/companies";

// Loading state
const CompanyLoading = () => {
  return (
    <main className="min-h-[60vh] bg-slate-50 px-4 py-12">
      <div className="mx-auto h-72 max-w-5xl animate-pulse rounded-3xl bg-white" />
    </main>
  );
};

// Error state
const CompanyUnavailable = ({ message }) => {
  return (
    <main className="min-h-[60vh] bg-slate-50 px-4 py-16">
      <div className="mx-auto max-w-xl rounded-3xl bg-white p-8 text-center shadow-sm">
        <h1 className="text-2xl font-bold text-slate-900">
          Company unavailable
        </h1>

        <p className="mt-3 text-sm text-slate-500">{message}</p>

        <Link
          to={COMPANIES_ROUTE}
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white"
        >
          <ArrowLeft size={16} />
          Back to companies
        </Link>
      </div>
    </main>
  );
};

// Company information header
const CompanyHeader = ({ company, openJobs }) => {
  return (
    <section className="border-b border-slate-200 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <Link
          to={COMPANIES_ROUTE}
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-blue-600"
        >
          <ArrowLeft size={16} />
          All companies
        </Link>

        <div className="mt-7 flex flex-col gap-5 sm:flex-row sm:items-center">
          <CompanyLogo
            name={company.name}
            src={company.companyLogo}
            className="h-20 w-20 rounded-2xl text-2xl"
          />

          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-blue-600">
              {company.industry}
            </p>

            <h1 className="mt-1 break-words text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl [overflow-wrap:anywhere]">
              {company.name}
            </h1>

            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-500">
              <span className="inline-flex min-w-0 items-center gap-2 break-words [overflow-wrap:anywhere]">
                <MapPin size={16} className="shrink-0" />
                {company.location}
              </span>

              <span className="inline-flex items-center gap-2">
                <BriefcaseBusiness size={16} />
                {openJobs} open jobs
              </span>
            </div>
          </div>

          {company.website && (
            <a
              href={company.website}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 hover:border-blue-200 hover:text-blue-600"
            >
              Company website
              <ExternalLink size={15} />
            </a>
          )}
        </div>
      </div>
    </section>
  );
};

// Individual job listing
const JobCard = ({ job }) => {
  const jobRoute = `/jobs/${job.id}`;

  return (
    <article className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1">
        <Link
          to={jobRoute}
          className="break-words font-bold text-slate-900 hover:text-blue-600 [overflow-wrap:anywhere]"
        >
          {job.title}
        </Link>

        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-500">
          <span>{job.category}</span>
          <span>{job.location}</span>
          <span>{job.type}</span>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 sm:justify-end">
        <span className="min-w-0 break-words text-sm font-semibold text-slate-700 [overflow-wrap:anywhere]">
          {job.salary}
        </span>

        <Link
          to={jobRoute}
          className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
        >
          View job
        </Link>
      </div>
    </article>
  );
};

// Company job listings
const CompanyJobs = ({ jobs }) => {
  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">
            Open positions
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Current job openings at this company.
          </p>
        </div>

        <span className="text-sm font-semibold text-slate-500">
          Showing {jobs.length} listings
        </span>
      </div>

      {jobs.length > 0 ? (
        <div className="space-y-3">
          {jobs.map((job) => (
            <JobCard key={job.id} job={job} />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white px-5 py-12 text-center">
          <p className="font-semibold text-slate-700">
            No open positions available
          </p>

          <p className="mt-2 text-sm text-slate-500">
            This company currently has no listed job openings.
          </p>
        </div>
      )}
    </section>
  );
};

// Main company details page
const CompanyDetails = () => {
  const { id } = useParams();

  const [company, setCompany] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const loadCompany = async () => {
      setLoading(true);
      setError("");
      setCompany(null);

      try {
        const data = await getCompanyById(id);

        if (!active) return;

        if (!data) {
          setError(
            "This company doesn’t appear in the current job listings."
          );
          return;
        }

        setCompany(data);
      } catch (requestError) {
        if (active) {
          setError(
            requestError?.message || "Unable to load this company."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadCompany();

    // Prevent outdated requests from updating state after cleanup.
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return <CompanyLoading />;
  }

  if (error || !company) {
    return (
      <CompanyUnavailable
        message={error || "Unable to load this company."}
      />
    );
  }

  // Safely handle missing job listings.
  const jobs = Array.isArray(company.jobs) ? company.jobs : [];

  const openJobs = company.adzunaOpenJobs || company.openJobs;

  return (
    <main className="min-h-screen bg-slate-50">
      <CompanyHeader company={company} openJobs={openJobs} />

      <CompanyJobs jobs={jobs} />
    </main>
  );
};

export default CompanyDetails;
