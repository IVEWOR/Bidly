import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { analyzeProposal } from "@/lib/nlp";

export async function POST(request) {
  try {
    const { payload } = await request.json();
    const parsedData = extractFromNuxtState(payload);

    if (!parsedData || parsedData.length === 0) {
      return NextResponse.json(
        { message: "No relevant data" },
        { status: 200 },
      );
    }

    for (const item of parsedData) {
      // ---- 1️⃣ UPSERT JOB ----
      await prisma.job.upsert({
        where: { id: item.job.id },
        update: item.job,
        create: item.job,
      });

      // ---- 2️⃣ NLP + DERIVED METRICS ----
      const nlp = analyzeProposal(
        item.proposal.coverLetter,
        item.job.title,
        item.job.description,
      );

      let minutesToApply = null;
      if (item.job.postedAt && item.proposal.submittedAt) {
        minutesToApply = Math.floor(
          (new Date(item.proposal.submittedAt) - new Date(item.job.postedAt)) /
            60000,
        );
      }

      const predictedOpenScore = calculateOpenScore({
        ...item.proposal,
        ...nlp,
        minutesToApply,
      });

      const predictedHireScore = calculateHireScore({
        ...item.proposal,
        ...nlp,
        minutesToApply,
      });

      const { id, submittedAt, ...updateData } = item.proposal;

      // ---- 3️⃣ UPSERT PROPOSAL ----
      await prisma.proposal.upsert({
        where: { id: item.proposal.id },
        update: {
          ...updateData,
          ...nlp,
          minutesToApply,
          predictedOpenScore,
          predictedHireScore,
          lastSyncedAt: new Date(),
        },
        create: {
          ...item.proposal,
          ...nlp,
          minutesToApply,
          predictedOpenScore,
          predictedHireScore,
          submittedAt: item.proposal.submittedAt
            ? new Date(item.proposal.submittedAt)
            : new Date(),
          lastSyncedAt: new Date(),
        },
      });

      // ---- 4️⃣ SNAPSHOT TRACKING ----
      await prisma.proposalSnapshot.create({
        data: {
          proposalId: item.proposal.id,
          status: item.proposal.status,
          isViewed: item.proposal.isViewed,
        },
      });
    }

    return NextResponse.json({ success: true, count: parsedData.length });
  } catch (error) {
    console.error("❌ [API] Ingestion error:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}

/* ------------------------------------------------------------------ */
/* --------------------  STATE EXTRACTION ENGINE  ------------------- */
/* ------------------------------------------------------------------ */

function extractFromNuxtState(payload) {
  const extracted = [];
  const state = payload?.state;
  if (!state) return extracted;

  const detailsStore = state["proposal-details"];
  const singleView = detailsStore?.proposalDetailsV3Response;
  const insights = detailsStore?.proposalInsightsData;

  if (singleView && singleView.application) {
    const app = singleView.application;
    const jobInfo = singleView.jobDetails?.opening?.job;
    const buyerInfo = singleView.jobDetails?.buyer?.info;
    const highlightsData = state.profileHighlights?.profileHighlights || [];

    const extractedHighlights = highlightsData
      .map(
        (h) =>
          h.data?.contract?.title || h.data?.title || h.data?.opening?.title,
      )
      .filter(Boolean);

    const isHourly = jobInfo?.extendedBudgetInfo?.hourlyBudgetMin != null;

    const statusMap = {
      1: "Pending",
      2: "Active",
      3: "Archived",
      4: "Interviewing",
      5: "Hired",
      8: "Archived",
      9: "Archived",
      10: "Hired",
    };

    const ciphertext =
      jobInfo?.info?.ciphertext ||
      (jobInfo?.openingUid ? `~0${jobInfo.openingUid}` : null);

    const jobUrl = ciphertext
      ? `https://www.upwork.com/jobs/${ciphertext}`
      : `https://www.upwork.com/nx/proposals/${app.applicationUID}`;

    const jobData = {
      id: jobInfo?.openingUid || app.openingUID,
      title: jobInfo?.info?.title || "Unknown Title",
      description: jobInfo?.description || null,
      url: jobUrl,
      type: isHourly ? "Hourly" : "Fixed",

      hourlyMin: isHourly
        ? parseFloat(jobInfo.extendedBudgetInfo.hourlyBudgetMin)
        : null,
      hourlyMax: isHourly
        ? parseFloat(jobInfo.extendedBudgetInfo.hourlyBudgetMax)
        : null,
      budget:
        !isHourly && jobInfo?.budget?.amount
          ? parseFloat(jobInfo.budget.amount)
          : null,

      duration: jobInfo?.engagementDuration?.label || null,
      workload: jobInfo?.workload || null,

      jobHires: jobInfo?.clientActivity?.totalHired ?? 0,

      clientCompanyId: buyerInfo?.company?.id || null,
      clientCountry: buyerInfo?.location?.country || "Unknown",
      clientRating: buyerInfo?.stats?.score ?? 0,
      clientTotalSpent: buyerInfo?.stats?.totalCharges?.amount ?? 0,
      clientTotalHires: buyerInfo?.stats?.totalJobsWithHires ?? 0,
      clientTotalJobsPosted: buyerInfo?.jobs?.postedCount ?? 0,
      clientActiveJobs: buyerInfo?.stats?.activeAssignmentsCount ?? 0,
      clientOpenJobs: buyerInfo?.jobs?.openCount ?? 0,
      clientAvgHourlyRatePaid: buyerInfo?.avgHourlyJobsRate?.amount ?? null,
      clientIndustry: buyerInfo?.company?.profile?.industry ?? null,
      clientMemberSince: buyerInfo?.company?.contractDate
        ? new Date(buyerInfo.company.contractDate)
        : null,

      postedAt: jobInfo?.postedOn ? new Date(jobInfo.postedOn) : null,
    };

    const proposalData = {
      id: app.applicationUID,
      jobId: jobData.id,
      coverLetter: app.coverLetter || null,
      bidAmount: app.terms?.chargeRate?.amount
        ? parseFloat(app.terms.chargeRate.amount)
        : null,
      connectsUsed: app.terms?.connectsBid ?? 0,
      status: statusMap[app.status] || `Code: ${app.status}`,
      isViewed: app.viewedByClientDate !== null,
      viewedAt: app.viewedByClientDate
        ? new Date(app.viewedByClientDate)
        : null,
      submittedAt: app.submittedDate ? new Date(app.submittedDate) : new Date(),

      appliedProfile: app.occupationTitle || null,
      profileHighlights: extractedHighlights,

      compTotal: insights?.totalProposals ?? 0,
      compOpened: insights?.totalOpenedProposals ?? 0,
      compUnopened:
        (insights?.totalProposals ?? 0) - (insights?.totalOpenedProposals ?? 0),
      compShortlisted: insights?.totalBiddingFLsShortlisted ?? 0,
      compMessaged: insights?.totalBiddingFLsMessaged ?? 0,

      avgApplicantEarned: insights?.avgEarningsTotal ?? null,
      avgApplicantJobs: insights?.avgCompletedJobs ?? null,
      avgApplicantJss: insights?.avgBiddingJSS ?? null,

      avgBidAll: insights?.avgConnectsUsed ?? null,
      avgBidMessaged: insights?.avgConnectsUsedWithMessage ?? null,
      avgBidTopRated: insights?.avgConnectsUsedJSSOver90 ?? null,
    };

    extracted.push({ job: jobData, proposal: proposalData });
  }

  return extracted;
}

/* ------------------------------------------------------------------ */
/* ------------------ HEURISTIC PREDICTION ENGINE ------------------- */
/* ------------------------------------------------------------------ */

function calculateOpenScore(p) {
  let score = 0;

  if (p.wordCount > 120 && p.wordCount < 300) score += 2;
  if (p.hookScore >= 1) score += 2;
  if (p.personalizationScore > 0.3) score += 2;
  if (p.minutesToApply != null && p.minutesToApply < 20) score += 3;
  if (p.spamScore > 0) score -= 2;

  return score;
}

function calculateHireScore(p) {
  let score = 0;

  if (p.predictedOpenScore >= 4) score += 2;
  if (p.confidenceScore > 0) score += 1;
  if (p.technicalDensity > 0.01) score += 1;
  if (p.avgBidMessaged && p.bidAmount) {
    if (p.bidAmount <= p.avgBidMessaged) score += 2;
  }

  return score;
}
