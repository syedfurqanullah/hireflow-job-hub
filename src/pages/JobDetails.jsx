
import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  Bookmark,
  BriefcaseBusiness,
  CalendarDays,
  Clock3,
  DollarSign,
  ExternalLink,
  MapPin,
  RefreshCw,
} from "lucide-react";
import { Link, useParams } from "react-router-dom";

import { getJobById, getJobs } from "../services/jobService";
import { isJobSaved, toggleSavedJob } from "../services/savedJobs";

import CompanyLogo from "../components/common/CompanyLogo";
import useToast from "../context/toast/useToast";

// Route constants
const JOBS_ROUTE = "/jobs";
const getJobRoute = (id) => `${JOBS_ROUTE}/${id}`;
const getApplyRoute = (id) => `${getJobRoute(id)}/apply`;

// Reusable content styles
const CARD_CLASS = "rounded-3xl bg-white p-4 shadow-sm sm:p-8";
const SECTION_TITLE_CLASS = "text-lg font-bold text-slate-900";

// Job loading skeleton
const JobDetailsSkeleton = () => {
  return (
    <main className="min-h-screen bg-slate-50 p-8">
      <div className="mx-auto max-w-7xl animate-pulse">
        <div className="h-6 w-32 rounded bg-slate-200" />

        <div className="mt-10 h-12 w-2/3 rounded bg-slate-200" />

        <div className="mt-4 h-5 w-1/3 rounded bg-slate-200" />

        <div className="mt-10 h-72 rounded-3xl bg-white" />
      </div>
    </main>
  );
};

// Error state with retry and navigation options
const JobUnavailable = ({ message, onRetry }) => {
  return (
    <main className="min-h-screen bg-slate-50 px-4 py-20">
      <div className="mx-auto max-w-xl rounded-3xl bg-white p-10 text-center shadow-sm">
        <AlertCircle size={38} className="mx-auto text-red-500" />

        <h1 className="mt-5 text-2xl font-bold text-slate-900">
          Job unavailable
        </h1>

        <p className="mt-3 text-sm text-slate-500">{message}</p>

        <div className="mt-6 flex justify-center gap-3">
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white"
          >
            <RefreshCw size={16} />
            Retry
          </button>

          <Link
            to={JOBS_ROUTE}
            className="inline-flex items-center gap-2 rounded-xl border px-5 py-3 text-sm font-semibold"
          >
            <ArrowLeft size={17} />
            Jobs
          </Link>
        </div>
      </div>
    </main>
  );
};

// Job header with company and primary actions
const JobHeader = ({ job, saved, onToggleSaved }) => {
  return (
    <section className="border-b bg-white">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <Link
          to={JOBS_ROUTE}
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-blue-600"
        >
          <ArrowLeft size={17} />
          Back to Jobs
        </Link>

        <div className="mt-8 flex flex-col gap-7 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <CompanyLogo
              name={job.company}
              src={job.companyLogo}
              className="h-16 w-16 rounded-2xl text-xl"
            />

            <p className="mt-5 font-semibold text-blue-600">
              {job.company}
            </p>

            <h1 className="mt-2 max-w-4xl break-words text-3xl font-bold text-slate-900 sm:text-4xl">
              {job.title}
            </h1>

            <div className="mt-5 flex flex-wrap gap-4 text-sm text-slate-600">
              <span className="flex items-center gap-2">
                <MapPin size={17} />
                {job.location}
              </span>

              <span className="flex items-center gap-2">
                <BriefcaseBusiness size={17} />
                {job.type}
              </span>

              <span className="flex items-center gap-2">
                <DollarSign size={17} />
                {job.salary}
              </span>

              <span className="flex items-center gap-2">
                <Clock3 size={17} />
                {job.experience}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={onToggleSaved}
              aria-pressed={saved}
              className={`inline-flex items-center justify-center gap-2 rounded-xl border px-5 py-3.5 font-semibold ${
                saved
                  ? "border-blue-200 bg-blue-50 text-blue-700"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              <Bookmark
                size={17}
                className={saved ? "fill-current" : ""}
              />
              {saved ? "Saved" : "Save Job"}
            </button>

            <Link
              to={getApplyRoute(job.id)}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-7 py-3.5 font-semibold text-white shadow-lg hover:bg-blue-700"
            >
              Apply Now
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};

// Navigation links for job detail sections
const JobSectionNavigation = () => {
  const sections = [{ id: "overview", label: "Description" }];

  return (
    <nav
      aria-label="Job details sections"
      className="sticky top-16 z-30 border-b border-slate-200 bg-white/95 backdrop-blur"
    >
      <div className="mx-auto flex max-w-7xl gap-6 overflow-x-auto px-4 sm:px-6 lg:px-8">
        {sections.map((section) => (
          <a
            key={section.id}
            href={`#${section.id}`}
            className="whitespace-nowrap border-b-2 border-transparent py-4 text-sm font-semibold text-slate-500 hover:border-blue-600 hover:text-blue-600"
          >
            {section.label}
          </a>
        ))}
      </div>
    </nav>
  );
};

