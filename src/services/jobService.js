
import { apiGet } from "./api";

// ============================================================
// 1. Configuration
// ============================================================

const DEFAULT_COUNTRY = (
  import.meta.env.VITE_ADZUNA_COUNTRY || "us"
).toLowerCase();

const DEFAULT_LIMIT = 50;
const CACHE_DURATION = 5 * 60 * 1000;
const CATEGORY_CACHE_DURATION = 10 * 60 * 1000;
const DETAIL_CACHE_KEY = "hireflow:job-details:v2";
const MAX_PERSISTED_JOBS = 250;

// ============================================================
// 2. Job categories
// ============================================================

const CATEGORY_SPECS = [
  {
    name: "IT Technology",
    apiLabel: "IT Jobs",
    fallbackTag: "it-jobs",
    aliases: ["IT", "Technology"],
  },
  {
    name: "Designing",
    apiLabel: "Creative & Design Jobs",
    fallbackTag: "creative-design-jobs",
  },
  {
    name: "Marketing",
    apiLabel: "PR, Advertising & Marketing Jobs",
    fallbackTag: "pr-advertising-marketing-jobs",
  },
  {
    name: "Sales",
    apiLabel: "Sales Jobs",
    fallbackTag: "sales-jobs",
  },
  {
    name: "Finance",
    apiLabel: "Accounting & Finance Jobs",
    fallbackTag: "accounting-finance-jobs",
  },
  {
    name: "Cyber Security",
    apiLabel: "IT Jobs",
    fallbackTag: "it-jobs",
    what: "cyber security",
    titleTerms: [
      "cyber",
      "information security",
      "infosec",
      "security engineer",
      "security analyst",
      "security architect",
    ],
  },
  {
    name: "Software Engineer",
    apiLabel: "IT Jobs",
    fallbackTag: "it-jobs",
    what: "software engineer",
    titleTerms: [
      "software engineer",
      "software developer",
      "programmer",
      "application engineer",
      "backend engineer",
      "back-end engineer",
      "backend developer",
      "back-end developer",
      "devops",
    ],
  },
  {
    name: "Web Development",
    apiLabel: "IT Jobs",
    fallbackTag: "it-jobs",
    what: "web developer",
    titleTerms: [
      "web developer",
      "web engineer",
      "web application",
      "website developer",
      "front end",
      "front-end",
      "frontend",
      "full stack",
      "full-stack",
      "react developer",
      "javascript developer",
    ],
  },
  {
    name: "Mobile Development",
    apiLabel: "IT Jobs",
    fallbackTag: "it-jobs",
    what: "mobile developer",
    titleTerms: [
      "mobile developer",
      "mobile engineer",
      "android",
      "ios",
      "app developer",
      "application developer",
    ],
  },
];

export const JOB_CATEGORIES = CATEGORY_SPECS.map(({ name }) => name);

const IT_JOB_CATEGORY_NAMES = new Set(
  [CATEGORY_SPECS[0], ...CATEGORY_SPECS.slice(5)].map(({ name }) =>
    name.toLowerCase(),
  ),
);

const PRIMARY_FEED_CATEGORIES = CATEGORY_SPECS.slice(0, 5);
const POPULAR_CATEGORY_SPECS = CATEGORY_SPECS.slice(0, 5);

// ============================================================
// 3. In-memory caches and request tracking
// ============================================================

const jobsCache = new Map();
const jobsRequests = new Map();
const categoryTotalCounts = new Map();

let categoryCountsCache = null;
let categoryCountsCacheTimestamp = 0;
let categoryCountsRequest = null;

let categoryCache = null;
let categoryCacheTimestamp = 0;
let categoriesRequest = null;

// ============================================================
// 4. General helper functions
// ============================================================

const safeString = (value) => {
  if (value === undefined || value === null) {
    return "";
  }

  return String(value).trim();
};

const getSalaryValue = (value) => {
  if (value === undefined || value === null || value === "") {
    return null;
  }

  const number = Number(value);

  return Number.isFinite(number) ? number : null;
};

const normalizeList = (value) => {
  if (Array.isArray(value)) {
    return value
      .map((item) =>
        typeof item === "object" && item !== null
          ? safeString(
              item.name || item.label || item.value || item.text || item.skill,
            )
          : safeString(item),
      )
      .filter(Boolean);
  }

  if (!value) {
    return [];
  }

  return String(value)
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
};

// ============================================================
// 5. Job detail session storage
// ============================================================

// Keep previously loaded jobs available when the user opens
// a detail page directly or navigates between routes.

const getPersistedJobs = () => {
  try {
    const storedJobs = JSON.parse(
      sessionStorage.getItem(DETAIL_CACHE_KEY) || "[]",
    );

    return Array.isArray(storedJobs) ? storedJobs : [];
  } catch {
    return [];
  }
};

