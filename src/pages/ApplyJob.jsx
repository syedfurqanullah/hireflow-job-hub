
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import { getJobById } from "../services/jobService";
import { getCurrentUser } from "../services/auth";
import {
  hasApplied,
  saveApplication,
} from "../services/applications";

import CompanyLogo from "../components/common/CompanyLogo";
import useToast from "../context/toast/useToast";

// Keep application validation in one place.
const validateApplication = (form, resume) => {
  if (
    !form.fullName.trim() ||
    !form.email.trim() ||
    !form.phone.trim() ||
    !resume
  ) {
    return {
      error: "Please complete all required fields and upload your resume.",
      toast: "Please complete all required fields.",
    };
  }

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!emailPattern.test(form.email.trim())) {
    return {
      error: "Please enter a valid email address.",
      toast: "Please check the highlighted fields and try again.",
    };
  }

  const phonePattern = /^\+?[\d\s().-]{7,20}$/;

  if (!phonePattern.test(form.phone.trim())) {
    return {
      error: "Please enter a valid phone number.",
      toast: "Please check the highlighted fields and try again.",
    };
  }

  if (form.portfolio.trim()) {
    try {
      const portfolioUrl = new URL(form.portfolio.trim());

      if (!["http:", "https:"].includes(portfolioUrl.protocol)) {
        throw new Error("Invalid URL protocol");
      }
    } catch {
      return {
        error: "Please enter a valid portfolio or LinkedIn URL.",
        toast: "Please check the highlighted fields and try again.",
      };
    }
  }

  return null;
};

