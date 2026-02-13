import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AnalyticsEngine() {
  const proposals = await prisma.proposal.findMany({
    include: { job: true },
  });

  if (proposals.length === 0) {
    return (
      <div className="p-8 text-center text-gray-500">
        Not enough data to generate analytics.
      </div>
    );
  }

  /* -------------------------------------------------- */
  /* ---------------- CORE FUNNEL METRICS ------------- */
  /* -------------------------------------------------- */

  const total = proposals.length;
  const viewed = proposals.filter((p) => p.isViewed).length;
  const interviewed = proposals.filter(
    (p) => p.status === "Interviewing" || p.isReplied,
  ).length;
  const hired = proposals.filter((p) => p.status === "Hired").length;

  const totalConnects = proposals.reduce(
    (sum, p) => sum + (p.connectsUsed || 0),
    0,
  );

  const viewRate = Math.round((viewed / total) * 100) || 0;
  const interviewRate =
    viewed > 0 ? Math.round((interviewed / viewed) * 100) : 0;
  const hireRate = total > 0 ? Math.round((hired / total) * 100) : 0;

  /* -------------------------------------------------- */
  /* ---------------- PROPOSAL LENGTH ----------------- */
  /* -------------------------------------------------- */

  const lengthBuckets = {
    short: { t: 0, v: 0 },
    optimal: { t: 0, v: 0 },
    long: { t: 0, v: 0 },
  };

  proposals.forEach((p) => {
    if (!p.wordCount) return;

    let bucket =
      p.wordCount < 120 ? "short" : p.wordCount <= 300 ? "optimal" : "long";

    lengthBuckets[bucket].t++;
    if (p.isViewed) lengthBuckets[bucket].v++;
  });

  const getRate = (bucket) =>
    bucket.t > 0 ? Math.round((bucket.v / bucket.t) * 100) : 0;

  const shortRate = getRate(lengthBuckets.short);
  const optimalRate = getRate(lengthBuckets.optimal);
  const longRate = getRate(lengthBuckets.long);

  /* -------------------------------------------------- */
  /* ---------------- CLIENT SPEND -------------------- */
  /* -------------------------------------------------- */

  const spendBuckets = {
    zero: { t: 0, v: 0 },
    mid: { t: 0, v: 0 },
    whale: { t: 0, v: 0 },
  };

  proposals.forEach((p) => {
    const spent = Number(p.job?.clientTotalSpent || 0);
    let bucket = spent === 0 ? "zero" : spent < 10000 ? "mid" : "whale";

    spendBuckets[bucket].t++;
    if (p.isViewed) spendBuckets[bucket].v++;
  });

  const zeroRate = getRate(spendBuckets.zero);
  const midRate = getRate(spendBuckets.mid);
  const whaleRate = getRate(spendBuckets.whale);

  /* -------------------------------------------------- */
  /* ---------------- TIME TO APPLY ------------------- */
  /* -------------------------------------------------- */

  const timeBuckets = {
    ultraFast: { t: 0, v: 0 },
    fast: { t: 0, v: 0 },
    slow: { t: 0, v: 0 },
  };

  proposals.forEach((p) => {
    if (p.minutesToApply == null) return;

    let bucket =
      p.minutesToApply <= 10
        ? "ultraFast"
        : p.minutesToApply <= 60
          ? "fast"
          : "slow";

    timeBuckets[bucket].t++;
    if (p.isViewed) timeBuckets[bucket].v++;
  });

  const ultraFastRate = getRate(timeBuckets.ultraFast);
  const fastRate = getRate(timeBuckets.fast);
  const slowRate = getRate(timeBuckets.slow);

  /* -------------------------------------------------- */
  /* ---------------- NLP QUALITY METRICS ------------- */
  /* -------------------------------------------------- */

  const avgHook =
    proposals.reduce((sum, p) => sum + (p.hookScore || 0), 0) / total;

  const avgPersonalization =
    proposals.reduce((sum, p) => sum + (p.personalizationScore || 0), 0) /
    total;

  const avgPredictedOpen =
    proposals.reduce((sum, p) => sum + (p.predictedOpenScore || 0), 0) / total;

  const avgPredictedHire =
    proposals.reduce((sum, p) => sum + (p.predictedHireScore || 0), 0) / total;

  /* -------------------------------------------------- */
  /* ---------------- INSIGHTS ENGINE ----------------- */
  /* -------------------------------------------------- */

  const insights = [];

  if (optimalRate > shortRate && optimalRate > longRate) {
    insights.push(
      `Your highest open rate (${optimalRate}%) occurs between 120–300 words. That is your optimal proposal length.`,
    );
  }

  if (zeroRate < 10 && spendBuckets.zero.t >= 5) {
    insights.push(
      `New clients ($0 spent) have a ${zeroRate}% open rate. These are statistically low ROI applications.`,
    );
  }

  if (ultraFastRate > slowRate + 15) {
    insights.push(
      `Applying within 10 minutes increases your open rate by ${
        ultraFastRate - slowRate
      }%. Speed is your primary lever.`,
    );
  }

  if (viewRate < 20) {
    insights.push(
      `Your global view rate is ${viewRate}%. The first two lines of your proposal are underperforming.`,
    );
  }

  if (interviewRate < 15 && viewRate > 25) {
    insights.push(
      `Clients are opening (${viewRate}%) but not replying (${interviewRate}%). Your body pitch needs restructuring.`,
    );
  }

  if (avgPersonalization < 0.2) {
    insights.push(
      `Low personalization detected. Increase job-specific keyword references in first paragraph.`,
    );
  }

  /* -------------------------------------------------- */
  /* ---------------- UI RENDER ----------------------- */
  /* -------------------------------------------------- */

  return (
    <main className="max-w-7xl mx-auto p-8 space-y-8">
      <div className="flex items-end justify-between border-b border-gray-800 pb-4">
        <div>
          <h1 className="text-3xl font-black text-white tracking-tight">
            Intelligence Engine
          </h1>
          <p className="text-gray-500 font-mono text-sm mt-1">
            N={total} proposals analyzed.
          </p>
        </div>
        <div className="text-right">
          <p className="text-xs text-gray-500 uppercase tracking-widest">
            Connects Burned
          </p>
          <p className="text-2xl font-bold text-red-400">{totalConnects}</p>
        </div>
      </div>

      {/* INSIGHTS */}
      <section className="bg-black/40 border border-emerald-900/40 rounded-xl p-6 space-y-3">
        <h2 className="text-xs uppercase tracking-widest font-bold text-emerald-500">
          System Recommendations
        </h2>
        {insights.length > 0 ? (
          insights.map((insight, i) => (
            <div
              key={i}
              className="bg-[#1A1A1A] p-4 rounded border border-gray-800 text-sm text-gray-300"
            >
              {insight}
            </div>
          ))
        ) : (
          <div className="text-gray-500 text-sm">
            Awaiting stronger statistical signals.
          </div>
        )}
      </section>

      {/* FUNNEL */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard
          title="View Rate"
          value={`${viewRate}%`}
          detail={`${viewed} / ${total}`}
          color="text-blue-400"
        />
        <StatCard
          title="Interview Rate"
          value={`${interviewRate}%`}
          detail={`${interviewed} / ${viewed}`}
          color="text-purple-400"
        />
        <StatCard
          title="Hire Rate"
          value={`${hireRate}%`}
          detail={`${hired} / ${total}`}
          color="text-emerald-400"
        />
      </section>

      {/* NLP QUALITY */}
      <section className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <StatCard
          title="Avg Hook Score"
          value={avgHook.toFixed(2)}
          detail="First 200 chars strength"
          color="text-yellow-400"
        />
        <StatCard
          title="Avg Personalization"
          value={avgPersonalization.toFixed(2)}
          detail="Keyword relevance ratio"
          color="text-indigo-400"
        />
        <StatCard
          title="Predicted Open Score"
          value={avgPredictedOpen.toFixed(2)}
          detail="Heuristic model"
          color="text-orange-400"
        />
        <StatCard
          title="Predicted Hire Score"
          value={avgPredictedHire.toFixed(2)}
          detail="Heuristic model"
          color="text-green-400"
        />
      </section>
    </main>
  );
}

function StatCard({ title, value, detail, color }) {
  return (
    <div className="bg-[#1A1A1A] p-6 rounded-xl border border-gray-800">
      <h3 className="text-xs uppercase tracking-wider font-bold text-gray-500 mb-2">
        {title}
      </h3>
      <div className={`text-4xl font-black ${color}`}>{value}</div>
      <p className="text-xs text-gray-500 mt-3 font-mono">{detail}</p>
    </div>
  );
}