const getPersistedJob = (id) => {
  return getPersistedJobs().find((job) => job?.id === id) || null;
};

const cacheJobsForDetails = (jobs) => {
  try {
    const existingJobs = getPersistedJobs();
    const jobsById = new Map(
      existingJobs
        .filter((job) => job?.id)
        .map((job) => [job.id, job]),
    );

    jobs.forEach((job) => {
      if (job?.id) {
        // Raw API data is not needed on the detail page.
        jobsById.set(job.id, { ...job, raw: undefined });
      }
    });

    const updatedJobs = Array.from(jobsById.values()).slice(
      -MAX_PERSISTED_JOBS,
    );

    sessionStorage.setItem(
      DETAIL_CACHE_KEY,
      JSON.stringify(updatedJobs),
    );
  } catch {
    // Storage may be disabled or full. In-memory data still works.
  }
};

// ============================================================
// 6. Description, skills and requirements
// ============================================================

const cleanDescription = (value) =>
  safeString(value)
    .replace(/<br\s*\/?\s*>/gi, "\n")
    .replace(/<\/(?:p|div|li|h[1-6])\s*>/gi, "\n")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/[ \t]+/g, " ")
    .replace(/ *\n */g, "\n")
    .trim();

const COMMON_SKILLS = [
  "JavaScript",
  "TypeScript",
  "React",
  "Angular",
  "Vue",
  "Node.js",
  "Python",
  "Java",
  "C#",
  "C++",
  ".NET",
  "PHP",
  "Ruby",
  "Go",
  "SQL",
  "PostgreSQL",
  "MySQL",
  "MongoDB",
  "AWS",
  "Azure",
  "Google Cloud",
  "Docker",
  "Kubernetes",
  "Git",
  "HTML",
  "CSS",
  "Figma",
  "Adobe Photoshop",
  "Adobe Illustrator",
  "Excel",
  "Power BI",
  "Tableau",
  "Salesforce",
  "SEO",
  "Google Analytics",
  "Linux",
  "REST API",
  "GraphQL",
  "Machine Learning",
  "Artificial Intelligence",
  "Data Analysis",
  "Data Visualization",
  "Cybersecurity",
  "Information Security",
  "Project Management",
  "Agile",
  "Scrum",
  "UI/UX",
  "Copywriting",
  "Financial Analysis",
  "Bookkeeping",
  "QuickBooks",
  "Customer Service",
  "Lead Generation",
  "Negotiation",
  "Public Relations",
  "Content Marketing",
  "Social Media Marketing",
  "Market Research",
  "Business Development",
];

const extractSkills = (description, apiSkills = []) => {
  const suppliedSkills = normalizeList(apiSkills);
  const text = safeString(description).toLowerCase();

  const mentionedSkills = COMMON_SKILLS.filter((skill) => {
    const escapedSkill = skill.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    const pattern = new RegExp(
      `(^|[^a-z0-9+#])${escapedSkill.toLowerCase()}([^a-z0-9+#]|$)`,
      "i",
    );

    return pattern.test(text);
  });

  return [...new Set([...suppliedSkills, ...mentionedSkills])].slice(0, 12);
};

const extractRequirements = (description, suppliedRequirements = []) => {
  const supplied = normalizeList(suppliedRequirements);

  const fragments = safeString(description)
    .split(/\n+|(?<=[.!?])\s+/)
    .map((fragment) =>
      fragment.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, "").trim(),
    )
    .filter(Boolean);

  const requirementPhrases = fragments
    .map((fragment) => {
      const match = fragment.match(
        /\b(?:requirements?|qualifications?|what you(?:'ll| will) need|must have|must be|you (?:will )?need|experience (?:with|in|of|as)|knowledge of|proficient in|proficiency in|ability to|skilled in|minimum of|at least|bachelor(?:'s)?|master(?:'s)?|degree in|certification in|preferred qualification)[^.!?;]*/i,
      );

      return match?.[0]?.trim();
    })
    .filter(Boolean);

  return [...new Set([...supplied, ...requirementPhrases])].slice(0, 8);
};

const extractResponsibilities = (
  description,
  suppliedResponsibilities = [],
  title = "this role",
) => {
  const supplied = normalizeList(suppliedResponsibilities);

  const fragments = safeString(description)
    .split(/\n+|(?<=[.!?])\s+/)
    .map((fragment) =>
      fragment.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, "").trim(),
    )
    .filter(Boolean);

  const actionFragments = fragments.filter((fragment) =>
    /^(?:you will|you'll|responsibilit|duties|manage|lead|build|develop|design|create|deliver|support|collaborate|work|analy[sz]|maintain|implement|coordinate|drive|own|review|monitor|assist|help|perform|provide|identify|ensure|communicate)/i.test(
      fragment,
    ),
  );

  const responsibilities = [
    ...new Set([...supplied, ...actionFragments]),
  ].slice(0, 8);

  if (responsibilities.length > 0) {
    return responsibilities;
  }

  return [
    `Deliver high-quality work as a ${title}.`,
    "Collaborate with cross-functional teams to achieve business goals.",
    "Communicate progress, priorities, and outcomes with stakeholders.",
  ];
};

