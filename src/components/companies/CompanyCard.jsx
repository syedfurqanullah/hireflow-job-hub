
import { BriefcaseBusiness, MapPin } from "lucide-react";
import { Link } from "react-router-dom";

const CompanyCard = ({ company }) => {
  // Adzuna jobs count ko priority dein, warna openJobs use karein.
  const openJobs = company.adzunaOpenJobs ?? company.openJobs ?? 0;

  // Singular aur plural job count handle karein.
  const jobLabel = Number(openJobs) === 1 ? "job" : "jobs";

  return (
    <article className="group rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:border-blue-200 hover:shadow-xl">
      {/* Company logo ya fallback initial */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-2xl bg-blue-50 text-xl font-bold text-blue-600">
          {company.companyLogo ? (
            <img
              src={company.companyLogo}
              alt={`${company.name} logo`}
              className="h-full w-full object-contain p-2"
            />
          ) : (
            company.name.charAt(0).toUpperCase()
          )}
        </div>
      </div>

      {/* Company name */}
      <h3 className="mt-6 break-words text-xl font-bold text-slate-900 group-hover:text-blue-600 [overflow-wrap:anywhere]">
        {company.name}
      </h3>

      {/* Company details */}
      <div className="mt-5 space-y-3 border-t pt-5">
        <div className="flex min-w-0 items-start gap-3 break-words text-sm text-slate-600 [overflow-wrap:anywhere]">
          <MapPin size={17} aria-hidden="true" />
          <span className="min-w-0">{company.location}</span>
        </div>

        <div className="flex min-w-0 items-start gap-3 break-words text-sm text-slate-600 [overflow-wrap:anywhere]">
          <BriefcaseBusiness size={17} aria-hidden="true" />
          <span>
            {openJobs} open {jobLabel}
          </span>
        </div>
      </div>

      {/* Company details page link */}
      <Link
        to={`/companies/${company.id}`}
        className="mt-7 block rounded-xl border border-slate-200 px-4 py-3 text-center text-sm font-semibold text-slate-700 transition hover:border-blue-600 hover:bg-blue-600 hover:text-white"
      >
        View Company
      </Link>
    </article>
  );
};

export default CompanyCard;