// Reusable bullet list for job details
const DetailList = ({ items }) => {
  return (
    <ul className="mt-4 space-y-3 text-sm leading-6 text-slate-600">
      {items.map((item, index) => (
        <li
          key={`${item}-${index}`}
          className="flex min-w-0 gap-2 break-words [overflow-wrap:anywhere]"
        >
          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-600" />
          {item}
        </li>
      ))}
    </ul>
  );
};

// Job responsibilities and requirements
const JobResponsibilities = ({ responsibilities, requirements }) => {
  return (
    <div className="mt-8 grid gap-8 border-t border-slate-100 pt-7 sm:grid-cols-2">
      <div>
        <h3 className="text-lg font-bold text-slate-900">
          Responsibilities
        </h3>

        {responsibilities.length > 0 && (
          <DetailList items={responsibilities} />
        )}
      </div>

      <div>
        <h3 className="text-lg font-bold text-slate-900">
          Requirements
        </h3>

        {requirements.length > 0 ? (
          <DetailList items={requirements} />
        ) : (
          <p className="mt-4 text-sm text-slate-500">
            Requirements were not separately listed by the job source.
          </p>
        )}
      </div>
    </div>
  );
};

// External job source link
const JobSourceLink = ({ url }) => {
  if (!url) return null;

  return (
    <>
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-blue-600 hover:text-blue-700"
      >
        View the complete job listing at its source
        <ExternalLink size={15} />
      </a>

      <p className="mt-3 text-xs text-slate-500">
        The job source provides a short description here. Use the source
        link for the employer’s complete listing.
      </p>
    </>
  );
};

// Company information inside job description
const JobCompanyDetails = ({ job }) => {
  return (
    <div className="mt-7 grid gap-6 border-t border-slate-100 pt-6 sm:grid-cols-2">
      <div>
        <h3 className="font-bold text-slate-900">Company</h3>

        <div className="mt-3 flex items-center gap-3">
          <CompanyLogo
            name={job.company}
            src={job.companyLogo}
            className="h-11 w-11 text-sm"
          />

          <div>
            <p className="font-semibold text-slate-800">
              {job.company}
            </p>

            <p className="text-sm text-slate-500">
              {job.location}
            </p>
          </div>
        </div>

        {job.companyWebsite && (
          <a
            href={job.companyWebsite}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-blue-600"
          >
            Company website
            <ExternalLink size={14} />
          </a>
        )}
      </div>

      <div>
        <h3 className="font-bold text-slate-900">
          Company details
        </h3>

        <p className="mt-3 text-sm leading-6 text-slate-600">
          {job.companyDetails?.industry || job.category} ·{" "}
          {job.companyDetails?.location || job.location}
        </p>
      </div>
    </div>
  );
};