// ============================================================
// 7. Salary formatting
// ============================================================

const formatUsd = (value) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);

const normalizeSalary = (job) => {
  const minimum = getSalaryValue(job?.salary_min);
  const maximum = getSalaryValue(job?.salary_max);

  const raw = safeString(job?.job_base_pay_range || job?.salary);

  const rawNumbers =
    raw
      .match(/[0-9]+(?:,[0-9]{3})*(?:\.\d+)?/g)
      ?.map((value) => Number(value.replace(/,/g, ""))) || [];

  const min = minimum ?? rawNumbers[0];
  const max = maximum ?? rawNumbers[1];

  if (min !== undefined || max !== undefined) {
    const range =
      min !== undefined && max !== undefined && min !== max
        ? `${formatUsd(min)} - ${formatUsd(max)}`
        : formatUsd(min ?? max);

    return `${range} USD`;
  }

  return raw
    ? `${raw.replace(/\b(USD|US dollars?|dollars?)\b/gi, "").trim()} USD`
    : "Salary not specified (USD)";
};

// ============================================================
// 8. API response and category helpers
// ============================================================

const extractJobs = (response) => {
  if (Array.isArray(response)) {
    return response;
  }

  if (Array.isArray(response?.data)) {
    return response.data;
  }

  if (Array.isArray(response?.jobs)) {
    return response.jobs;
  }

  if (Array.isArray(response?.results)) {
    return response.results;
  }

  return [];
};

const getAdzunaCategories = async (country) => {
  const cacheIsValid =
    categoryCache?.country === country &&
    Date.now() - categoryCacheTimestamp < CATEGORY_CACHE_DURATION;

  if (cacheIsValid) {
    return categoryCache.items;
  }

  if (categoriesRequest?.country === country) {
    return categoriesRequest.promise;
  }

  const promise = apiGet(`/jobs/${country}/categories`).then((response) => {
    const items = Array.isArray(response?.results) ? response.results : [];

    categoryCache = { country, items };
    categoryCacheTimestamp = Date.now();

    return items;
  });

  categoriesRequest = { country, promise };

  try {
    return await promise;
  } finally {
    if (categoriesRequest?.promise === promise) {
      categoriesRequest = null;
    }
  }
};

const resolveCategory = (requestedCategory, apiCategories) => {
  const normalized = safeString(requestedCategory).toLowerCase();

  if (!normalized || normalized === "all") {
    return null;
  }

  const spec = CATEGORY_SPECS.find(
    ({ name, apiLabel, aliases = [] }) =>
      name.toLowerCase() === normalized ||
      apiLabel.toLowerCase() === normalized ||
      aliases.some((alias) => alias.toLowerCase() === normalized),
  );

  if (spec) {
    const match = apiCategories.find(
      (item) =>
        safeString(item?.label).toLowerCase() === spec.apiLabel.toLowerCase(),
    );

    return {
      name: spec.name,
      apiLabel: spec.apiLabel,
      tag: safeString(match?.tag) || spec.fallbackTag,
      what: spec.what || "",
      titleTerms: spec.titleTerms || [],
    };
  }

  const match = apiCategories.find(
    (item) => safeString(item?.label).toLowerCase() === normalized,
  );

  if (!match) {
    return null;
  }

  return {
    name: match.label,
    apiLabel: match.label,
    tag: match.tag,
    what: "",
    titleTerms: [],
  };
};

const matchesApiCategory = (job, category) => {
  const actualLabel = safeString(job?.category?.label).toLowerCase();

  if (actualLabel && actualLabel !== category.apiLabel.toLowerCase()) {
    return false;
  }

  if (!category.titleTerms?.length) {
    return true;
  }

  const title = safeString(job?.job_title || job?.title).toLowerCase();

  return category.titleTerms.some((term) => title.includes(term));
};

const inferITCategory = (title) => {
  const normalizedTitle = safeString(title).toLowerCase();
  const specializedCategories = CATEGORY_SPECS.slice(5).reverse();

  return (
    specializedCategories.find(({ titleTerms = [] }) =>
      titleTerms.some((term) => normalizedTitle.includes(term)),
    )?.name || "IT Technology"
  );
};

// ============================================================
// 9. Category counts
// ============================================================