const ApplyJob = () => {
  const { id } = useParams();
  const { showToast } = useToast();

  // Job information
  const [job, setJob] = useState(null);
  const [jobLoading, setJobLoading] = useState(true);

  // Applicant information
  const [form, setForm] = useState(() => {
    const user = getCurrentUser();

    return {
      fullName: user?.name || "",
      email: user?.email || "",
      phone: "",
      portfolio: "",
      coverLetter: "",
    };
  });

  // Application state
  const [resume, setResume] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [existingApplication, setExistingApplication] = useState(false);

  // Load the selected job whenever its route ID changes.
  useEffect(() => {
    let cancelled = false;

    const loadJob = async () => {
      setJob(null);
      setJobLoading(true);
      setExistingApplication(false);
      setError("");
      setSuccess(false);

      try {
        const item = await getJobById(id);

        if (cancelled) return;

        setJob(item);

        const user = getCurrentUser();

        setExistingApplication(
          hasApplied(item?.id ?? id, user?.email),
        );
      } catch {
        if (!cancelled) {
          setJob(null);

          showToast({
            type: "error",
            message: "We couldn’t load this job. Please try again.",
          });
        }
      } finally {
        if (!cancelled) {
          setJobLoading(false);
        }
      }
    };

    loadJob();

    return () => {
      cancelled = true;
    };
  }, [id, showToast]);

  // Update a form field.
  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError("");
  };

  // Validate the selected resume file.
  const handleResumeChange = (event) => {
    const file = event.target.files?.[0];

    if (!file) {
      setResume(null);
      return;
    }

    const isAllowedType = /\.(pdf|doc|docx)$/i.test(file.name);
    const isAllowedSize = file.size <= 5 * 1024 * 1024;

    if (!isAllowedType) {
      setResume(null);
      setError("Upload your resume in PDF, DOC or DOCX format.");
      event.target.value = "";
      return;
    }

    if (!isAllowedSize) {
      setResume(null);
      setError("Resume size must be 5 MB or less.");
      event.target.value = "";
      return;
    }

    setResume(file);
    setError("");
  };

  // Validate and save the application.
  const handleSubmit = (event) => {
    event.preventDefault();

    // A valid job must be loaded before an application can be saved.
    if (jobLoading || !job) {
      setError("Job details are not available. Please try again.");
      return;
    }

    const validationError = validateApplication(form, resume);

    if (validationError) {
      setError(validationError.error);

      showToast({
        type: "warning",
        message: validationError.toast,
      });

      return;
    }

    setError("");

    // Check again before saving to avoid relying only on the initial load.
    const applicant = getCurrentUser();
    const jobId = job.id ?? id;

    if (hasApplied(jobId, applicant?.email)) {
      setExistingApplication(true);

      showToast({
        type: "info",
        message: "You have already applied for this job.",
      });

      return;
    }

    try {
      saveApplication({
        job,
        applicant,
        resumeName: resume.name,
        details: form,
      });
    } catch (applicationError) {
      const message =
        applicationError?.message || "Could not save your application.";

      setError(message);

      showToast({
        type: "error",
        message,
      });

      return;
    }

    setSuccess(true);
    setExistingApplication(true);

    showToast({
      type: "success",
      message: "Application saved to your dashboard.",
    });
  };

  const jobPath = id ? `/jobs/${id}` : "/jobs";

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10 sm:px-6 lg:py-14">
      <div className="mx-auto max-w-4xl">
        {/* Back navigation */}
        <Link
          to={jobPath}
          className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-blue-600 hover:text-blue-800"
        >
          <span aria-hidden="true">&larr;</span>
          Back to Jobs
        </Link>

        {/* Page heading */}
        <header className="mb-8">
          <p className="text-sm font-bold uppercase tracking-wider text-blue-600">
            HireFlow Job Hub
          </p>

          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            Job Application
          </h1>

          <p className="mt-3 text-sm leading-6 text-slate-500 sm:text-base">
            Share your details and upload your resume to prepare your
            application.
          </p>
        </header>

        {/* Selected job details */}
        <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">
            Selected Job
          </h2>

          {jobLoading ? (
            <p className="mt-2 text-sm text-slate-500" role="status">
              Loading job details…
            </p>
          ) : job ? (
            <div className="mt-4 flex items-center gap-3">
              <CompanyLogo
                name={job.company}
                src={job.companyLogo}
                className="h-12 w-12"
              />

              <div className="min-w-0">
                <p className="break-words font-semibold text-slate-900 [overflow-wrap:anywhere]">
                  {job.title}
                </p>

                <p className="mt-1 break-words text-sm text-slate-500 [overflow-wrap:anywhere]">
                  {job.company} · {job.location}
                </p>
              </div>
            </div>
          ) : (
            <p className="mt-2 text-sm text-slate-500">
              Job reference: {id || "Not specified"}. Listing details could
              not be loaded.
            </p>
          )}
        </section>

        {/* Application form or success message */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
          {success ? (
            <div className="py-8 text-center" role="status">
              <div className="text-4xl font-bold text-emerald-600">
                &#10003;
              </div>

              <h2 className="mt-4 text-2xl font-bold text-slate-900">
                Application saved successfully
              </h2>

              <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-slate-500">
                Your application is saved in this browser and now appears in
                your dashboard. The resume file is not uploaded, and the
                employer has not received this application. Submit it through
                the employer listing when you are ready.
              </p>

              <Link
                to="/jobs"
                className="mt-6 inline-flex rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700"
              >
                Explore More Jobs
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate>
              <h2 className="text-xl font-bold text-slate-900">
                Personal Information
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Fields marked with * are required.
              </p>

              {/* Personal details */}
              <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="fullName"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Full Name *
                  </label>

                  <input
                    id="fullName"
                    name="fullName"
                    type="text"
                    autoComplete="name"
                    required
                    value={form.fullName}
                    onChange={handleChange}
                    placeholder="Enter your full name"
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                </div>

                <div>
                  <label
                    htmlFor="email"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Email Address *
                  </label>

                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={form.email}
                    onChange={handleChange}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                </div>

                <div>
                  <label
                    htmlFor="phone"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Phone Number *
                  </label>

                  <input
                    id="phone"
                    name="phone"
                    type="tel"
                    autoComplete="tel"
                    required
                    value={form.phone}
                    onChange={handleChange}
                    placeholder="+92 300 1234567"
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                </div>

                <div>
                  <label
                    htmlFor="portfolio"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Portfolio / LinkedIn
                    <span className="ml-1 font-normal text-slate-400">
                      (Optional)
                    </span>
                  </label>

                  <input
                    id="portfolio"
                    name="portfolio"
                    type="url"
                    value={form.portfolio}
                    onChange={handleChange}
                    placeholder="https://..."
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                </div>
              </div>

              {/* Resume upload */}
              <div className="mt-8 border-t border-slate-100 pt-7">
                <label
                  htmlFor="resume"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Resume / CV *
                </label>

                <input
                  id="resume"
                  name="resume"
                  type="file"
                  accept=".pdf,.doc,.docx"
                  required
                  onChange={handleResumeChange}
                  className="block w-full rounded-xl border border-slate-300 p-3 text-sm file:mr-4 file:rounded-lg file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:font-semibold file:text-blue-700"
                />

                <p className="mt-2 text-xs text-slate-500">
                  Accepted formats: PDF, DOC, DOCX. Maximum size: 5 MB. The
                  file stays on this device; it is not uploaded.
                </p>

                {resume && (
                  <p className="mt-2 break-all text-sm text-emerald-700">
                    Selected file: {resume.name}
                  </p>
                )}
              </div>

              {/* Cover letter */}
              <div className="mt-7">
                <label
                  htmlFor="coverLetter"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Cover Letter (Optional)
                </label>

                <textarea
                  id="coverLetter"
                  name="coverLetter"
                  rows={5}
                  value={form.coverLetter}
                  onChange={handleChange}
                  placeholder="Explain why you are suitable for this role..."
                  className="w-full resize-y rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              {/* Validation and service errors */}
              {error && (
                <p
                  role="alert"
                  className="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-700"
                >
                  {error}
                </p>
              )}

              {/* Form actions */}
              <div className="mt-8 flex flex-col-reverse gap-3 border-t border-slate-100 pt-6 sm:flex-row sm:justify-between">
                <Link
                  to={jobPath}
                  className="rounded-xl border border-slate-300 px-6 py-3 text-center font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </Link>

                <button
                  type="submit"
                  disabled={jobLoading || !job || existingApplication}
                  className="rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white transition hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-100 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {existingApplication
                    ? "Already Applied"
                    : "Save Application"}
                </button>
              </div>
            </form>
          )}
        </section>
      </div>
    </main>
  );
};

export default ApplyJob;
