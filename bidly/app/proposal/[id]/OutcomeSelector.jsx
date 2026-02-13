"use client";

import { useTransition } from "react";
import { updateManualOutcome } from "./actions";

export default function OutcomeSelector({ proposalId, initialOutcome }) {
  const [isPending, startTransition] = useTransition();

  const handleChange = (e) => {
    startTransition(() => {
      updateManualOutcome(proposalId, e.target.value);
    });
  };

  return (
    <div className="flex items-center gap-3">
      <span className="text-xs font-medium text-gray-500 uppercase tracking-widest">
        Override Status:
      </span>
      <select
        disabled={isPending}
        value={initialOutcome || "DEFAULT"}
        onChange={handleChange}
        className={`bg-[#1A1A1A] text-sm border rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-colors cursor-pointer ${
          initialOutcome
            ? "border-emerald-500/50 text-emerald-400"
            : "border-gray-700 text-gray-300"
        } ${isPending ? "opacity-50 cursor-not-allowed" : ""}`}
      >
        <option value="DEFAULT">🤖 Auto-Detect</option>
        <option value="HIRED_ME">✅ I was hired</option>
        <option value="HIRED_OTHER">🛑 Someone else hired</option>
        <option value="CLOSED_NO_HIRE">🗑️ Closed (No hires)</option>
        <option value="CLOSED_NOT_ME">🗑️ Closed (Not me)</option>
      </select>
    </div>
  );
}