export const getCategoryCounts = async ({ countryCode = "" } = {}) => {
  const country = (countryCode || DEFAULT_COUNTRY).toLowerCase();

  const cacheIsValid =
    categoryCountsCache?.country === country &&
    Date.now() - categoryCountsCacheTimestamp < CATEGORY_CACHE_DURATION;

  if (cacheIsValid) {
    return categoryCountsCache.items;
  }

  if (categoryCountsRequest?.country === country) {
    return categoryCountsRequest.promise;
  }

  const promise = (async () => {
    await getJobs({ countryCode: country, limit: 50 });

    const counts = POPULAR_CATEGORY_SPECS.map((spec) => ({
      ...spec,
      count: categoryTotalCounts.get(`${country}:${spec.name}`),
    }));

    categoryCountsCache = { country, items: counts };
    categoryCountsCacheTimestamp = Date.now();

    return counts;
  })();

  categoryCountsRequest = { country, promise };

  try {
    return await promise;
  } finally {
    if (categoryCountsRequest?.promise === promise) {
      categoryCountsRequest = null;
    }
  }
};

// ============================================================
// 10. Company URL helpers
// ============================================================

const getSafeExternalUrl = (...candidates) => {
  for (const candidate of candidates) {
    const value = safeString(candidate);

    if (!value) {
      continue;
    }

    try {
      const url = new URL(value);

      if (url.protocol === "http:" || url.protocol === "https:") {
        return url.href;
      }
    } catch {
      // Ignore malformed or unsupported URLs.
    }
  }

  return "";
};

const getCompanyWebsite = (job) =>
  getSafeExternalUrl(
    job?.company_website,
    job?.company?.website,
    job?.company?.url,
  );

const getCompanyLogo = (job) =>
  safeString(job?.company_logo) ||
  safeString(job?.logo_url) ||
  safeString(job?.company?.logo);

// ============================================================
// 11. Job date and detail normalization
// ============================================================

const formatPostedDate = (value) => {
  const rawDate = safeString(value);

  if (!rawDate) {
    return "Recently posted";
  }

  const date = new Date(rawDate);

  if (Number.isNaN(date.getTime())) {
    return rawDate;
  }

  const difference = Date.now() - date.getTime();
  const days = Math.floor(difference / (1000 * 60 * 60 * 24));

  if (days <= 0) {
    return "Today";
  }

  if (days === 1) {
    return "1 day ago";
  }

  if (days < 7) {
    return `${days} days ago`;
  }

  const weeks = Math.floor(days / 7);

  if (days < 30) {
    return weeks === 1 ? "1 week ago" : `${weeks} weeks ago`;
  }

  const months = Math.floor(days / 30);

  return months === 1 ? "1 month ago" : `${months} months ago`;
};

const normalizeJobType = (value) => {
  const type = safeString(value);

  if (!type) {
    return "Not specified";
  }

  return type
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
};

const getExperienceLevel = (job) => {
  const seniority = safeString(job?.job_seniority_level).toLowerCase();
  const title = safeString(job?.job_title || job?.title).toLowerCase();
  const titleText = `${seniority} ${title}`;

  if (/\b(senior|sr\.?|lead|principal|director|vp|head of)\b/.test(titleText)) {
    return "Senior Level";
  }

  if (
    /\b(entry[- ]level|junior|jr\.?|intern(ship)?|trainee|graduate|new grad|early career)\b/.test(
      titleText,
    )
  ) {
    return "Entry Level";
  }

  if (/\b(mid[- ]level|intermediate)\b/.test(titleText)) {
    return "Mid Level";
  }

  const description = safeString(
    job?.job_summary || job?.description,
  ).toLowerCase();

  const years = [
    ...description.matchAll(/(\d+)\s*\+?\s*(?:years|yrs)/g),
  ].map((match) => Number(match[1]));

  if (years.some((year) => year >= 7)) {
    return "Senior Level";
  }

  if (years.some((year) => year <= 2)) {
    return "Entry Level";
  }

  return "Not specified";
};

const getRemoteStatus = (job) => {
  const workplace = safeString(
    job?.workplace_type || job?.remote_type,
  ).toLowerCase();

  const details = [
    safeString(job?.job_title || job?.title),
    safeString(job?.job_summary || job?.description),
    safeString(job?.job_location || job?.location?.display_name),
  ]
    .join(" ")
    .toLowerCase();

  return /\b(remote|remotely|work\s*[- ]?from\s*[- ]?home|fully distributed|telecommut(?:e|ing)|home[- ]based|work from anywhere)\b/.test(
    `${workplace} ${details}`,
  );
};

// ============================================================
// 12. Job filters
// ============================================================

