
import { useEffect } from "react";
import { useLocation } from "react-router-dom";

// SEO metadata for individual HireFlow routes.
const routeMeta = [
  {
    match: /^\/$/,
    title: "Find Your Next Opportunity",
    description:
      "Explore current job openings, companies, and career opportunities with HireFlow Job Hub.",
  },
  {
    match: /^\/jobs\/?$/,
    title: "Browse Jobs",
    description:
      "Search current job listings by category, location, experience, and job type.",
  },
  {
    match: /^\/jobs\/[^/]+\/apply\/?$/,
    title: "Job Application",
    description: "Review and prepare your job application in HireFlow Job Hub.",
  },
  {
    match: /^\/jobs\/[^/]+\/?$/,
    title: "Job Details",
    description:
      "Review the job description, skills, requirements, and employer listing.",
  },
  {
    match: /^\/companies\/?$/,
    title: "Companies",
    description:
      "Explore companies represented in the current HireFlow job feed.",
  },
  {
    match: /^\/companies\/[^/]+\/?$/,
    title: "Company Details",
    description:
      "Review company details and job listings available in the HireFlow feed.",
  },
  {
    match: /^\/dashboard\/?$|^\/profile\/?$/,
    title: "Dashboard",
    description: "Manage saved jobs and review your HireFlow workspace.",
  },
  {
    match: /^\/login\/?$/,
    title: "Sign In",
    description: "Open your local HireFlow demo session.",
  },
  {
    match: /^\/register\/?$/,
    title: "Create Account",
    description: "Create a local HireFlow demo profile.",
  },
  {
    match: /^\/about\/?$/,
    title: "About HireFlow",
    description: "Learn about HireFlow Job Hub.",
  },
  {
    match: /^\/contact\/?$/,
    title: "Contact",
    description: "Contact the HireFlow Job Hub team.",
  },
  {
    match: /^\/terms-and-conditions\/?$/,
    title: "Terms and Conditions",
    description:
      "Review the terms for using HireFlow Job Hub and its job discovery features.",
  },
  {
    match: /^\/privacy-policy\/?$/,
    title: "Privacy Policy",
    description:
      "Learn how HireFlow Job Hub handles information in its browser-based demo.",
  },
];

// Find an existing meta tag or create it if it does not exist.
const updateMetaTag = (attribute, name, content) => {
  let element = document.head.querySelector(
    `meta[${attribute}="${name}"]`,
  );

  if (!element) {
    element = document.createElement("meta");
    element.setAttribute(attribute, name);
    document.head.appendChild(element);
  }

  element.setAttribute("content", content);
};

const RouteMeta = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    // Find metadata matching the current route.
    const page = routeMeta.find(({ match }) => match.test(pathname));

    // Use fallback metadata for unmatched routes.
    const title = page?.title || "Page Not Found";
    const description =
      page?.description ||
      "The requested page could not be found on HireFlow Job Hub.";

    const fullTitle = `${title} | HireFlow Job Hub`;

    // Update the browser tab title.
    document.title = fullTitle;

    // Update standard SEO metadata.
    updateMetaTag("name", "description", description);

    // Update Open Graph metadata for social sharing.
    updateMetaTag("property", "og:title", fullTitle);
    updateMetaTag("property", "og:description", description);
  }, [pathname]);

  return null;
};

export default RouteMeta;
