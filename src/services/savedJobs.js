
// ============================================================
// 1. Configuration
// ============================================================

const STORAGE_KEY = "hireflow:saved-jobs:v1";

// ============================================================
// 2. Storage helpers
// ============================================================

// Read saved jobs from localStorage.
// Return an empty array if storage is unavailable or invalid.
const readSavedJobs = () => {
  try {
    const savedJobs = JSON.parse(
      localStorage.getItem(STORAGE_KEY) || "[]",
    );

    return Array.isArray(savedJobs) ? savedJobs : [];
  } catch {
    return [];
  }
};

// Write saved jobs to localStorage.
const writeSavedJobs = (jobs) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(jobs));
  } catch {
    throw new Error(
      "This browser couldn’t save the job. Check your privacy settings and try again.",
    );
  }
};

// Check whether a job already exists in the saved list.
const hasSavedJob = (jobs, jobId) =>
  jobs.some((item) => item?.id === jobId);

// ============================================================
// 3. Public saved jobs functions
// ============================================================

// Get all saved jobs.
export const getSavedJobs = () => readSavedJobs();

// Check whether a specific job is saved.
export const isJobSaved = (jobId) =>
  hasSavedJob(getSavedJobs(), jobId);

// Save or remove a job from the saved list.
export const toggleSavedJob = (job) => {
  if (!job || job.id === undefined || job.id === null) {
    throw new Error("A valid job is required to save or remove a job.");
  }

  const currentJobs = getSavedJobs();
  const alreadySaved = hasSavedJob(currentJobs, job.id);

  const updatedJobs = alreadySaved
    ? currentJobs.filter((item) => item?.id !== job.id)
    : [{ ...job, raw: undefined }, ...currentJobs];

  writeSavedJobs(updatedJobs);

  return updatedJobs;
};