const matchesJobFilters = (
  job,
  { jobType, experienceLevel, salaryMin, salaryMax },
) => {
  const type = safeString(job?.type).toLowerCase();

  const titleAndDescription = [
    safeString(job?.title),
    safeString(job?.description),
  ]
    .join(" ")
    .toLowerCase();

  if (jobType === "Full Time" && !/(full[ -]?time|permanent)/.test(type)) {
    return false;
  }

  if (jobType === "Part Time" && !/part[ -]?time/.test(type)) {
    return false;
  }

  if (
    jobType === "Contract" &&
    !/(contract|temporary|fixed[ -]?term)/.test(type)
  ) {
    return false;
  }

  if (
    jobType === "Internship" &&
    !/intern(ship)?/.test(`${type} ${titleAndDescription}`)
  ) {
    return false;
  }

  if (jobType === "Remote" && !job?.isRemote) {
    return false;
  }

  if (experienceLevel && job?.experienceLevel !== experienceLevel) {
    return false;
  }

  const minimum = getSalaryValue(salaryMin);
  const maximum = getSalaryValue(salaryMax);

  const jobMinimum = job?.salaryMinValue ?? job?.salaryMaxValue;
  const jobMaximum = job?.salaryMaxValue ?? job?.salaryMinValue;

  if (minimum !== null && (jobMaximum == null || jobMaximum < minimum)) {
    return false;
  }

  if (maximum !== null && (jobMinimum == null || jobMinimum > maximum)) {
    return false;
  }

  return true;
};

// ============================================================
// 13. Normalize API job into the frontend job structure
// ============================================================

const normalizeJob = (job) => {
  const industries = normalizeList(
    job?.job_industries || job?.industries || job?.category?.label,
  );

  const description = cleanDescription(
    job?.job_description ||
      job?.job_summary ||
      job?.description ||
      job?.details,
  );

  const skills = extractSkills(
    description,
    job?.skills ||
      job?.job_skills ||
      job?.required_skills ||
      job?.job_required_skills,
  );

  const requirements = extractRequirements(
    description,
    job?.requirements ||
      job?.job_requirements ||
      job?.qualifications ||
      job?.job_qualifications ||
      job?.key_requirements,
  );

  const company =
    safeString(job?.company_name) ||
    safeString(job?.company?.display_name) ||
    "Company not specified";

  const companyWebsite = getCompanyWebsite(job);
  const companyLogo = getCompanyLogo(job);
  const apiCategory = safeString(job?.category?.label);

  const mappedCategory = CATEGORY_SPECS.find(
    (item) => item.apiLabel.toLowerCase() === apiCategory.toLowerCase(),
  )?.name;

  const inferredITCategory =
    apiCategory.toLowerCase() === "it jobs"
      ? inferITCategory(job?.job_title || job?.title)
      : "";

  const experienceLevel = getExperienceLevel(job);

  return {
    id:
      (job?.id !== undefined
        ? `${job?.__country || DEFAULT_COUNTRY}-${job.id}`
        : "") || safeString(job?.url),

    title:
      safeString(job?.job_title) ||
      safeString(job?.title) ||
      "Untitled Position",

    company,
    companyName: company,

    companyLogo,
    companyWebsite,

    location:
      safeString(job?.job_location) ||
      safeString(job?.location?.display_name) ||
      "Location not specified",

    countryCode:
      safeString(job?.country_code) ||
      safeString(job?.__country).toUpperCase(),

    category:
      safeString(job?.__categoryLabel) ||
      inferredITCategory ||
      mappedCategory ||
      industries[0] ||
      "IT Jobs",

    categories: [
      ...new Set([...industries, ...(job?.__categoryAliases || [])]),
    ],

    type: normalizeJobType(
      [job?.job_employment_type, job?.contract_time, job?.contract_type]
        .filter(Boolean)
        .join(" "),
    ),

    experience: experienceLevel,
    experienceLevel,

    salary: normalizeSalary(job),
    salaryMinValue: getSalaryValue(job?.salary_min),
    salaryMaxValue: getSalaryValue(job?.salary_max),

    isRemote: getRemoteStatus(job),

    description: description || "No job description is available.",

    skills,
    requirements,

    responsibilities: extractResponsibilities(
      description,
      job?.responsibilities ||
        job?.job_responsibilities ||
        job?.duties ||
        job?.job_duties,
      safeString(job?.job_title || job?.title) || "this role",
    ),

    companyDetails: {
      name: company,
      website: companyWebsite,
      logo: companyLogo,
      location:
        safeString(job?.company?.location) ||
        safeString(job?.job_location) ||
        "Location not specified",
      industry:
        safeString(job?.company?.industry) ||
        safeString(job?.category?.label) ||
        "Technology",
    },

    certifications: normalizeList(job?.certifications),

    posted: formatPostedDate(job?.job_posted_date || job?.created),
    postedDate: safeString(job?.job_posted_date || job?.created),

    url: safeString(job?.url) || safeString(job?.redirect_url),

    applyUrl: getSafeExternalUrl(
      job?.apply_link,
      job?.redirect_url,
      job?.url,
    ),

    competitivenessScore: job?.competitiveness_score ?? null,
    ingestionDate: safeString(job?.ingestion_date),
    validatedOn: safeString(job?.validated_on),

    listingClosed:
      job?.listing_closed === true || job?.listing_closed === "true",

    raw: job,
  };
};