// Skills and certifications
const JobSkills = ({ skills, certifications }) => {
  return (
    <div className="mt-6 border-t border-slate-100 pt-6 sm:col-span-2">
      <h3 className="font-bold text-slate-900">
        Skills mentioned in listing
      </h3>

      {skills.length > 0 ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {skills.map((skill, index) => (
            <span
              key={`${skill}-${index}`}
              className="rounded-full bg-blue-50 px-3 py-1.5 text-sm font-medium text-blue-700"
            >
              {skill}
            </span>
          ))}
        </div>
      ) : (
        <p className="mt-3 text-sm text-slate-500">
          Not separately listed by the job source.
        </p>
      )}

      {certifications.length > 0 && (
        <>
          <h3 className="mt-5 font-bold text-slate-900">
            Certifications
          </h3>

          <div className="mt-2 flex flex-wrap gap-2">
            {certifications.map((item, index) => (
              <span
                key={`${item}-${index}`}
                className="rounded-full bg-slate-100 px-3 py-1.5 text-sm text-slate-700"
              >
                {item}
              </span>
            ))}
          </div>
        </>
      )}
    </div>
  );
};

// Main job description section
const JobDescription = ({ job }) => {
  const skills = job.skills || [];
  const requirements = job.requirements || [];
  const responsibilities = job.responsibilities || [];
  const certifications = job.certifications || [];

  const applyUrl = job.applyUrl || job.url;

  return (
    <section
      id="overview"
      className={`scroll-mt-36 min-w-0 ${CARD_CLASS}`}
    >
      <h2 className="text-2xl font-bold text-slate-900">
        Description
      </h2>

      <p className="mt-5 whitespace-pre-line break-words leading-8 text-slate-600 [overflow-wrap:anywhere]">
        {job.description}
      </p>

      <JobResponsibilities
        responsibilities={responsibilities}
        requirements={requirements}
      />

      <JobSourceLink url={applyUrl} />

      <JobCompanyDetails job={job} />

      <JobSkills
        skills={skills}
        certifications={certifications}
      />
    </section>
  );
};

// Individual job overview information
const JobOverviewItem = ({ icon: Icon, label, value }) => {
  return (
    <div className="flex gap-4">
      <Icon className="shrink-0 text-blue-600" />

      <div className="min-w-0">
        <p className="text-sm text-slate-500">{label}</p>

        <p className="break-words font-semibold text-slate-900">
          {value}
        </p>
      </div>
    </div>
  );
};

// Job overview sidebar
const JobOverview = ({ job }) => {
  const overviewItems = [
    { icon: BriefcaseBusiness, label: "Job Type", value: job.type },
    { icon: MapPin, label: "Location", value: job.location },
    { icon: DollarSign, label: "Salary", value: job.salary },
    { icon: Clock3, label: "Experience", value: job.experience },
    { icon: CalendarDays, label: "Posted", value: job.posted },
  ];

  return (
    <div className="rounded-3xl bg-white p-6 shadow-sm">
      <h2 className="text-xl font-bold text-slate-900">
        Job Overview
      </h2>

      <div className="mt-6 space-y-6">
        {overviewItems.map((item) => (
          <JobOverviewItem
            key={item.label}
            icon={item.icon}
            label={item.label}
            value={item.value}
          />
        ))}
      </div>

      <Link
        to={getApplyRoute(job.id)}
        className="mt-8 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-3.5 font-semibold text-white hover:bg-blue-700"
      >
        Apply for this Job
      </Link>
    </div>
  );
};

