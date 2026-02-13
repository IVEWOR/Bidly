import { prisma } from "@/lib/prisma";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function Dashboard() {
  const proposals = await prisma.proposal.findMany({
    include: { job: true },
    orderBy: { submittedAt: "desc" },
  });

  const totalProposals = proposals.length;
  const openedProposals = proposals.filter((p) => p.isViewed).length;
  const repliedProposals = proposals.filter(
    (p) => p.status === "Interviewing" || p.isReplied,
  ).length;
  const ghostedProposals = totalProposals - openedProposals;

  const viewRate =
    totalProposals > 0
      ? Math.round((openedProposals / totalProposals) * 100)
      : 0;
  const replyRate =
    openedProposals > 0
      ? Math.round((repliedProposals / openedProposals) * 100)
      : 0;

  return (
    <main className="min-h-screen bg-[#0F0F0F] p-8 text-gray-200">
      <div className="max-w-7xl mx-auto">
        <header className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight text-white">
            Upwork Analytics
          </h1>
          <p className="text-gray-400 mt-2">
            Track what is working and who is ghosting you.
          </p>
        </header>

        {/* Metrics Grid */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-10">
          <MetricCard
            title="Total Applied"
            value={totalProposals}
            subtitle="All time"
            color="text-white"
          />
          <MetricCard
            title="View Rate"
            value={`${viewRate}%`}
            subtitle={`${openedProposals} opened`}
            color="text-emerald-400"
          />
          <MetricCard
            title="Ghosted"
            value={ghostedProposals}
            subtitle="Never opened"
            color="text-red-400"
          />
          <MetricCard
            title="Reply Rate"
            value={`${replyRate}%`}
            subtitle={`${repliedProposals} replied`}
            color="text-blue-400"
          />
        </div>

        {/* Detailed Table */}
        <div className="bg-[#1A1A1A] rounded-xl border border-gray-800 shadow-xl overflow-hidden">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-black/40 text-gray-400 uppercase font-semibold text-xs tracking-wider">
              <tr>
                <th className="px-6 py-4">Job Title</th>
                <th className="px-6 py-4">Type</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Viewed?</th>
                <th className="px-6 py-4">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800">
              {proposals.length === 0 ? (
                <tr>
                  <td
                    colSpan="5"
                    className="px-6 py-12 text-center text-gray-500"
                  >
                    No proposals tracked yet. Browse your Upwork proposals page
                    to sync!
                  </td>
                </tr>
              ) : (
                proposals.map((p) => (
                  <tr key={p.id} className="hover:bg-white/5 transition-colors">
                    <td
                      className="px-6 py-4 truncate max-w-xs font-medium text-gray-200"
                      title={p.job.title}
                    >
                      {p.job.title}
                    </td>
                    <td className="px-6 py-4 text-gray-400">{p.job.type}</td>
                    <td className="px-6 py-4">
                      <span className="px-2 py-1 rounded-md text-xs font-medium bg-gray-800 text-gray-300 border border-gray-700">
                        {p.status}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      {p.isViewed ? (
                        <span className="text-emerald-400 font-medium">
                          👀 Yes
                        </span>
                      ) : (
                        <span className="text-gray-600">👻 No</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <Link
                        href={`/proposal/${p.id}`}
                        className="text-emerald-500 hover:text-emerald-400 hover:underline font-medium transition-colors"
                      >
                        View Details &rarr;
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}

// Dark Mode Metric Card Component
function MetricCard({ title, value, subtitle, color = "text-white" }) {
  return (
    <div className="bg-[#1A1A1A] p-6 rounded-xl border border-gray-800 shadow-xl">
      <h3 className="text-xs uppercase tracking-wider font-medium text-gray-500 mb-2">
        {title}
      </h3>
      <div className={`text-3xl font-bold ${color}`}>{value}</div>
      <p className="text-sm text-gray-500 mt-2">{subtitle}</p>
    </div>
  );
}