// ============================================================
// 14. Main jobs API function
// ============================================================

export const getJobs = async ({
  limit = DEFAULT_LIMIT,
  countryCode = "",
  forceRefresh = false,
  category: requestedCategory = "",
  search = "",
  location = "",
  jobType = "All",
  experienceLevel = "All",
  salaryMin = "",
  salaryMax = "",
} = {}) => {
  const country = (countryCode || DEFAULT_COUNTRY).toLowerCase();

  const resultLimit = Math.min(
    Math.max(Number(limit) || DEFAULT_LIMIT, 1),
    50,
  );

  const normalizedCategory = safeString(requestedCategory);
  const normalizedSearch = safeString(search);
  const normalizedLocation = safeString(location);
  const normalizedJobType = safeString(jobType) || "All";
  const normalizedExperienceLevel =
    safeString(experienceLevel) || "All";
  const normalizedSalaryMin = safeString(salaryMin);
  const normalizedSalaryMax = safeString(salaryMax);

  const salaryMinValue = getSalaryValue(normalizedSalaryMin);
  const salaryMaxValue = getSalaryValue(normalizedSalaryMax);

  // Reject invalid salary filters before making an API request.
  if (
    (normalizedSalaryMin && salaryMinValue === null) ||
    (normalizedSalaryMax && salaryMaxValue === null)
  ) {
    return [];
  }

  if (
    salaryMinValue !== null &&
    salaryMaxValue !== null &&
    salaryMinValue > salaryMaxValue
  ) {
    return [];
  }

  const cacheKey = [
    country,
    normalizedCategory.toLowerCase(),
    normalizedSearch.toLowerCase(),
    normalizedLocation.toLowerCase(),
    normalizedJobType.toLowerCase(),
    normalizedExperienceLevel.toLowerCase(),
    normalizedSalaryMin,
    normalizedSalaryMax,
  ].join(":");

  // Return valid cached results when refresh is not requested.
  const cached = jobsCache.get(cacheKey);

  if (
    !forceRefresh &&
    cached &&
    Date.now() - cached.timestamp < CACHE_DURATION
  ) {
    return cached.jobs.slice(0, resultLimit);
  }

  // Reuse an existing request with the same filters.
  if (!forceRefresh && jobsRequests.has(cacheKey)) {
    return jobsRequests
      .get(cacheKey)
      .then((items) => items.slice(0, resultLimit));
  }

  const promise = (async () => {
    let requestedCategorySpec = resolveCategory(normalizedCategory, []);

    // Load Adzuna's category list only for custom categories.
    if (
      normalizedCategory &&
      normalizedCategory.toLowerCase() !== "all" &&
      !requestedCategorySpec
    ) {
      const apiCategories = await getAdzunaCategories(country);

      requestedCategorySpec = resolveCategory(
        normalizedCategory,
        apiCategories,
      );
    }

    if (
      normalizedCategory &&
      normalizedCategory.toLowerCase() !== "all" &&
      !requestedCategorySpec
    ) {
      return [];
    }

    const fetchCategoryJobs = async (
      category,
      requestLimit,
      { includeSpecializedIT = false } = {},
    ) => {
      const params = {
        results_per_page: requestLimit,
        sort_by: "date",
      };

      if (category?.tag) {
        params.category = category.tag;
      }

      const whatTerms = [category?.what, normalizedSearch];

      if (normalizedJobType === "Internship") {
        whatTerms.push("internship");
      }

      if (normalizedJobType === "Remote") {
        whatTerms.push("remote");
      }

      const what = [...new Set(whatTerms.filter(Boolean))].join(" ");

      if (what) {
        params.what = what;
      }

      if (normalizedJobType === "Full Time") {
        params.full_time = 1;
      }

      if (normalizedJobType === "Part Time") {
        params.part_time = 1;
      }

      if (normalizedJobType === "Contract") {
        params.contract = 1;
      }

      if (salaryMinValue !== null) {
        params.salary_min = salaryMinValue;
      }

      if (salaryMaxValue !== null) {
        params.salary_max = salaryMaxValue;
      }

      if (normalizedLocation) {
        params.where = normalizedLocation;
      }

      const response = await apiGet(
        `/jobs/${country}/search/1`,
        params,
      );

      // Store category totals only for unfiltered category requests.
      if (
        category &&
        !normalizedSearch &&
        !normalizedLocation &&
        normalizedJobType === "All" &&
        salaryMinValue === null &&
        salaryMaxValue === null &&
        Number.isFinite(Number(response?.count))
      ) {
        categoryTotalCounts.set(
          `${country}:${category.name}`,
          Number(response.count),
        );
      }

      const jobs = extractJobs(response)
        .filter((job) => !category || matchesApiCategory(job, category))
        .map((job) => {
          const title = job?.job_title || job?.title;

          const categoryName =
            category?.name === "IT Technology"
              ? inferITCategory(title)
              : category?.name || "";

          return {
            ...job,
            __country: country,
            __categoryLabel: categoryName,
            __categoryAliases:
              CATEGORY_SPECS.find((item) => item.name === categoryName)
                ?.aliases || [],
          };
        });

      if (category?.name === "IT Technology" && !includeSpecializedIT) {
        return jobs.filter(
          (job) => job.__categoryLabel === "IT Technology",
        );
      }

      return jobs;
    };

    let rawJobs;

    if (requestedCategorySpec) {
      rawJobs = await fetchCategoryJobs(requestedCategorySpec, 50, {
        includeSpecializedIT: requestedCategorySpec.name === "IT Technology",
      });
    } else {
      const perCategoryLimit = 10;

      const categoryResults = await Promise.allSettled(
        PRIMARY_FEED_CATEGORIES.map((spec) => {
          const category = resolveCategory(spec.name, []);

          return fetchCategoryJobs(category, perCategoryLimit, {
            includeSpecializedIT: true,
          });
        }),
      );

      const successfulResults = categoryResults.filter(
        (result) => result.status === "fulfilled",
      );

      if (successfulResults.length === 0) {
        throw (
          categoryResults.find((result) => result.status === "rejected")
            ?.reason || new Error("No job categories could be loaded.")
        );
      }

      if (successfulResults.length < PRIMARY_FEED_CATEGORIES.length) {
        console.warn(
          `Adzuna loaded ${successfulResults.length}/${PRIMARY_FEED_CATEGORIES.length} job categories; failed categories will be retried on the next refresh.`,
        );
      }

      rawJobs = successfulResults.flatMap((result) => result.value);
    }

    // Normalize, filter and remove duplicate listings.
    const normalizedJobs = rawJobs
      .map(normalizeJob)
      .filter((job) => !job.listingClosed)
      .filter((job) => job.id)
      .filter((job) =>
        matchesJobFilters(job, {
          jobType: normalizedJobType === "All" ? "" : normalizedJobType,
          experienceLevel:
            normalizedExperienceLevel === "All"
              ? ""
              : normalizedExperienceLevel,
          salaryMin: normalizedSalaryMin,
          salaryMax: normalizedSalaryMax,
        }),
      );

    const uniqueJobs = Array.from(
      new Map(normalizedJobs.map((job) => [job.id, job])).values(),
    );

    const jobs = uniqueJobs.sort(
      (first, second) =>
        (Date.parse(second.postedDate) || 0) -
        (Date.parse(first.postedDate) || 0),
    );

    jobsCache.set(cacheKey, {
      jobs,
      timestamp: Date.now(),
    });

    cacheJobsForDetails(jobs);

    return jobs;
  })();

  jobsRequests.set(cacheKey, promise);

  try {
    const jobs = await promise;

    return jobs.slice(0, resultLimit);
  } catch (error) {
    const isTemporaryApiError =
      error?.status === 429 ||
      [502, 503, 504].includes(error?.status) ||
      /request limit reached|status 429|service unavailable/i.test(
        error?.message || "",
      );

    if (isTemporaryApiError) {
      // Use previously loaded listings if Adzuna is temporarily unavailable.
      const fallbackJobs = [
        ...Array.from(jobsCache.values()).flatMap((entry) => entry.jobs),
        ...getPersistedJobs(),
      ];

      const uniqueFallbackJobs = Array.from(
        new Map(
          fallbackJobs
            .filter((job) => job?.id)
            .map((job) => [job.id, job]),
        ).values(),
      );

      const filteredFallbackJobs = searchJobs(uniqueFallbackJobs, {
        search: normalizedSearch,
        location: normalizedLocation,
        category:
          normalizedCategory.toLowerCase() === "all"
            ? ""
            : normalizedCategory,
      }).filter((job) =>
        matchesJobFilters(job, {
          jobType: normalizedJobType === "All" ? "" : normalizedJobType,
          experienceLevel:
            normalizedExperienceLevel === "All"
              ? ""
              : normalizedExperienceLevel,
          salaryMin: normalizedSalaryMin,
          salaryMax: normalizedSalaryMax,
        }),
      );

      if (filteredFallbackJobs.length > 0) {
        return filteredFallbackJobs.slice(0, resultLimit);
      }
    }

    throw error;
  } finally {
    if (jobsRequests.get(cacheKey) === promise) {
      jobsRequests.delete(cacheKey);
    }
  }
};