// Similar jobs sidebar section
const SimilarJobs = ({ jobs }) => {
  if (jobs.length === 0) return null;

  return (
    <section className="rounded-3xl bg-white p-6 shadow-sm">
      <h2 className="text-lg font-bold text-slate-900">
        Similar jobs
      </h2>

      <div className="mt-4 space-y-4">
        {jobs.map((job) => (
          <Link
            key={job.id}
            to={getJobRoute(job.id)}
            className="flex items-center gap-3 rounded-xl p-2 hover:bg-slate-50"
          >
            <CompanyLogo
              name={job.company}
              src={job.companyLogo}
              className="h-10 w-10 text-sm"
            />

            <span className="min-w-0">
              <span className="block break-words text-sm font-semibold text-slate-800 [overflow-wrap:anywhere]">
                {job.title}
              </span>

              <span className="block break-words text-xs text-slate-500 [overflow-wrap:anywhere]">
                {job.company} · {job.location}
              </span>
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
};

// Job content and sidebar layout
const JobContent = ({ job, similarJobs }) => {
  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="grid min-w-0 gap-8 lg:grid-cols-[minmax(0,1fr)_350px]">
        <div className="min-w-0">
          <JobDescription job={job} />
        </div>

        <aside className="h-fit space-y-5 lg:sticky lg:top-36">
          <JobOverview job={job} />
          <SimilarJobs jobs={similarJobs} />
        </aside>
      </div>
    </section>
  );
};

// Main job details page
const JobDetails = () => {
  const { id } = useParams();
  const { showToast } = useToast();

  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [similarJobs, setSimilarJobs] = useState([]);
  const [saved, setSaved] = useState(() => isJobSaved(id));

  // Prevent older requests from overwriting newer job data.
  const requestVersion = useRef(0);

  // Load job details and similar jobs whenever the job ID changes.
  useEffect(() => {
    let active = true;

    const currentRequest = ++requestVersion.current;

    setLoading(true);
    setError("");
    setJob(null);
    setSaved(isJobSaved(id));

    const loadJobDetails = async () => {
      try {
        const data = await getJobById(id);

        if (!active || requestVersion.current !== currentRequest) {
          return;
        }

        if (!data) {
          setError("This job could not be found.");
          return;
        }

        setJob(data);
        setSaved(isJobSaved(data.id));
      } catch {
        if (!active || requestVersion.current !== currentRequest) {
          return;
        }

        const message = "We couldn’t load this job. Please try again.";

        setError(message);

        showToast({
          type: "error",
          message,
        });
      } finally {
        if (active && requestVersion.current === currentRequest) {
          setLoading(false);
        }
      }
    };

    const loadSimilarJobs = async () => {
      try {
        const items = await getJobs();

        if (active) {
          setSimilarJobs(
            items.filter((item) => item.id !== id).slice(0, 3)
          );
        }
      } catch {
        // Similar jobs are optional; their failure should not block the page.
      }
    };

    loadJobDetails();
    loadSimilarJobs();

    return () => {
      active = false;
      requestVersion.current += 1;
    };
  }, [id, showToast]);

  // Retry loading the current job without restarting the entire page.
  const loadJob = async () => {
    const currentRequest = ++requestVersion.current;

    setLoading(true);
    setError("");

    try {
      const data = await getJobById(id);

      if (requestVersion.current !== currentRequest) return;

      if (!data) {
        setError("This job could not be found.");
        setJob(null);
        return;
      }

      setJob(data);
      setSaved(isJobSaved(data.id));
    } catch {
      if (requestVersion.current !== currentRequest) return;

      const message = "We couldn’t load this job. Please try again.";

      setError(message);

      showToast({
        type: "error",
        message,
      });
    } finally {
      if (requestVersion.current === currentRequest) {
        setLoading(false);
      }
    }
  };

  // Save or remove the current job.
  const handleToggleSaved = () => {
    try {
      const updatedJobs = toggleSavedJob(job);

      const isSaved = updatedJobs.some(
        (item) => item.id === job.id
      );

      setSaved(isSaved);

      showToast({
        type: "success",
        message: isSaved
          ? "Job saved successfully."
          : "Job removed from your saved jobs.",
      });
    } catch (storageError) {
      showToast({
        type: "error",
        message:
          storageError?.message ||
          "Something went wrong on our end. Please try again.",
      });
    }
  };

  if (loading) {
    return <JobDetailsSkeleton />;
  }

  if (error || !job) {
    return (
      <JobUnavailable
        message={error || "This job could not be found."}
        onRetry={loadJob}
      />
    );
  }

  return (
    <main className="min-h-screen bg-slate-50">
      <JobHeader
        job={job}
        saved={saved}
        onToggleSaved={handleToggleSaved}
      />

      <JobSectionNavigation />

      <JobContent job={job} similarJobs={similarJobs} />
    </main>
  );
};

export default JobDetails;
