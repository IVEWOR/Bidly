"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function updateManualOutcome(proposalId, outcomeValue) {
  await prisma.proposal.update({
    where: { id: proposalId },
    data: {
      manualOutcome: outcomeValue === "DEFAULT" ? null : outcomeValue,
    },
  });

  // Instantly refresh the data on the page
  revalidatePath(`/proposal/${proposalId}`);
  revalidatePath(`/`);
  revalidatePath(`/analytics`);
}