// ============================================================
// 15. Get a single job by ID
// ============================================================

export const getJobById = async (id) => {
  const requestedId = safeString(id);

  if (!requestedId) {
    return null;
  }

  // First check in-memory job results.
  if (jobsCache.size > 0) {
    const cachedJob = Array.from(jobsCache.values())
      .flatMap((entry) => entry.jobs)
      .find((job) => job.id === requestedId);

    if (cachedJob) {
      return cachedJob;
    }
  }

  // Then check session storage.
  const persistedJob = getPersistedJob(requestedId);

  if (persistedJob) {
    return persistedJob;
  }

  // Direct URL access may happen before any jobs have been loaded.
  const jobs = await getJobs();

  return jobs.find((job) => job.id === requestedId) || null;
};

// ============================================================
// 16. Client-side job search
// ============================================================

export const searchJobs = (
  jobs,
  { search = "", location = "", category = "", jobType = "" } = {},
) => {
  const normalizedSearch = safeString(search).toLowerCase();
  const normalizedLocation = safeString(location).toLowerCase();
  const normalizedCategory = safeString(category).toLowerCase();
  const normalizedJobType = safeString(jobType).toLowerCase();

  if (!Array.isArray(jobs)) {
    return [];
  }

  return jobs.filter((job) => {
    const title = safeString(job?.title);
    const company = safeString(job?.company);
    const jobLocation = safeString(job?.location);
    const description = safeString(job?.description);
    const jobCategory = safeString(job?.category);
    const jobTypeValue = safeString(job?.type);

    const categories = normalizeList(job?.categories);
    const skills = normalizeList(job?.skills);

    const searchableText = [
      title,
      company,
      jobLocation,
      description,
      jobCategory,
      ...categories,
      ...skills,
    ]
      .join(" ")
      .toLowerCase();

    const matchesSearch =
      !normalizedSearch || searchableText.includes(normalizedSearch);

    const matchesLocation =
      !normalizedLocation ||
      jobLocation.toLowerCase().includes(normalizedLocation);

    const matchesCategory =
      !normalizedCategory ||
      jobCategory.toLowerCase().includes(normalizedCategory) ||
      categories.some((item) =>
        item.toLowerCase().includes(normalizedCategory),
      );

    const matchesType =
      !normalizedJobType ||
      jobTypeValue.toLowerCase().includes(normalizedJobType);

    return (
      matchesSearch &&
      matchesLocation &&
      matchesCategory &&
      matchesType
    );
  });
};

