
// ============================================
// Application Storage Configuration
// ============================================

const APPLICATIONS_KEY = "hireflow_applications";

const MAX_APPLICATIONS = 100;


// ============================================
// Data Helpers
// ============================================

// Converts email addresses into a consistent format.
const normalizeEmail = (email) => {
  return String(email || "").trim().toLowerCase();
};


// Safely converts values into trimmed strings.
const normalizeString = (value) => {
  return String(value ?? "").trim();
};


// ============================================
// Storage Helpers
// ============================================

// Reads saved applications from local storage.
const readApplications = () => {
  try {
    const storedApplications = localStorage.getItem(APPLICATIONS_KEY);
    const applications = JSON.parse(storedApplications || "[]");

    return Array.isArray(applications) ? applications : [];
  } catch {
    // Return an empty list if storage data is unavailable or invalid.
    return [];
  }
};


// Saves applications to local storage.
const writeApplications = (applications) => {
  try {
    localStorage.setItem(
      APPLICATIONS_KEY,
      JSON.stringify(applications),
    );
  } catch {
    throw new Error(
      "We couldn’t save your application on this device. Check your browser’s privacy settings and try again.",
    );
  }
};


// ============================================
// Application Retrieval
// ============================================

// Returns all applications belonging to a specific email.
export const getApplications = (email) => {
  const normalizedEmail = normalizeEmail(email);

  if (!normalizedEmail) return [];

  return readApplications().filter(
    (application) =>
      normalizeEmail(application.email) === normalizedEmail,
  );
};


// Checks whether a user has already applied for a job.
export const hasApplied = (jobId, email) => {
  const normalizedJobId = normalizeString(jobId);

  if (!normalizedJobId) return false;

  return getApplications(email).some(
    (application) =>
      normalizeString(application.jobId) === normalizedJobId,
  );
};


// ============================================
// Application Creation
// ============================================

// Creates and saves a new job application.
export const saveApplication = ({
  job,
  applicant,
  resumeName,
  details = {},
}) => {
  const email = normalizeEmail(applicant?.email);
  const jobId = normalizeString(job?.id);

  // Validate required application information.
  if (!email || !jobId) {
    throw new Error("Application details are incomplete.");
  }

  const applications = readApplications();

  // Prevent duplicate applications for the same user and job.
  const alreadyApplied = applications.some(
    (application) =>
      normalizeEmail(application.email) === email &&
      normalizeString(application.jobId) === jobId,
  );

  if (alreadyApplied) {
    throw new Error("You have already applied for this job.");
  }

  // Prepare a consistent application record.
  const application = {
    id: `${email}:${jobId}:${Date.now()}`,

    email,

    applicantName: normalizeString(
      details.fullName || applicant?.name,
    ),

    contactEmail: normalizeEmail(details.email || email),

    phone: normalizeString(details.phone),
    portfolio: normalizeString(details.portfolio),
    coverLetter: normalizeString(details.coverLetter),

    jobId,

    jobTitle: normalizeString(job?.title) || "Untitled position",
    company: normalizeString(job?.company) || "Company not specified",
    location: normalizeString(job?.location) || "Location not specified",

    resumeName: normalizeString(resumeName) || "Resume uploaded",

    status: "Prepared",

    appliedAt: new Date().toISOString(),
  };

  // Keep the latest 100 applications.
  const updatedApplications = [
    application,
    ...applications,
  ].slice(0, MAX_APPLICATIONS);

  writeApplications(updatedApplications);

  return application;
};
