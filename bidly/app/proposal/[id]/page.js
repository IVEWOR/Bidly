import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { notFound } from "next/navigation";
import OutcomeSelector from "./OutcomeSelector";

export const dynamic = "force-dynamic";

export default async function ProposalDetail({ params }) {
  const resolvedParams = await params;
  const proposal = await prisma.proposal.findUnique({
    where: { id: resolvedParams.id },
    include: { job: true },
  });

  if (!proposal) return notFound();
  const { job } = proposal;

  const hireRate =
    job.clientTotalJobsPosted > 0
      ? Math.round((job.clientTotalHires / job.clientTotalJobsPosted) * 100)
      : 0;

  // OUTCOME LOGIC (Prioritize Manual Override over Auto-Detect)
  const currentOutcome = proposal.manualOutcome || "DEFAULT";
  let outcomeBadge = null;

  if (
    currentOutcome === "HIRED_ME" ||
    (currentOutcome === "DEFAULT" && proposal.status === "Hired")
  ) {
    outcomeBadge = (
      <div className="bg-emerald-900/40 border border-emerald-500 text-emerald-400 px-4 py-3 rounded-lg font-bold flex items-center mb-6">
        <span className="mr-2">🎉</span> You won this contract!
      </div>
    );
  } else if (
    currentOutcome === "HIRED_OTHER" ||
    (currentOutcome === "DEFAULT" && job.jobHires > 0)
  ) {
    outcomeBadge = (
      <div className="bg-orange-900/20 border border-orange-800 text-orange-400 px-4 py-3 rounded-lg font-bold flex items-center mb-6">
        <span className="mr-2">🛑</span> Closed: Client hired someone else (
        {job.jobHires} total hires).
      </div>
    );
  } else if (
    ["CLOSED_NO_HIRE", "CLOSED_NOT_ME"].includes(currentOutcome) ||
    (currentOutcome === "DEFAULT" && proposal.status === "Archived")
  ) {
    outcomeBadge = (
      <div className="bg-gray-800/50 border border-gray-700 text-gray-400 px-4 py-3 rounded-lg font-medium flex items-center mb-6">
        <span className="mr-2">🗑️</span> Job archived or closed.
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-[#0F0F0F] p-8 text-gray-200">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex justify-between items-center mb-4">
          <Link href="/" className="text-emerald-500 hover:underline">
            &larr; Back to Dashboard
          </Link>
          <OutcomeSelector
            proposalId={proposal.id}
            initialOutcome={proposal.manualOutcome}
          />
        </div>

        {outcomeBadge}

        <div className="bg-[#1A1A1A] p-8 rounded-xl border border-gray-800 shadow-xl">
          <div className="flex justify-between items-start">
            <div>
              <h1 className="text-2xl font-bold text-white mb-2">
                {job.title}
              </h1>
              <div className="flex gap-4 text-sm text-gray-400">
                <span className="bg-gray-800 px-2 py-1 rounded text-xs text-gray-300">
                  {job.type} Job
                </span>
                <span className="flex items-center">
                  Posted:{" "}
                  {job.postedAt
                    ? new Date(job.postedAt).toLocaleDateString()
                    : "Unknown"}
                </span>
                <a
                  href={job.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-emerald-500 hover:underline flex items-center"
                >
                  View on Upwork &nearr;
                </a>
              </div>
            </div>
            <div
              className={`px-4 py-2 rounded-lg font-bold ${proposal.isViewed ? "bg-emerald-900/50 text-emerald-400 border border-emerald-800" : "bg-red-900/30 text-red-400 border border-red-900/50"}`}
            >
              {proposal.isViewed
                ? "👀 Client Viewed Proposal"
                : "👻 Not Viewed Yet"}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* LEFT COLUMN: Your Pitch */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-[#1A1A1A] p-6 rounded-xl border border-gray-800 shadow-xl">
              <h2 className="text-lg font-bold mb-6 border-b border-gray-800 pb-2 text-white">
                Your Proposal Terms
              </h2>

              <div className="grid grid-cols-2 gap-4 mb-8 bg-black/20 p-4 rounded-lg border border-gray-800">
                <div>
                  <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">
                    Your Bid
                  </p>
                  <p className="font-bold text-xl text-white">
                    ${proposal.bidAmount?.toString()}
                    {job.type === "Hourly" ? "/hr" : ""}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">
                    Profile Used
                  </p>
                  <p className="font-medium text-emerald-400">
                    {proposal.appliedProfile || "General"}
                  </p>
                </div>
              </div>

              <h3 className="font-semibold mb-3 text-gray-300">Cover Letter</h3>
              <div className="bg-[#141414] p-5 rounded-lg text-sm whitespace-pre-wrap text-gray-400 font-mono border border-gray-800/50 leading-relaxed">
                {proposal.coverLetter}
              </div>

              {proposal.profileHighlights.length > 0 && (
                <div className="mt-8">
                  <h3 className="font-semibold mb-3 text-gray-300">
                    Highlights Attached
                  </h3>
                  <div className="grid grid-cols-1 gap-2">
                    {proposal.profileHighlights.map((h, i) => (
                      <div
                        key={i}
                        className="bg-blue-900/20 border border-blue-900/50 text-blue-300 text-sm px-4 py-3 rounded-lg flex items-center"
                      >
                        <span className="mr-3">💼</span> {h}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="bg-[#1A1A1A] p-6 rounded-xl border border-gray-800 shadow-xl">
              <h2 className="text-lg font-bold mb-4 border-b border-gray-800 pb-2 text-white">
                Job Description
              </h2>
              <div className="whitespace-pre-wrap text-sm text-gray-400 leading-relaxed">
                {job.description}
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Intelligence & Client Data */}
          <div className="space-y-6">
            <div className="bg-gradient-to-b from-[#1c2a22] to-[#1A1A1A] p-6 rounded-xl border border-emerald-900/30 shadow-xl">
              <h2 className="text-lg font-bold mb-4 border-b border-emerald-900/50 pb-2 text-white flex items-center justify-between">
                <span>Data Insights</span>
                <span className="text-xs font-normal text-emerald-500 bg-emerald-900/30 px-2 py-1 rounded">
                  Live
                </span>
              </h2>

              <div className="mb-6">
                <p className="text-xs text-gray-400 uppercase tracking-wider mb-2">
                  Competition ({proposal.compTotal} Total)
                </p>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between items-center bg-black/20 p-2 rounded">
                    <span className="text-gray-400">Unopened:</span>{" "}
                    <span className="font-mono text-white">
                      {proposal.compUnopened}
                    </span>
                  </div>
                  <div className="flex justify-between items-center bg-black/20 p-2 rounded">
                    <span className="text-emerald-400">Opened:</span>{" "}
                    <span className="font-mono text-white">
                      {proposal.compOpened}
                    </span>
                  </div>
                  <div className="flex justify-between items-center bg-black/20 p-2 rounded">
                    <span className="text-blue-400">Shortlisted:</span>{" "}
                    <span className="font-mono text-white">
                      {proposal.compShortlisted}
                    </span>
                  </div>
                  <div className="flex justify-between items-center bg-black/20 p-2 rounded">
                    <span className="text-purple-400">Messaged:</span>{" "}
                    <span className="font-mono text-white">
                      {proposal.compMessaged}
                    </span>
                  </div>
                </div>
              </div>

              {job.type === "Hourly" && (
                <div className="mb-6">
                  <p className="text-xs text-gray-400 uppercase tracking-wider mb-2">
                    Average Bid Amounts
                  </p>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between items-center bg-black/20 p-2 rounded">
                      <span>All Proposals:</span>{" "}
                      <span className="font-mono text-white">
                        ${proposal.avgBidAll?.toString() || "0.00"}/hr
                      </span>
                    </div>
                    <div className="flex justify-between items-center bg-black/20 p-2 rounded">
                      <span>Top Rated:</span>{" "}
                      <span className="font-mono text-white">
                        ${proposal.avgBidTopRated?.toString() || "0.00"}/hr
                      </span>
                    </div>
                    <div className="flex justify-between items-center bg-black/20 p-2 rounded">
                      <span>Messaged:</span>{" "}
                      <span className="font-mono text-white">
                        ${proposal.avgBidMessaged?.toString() || "0.00"}/hr
                      </span>
                    </div>
                  </div>
                </div>
              )}

              <div>
                <p className="text-xs text-gray-400 uppercase tracking-wider mb-2">
                  Avg Applicant Stats
                </p>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between items-center bg-black/20 p-2 rounded">
                    <span>Total Earned:</span>{" "}
                    <span className="font-mono text-white">
                      ${Number(proposal.avgApplicantEarned).toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between items-center bg-black/20 p-2 rounded">
                    <span>Jobs Completed:</span>{" "}
                    <span className="font-mono text-white">
                      {proposal.avgApplicantJobs?.toString() || 0}
                    </span>
                  </div>
                  <div className="flex justify-between items-center bg-black/20 p-2 rounded">
                    <span>Job Success:</span>{" "}
                    <span className="font-mono text-white">
                      {Math.round((proposal.avgApplicantJss || 0) * 100)}%
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-[#1A1A1A] p-6 rounded-xl border border-gray-800 shadow-xl">
              <h2 className="text-lg font-bold mb-4 border-b border-gray-800 pb-2 text-white">
                About the Client
              </h2>
              <div className="mb-4">
                <div className="flex items-center text-emerald-500 text-sm mb-1">
                  <span className="mr-2">⭐</span>{" "}
                  <span className="font-bold mr-1">
                    {job.clientRating?.toString()}
                  </span>{" "}
                  rating
                </div>
                <p className="text-sm text-gray-300">{job.clientCountry}</p>
                <p className="text-xs text-gray-500 mt-1">
                  {job.clientIndustry || "Unknown Industry"}
                </p>
              </div>

              <div className="space-y-4 text-sm mt-6">
                <div>
                  <p className="text-white font-medium">
                    {job.clientTotalJobsPosted} jobs posted
                  </p>
                  <p className="text-gray-500">
                    {hireRate}% hire rate, {job.clientOpenJobs} open jobs
                  </p>
                </div>
                <div>
                  <p className="text-white font-medium">
                    ${Number(job.clientTotalSpent).toLocaleString()} total spent
                  </p>
                  <p className="text-gray-500">
                    {job.clientTotalHires} hires, {job.clientActiveJobs} active
                  </p>
                </div>
                <div>
                  <p className="text-white font-medium">
                    ${job.clientAvgHourlyRatePaid?.toString() || "0.00"} /hr
                  </p>
                  <p className="text-gray-500">avg hourly rate paid</p>
                </div>
                <div className="pt-4 border-t border-gray-800 text-xs text-gray-600">
                  Member since{" "}
                  {job.clientMemberSince
                    ? new Date(job.clientMemberSince).toLocaleDateString()
                    : "Unknown"}
                </div>
              </div>
            </div>

            <div className="bg-[#1A1A1A] p-6 rounded-xl border border-gray-800 shadow-xl">
              <h2 className="text-lg font-bold mb-4 border-b border-gray-800 pb-2 text-white">
                Budget & Scope
              </h2>
              <div className="space-y-4">
                {job.type === "Hourly" ? (
                  <div>
                    <p className="text-sm text-gray-500 mb-1">
                      Client Hourly Range
                    </p>
                    <p className="font-mono text-lg text-white">
                      ${job.hourlyMin?.toString()} - $
                      {job.hourlyMax?.toString()} /hr
                    </p>
                  </div>
                ) : (
                  <div>
                    <p className="text-sm text-gray-500 mb-1">
                      Client Fixed Budget
                    </p>
                    <p className="font-mono text-lg text-white">
                      ${job.budget?.toString()}
                    </p>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-gray-500">Duration</p>
                    <p className="text-sm text-gray-300">
                      {job.duration || "N/A"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Workload</p>
                    <p className="text-sm text-gray-300">
                      {job.workload || "N/A"}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