// ============================================================
// 17. Build company profiles
// ============================================================

export const getCompanies = async ({
  countryCode = "",
  forceRefresh = false,
} = {}) => {
  const jobs = (
    await getJobs({
      limit: DEFAULT_LIMIT,
      category: "IT Technology",
      countryCode,
      forceRefresh,
    })
  ).filter((job) =>
    IT_JOB_CATEGORY_NAMES.has(safeString(job.category).toLowerCase()),
  );

  const companyMap = new Map();

  jobs.forEach((job) => {
    const companyName = safeString(job.companyName);
    const key = companyName.toLowerCase();

    if (!key) {
      return;
    }

    if (!companyMap.has(key)) {
      companyMap.set(key, {
        id: encodeURIComponent(key),
        name: companyName,
        industry: "Information Technology",
        location: job.location || "Not specified",
        companyLogo: job.companyLogo,
        website: job.companyWebsite,
        openJobs: 0,
        jobs: [],
      });
    }

    const company = companyMap.get(key);

    company.openJobs += 1;
    company.jobs.push(job);

    // Use later listings when they provide missing company details.
    if (!company.companyLogo && job.companyLogo) {
      company.companyLogo = job.companyLogo;
    }

    if (!company.website && job.companyWebsite) {
      company.website = job.companyWebsite;
    }
  });

  return Array.from(companyMap.values()).sort(
    (first, second) => second.openJobs - first.openJobs,
  );
};

// ============================================================
// 18. Get company by ID or name
// ============================================================

export const getCompanyById = async (id) => {
  const companies = await getCompanies();

  let normalizedId = safeString(id);

  try {
    normalizedId = decodeURIComponent(normalizedId);
  } catch {
    // Keep the original value if URI decoding fails.
  }

  return (
    companies.find(
      (company) =>
        company.id === id ||
        company.name.trim().toLowerCase() ===
          normalizedId.trim().toLowerCase(),
    ) || null
  );
};
