export function analyzeProposal(text, jobTitle = "", jobDescription = "") {
  if (!text) return null;

  const words = text.trim().split(/\s+/);
  const sentences = text.split(/[.!?]+/).filter(Boolean);

  const wordCount = words.length;
  const sentenceCount = sentences.length;
  const avgSentenceLength = sentenceCount ? wordCount / sentenceCount : 0;

  // Readability (simplified Flesch proxy)
  const readabilityScore = 206.835 - 1.015 * avgSentenceLength;

  // Hook score (first 200 characters)
  const hook = text.slice(0, 200).toLowerCase();
  const strongHooks = [
    "i built",
    "i have",
    "recently",
    "similar project",
    "exactly",
  ];
  const hookScore = strongHooks.reduce(
    (acc, phrase) => (hook.includes(phrase) ? acc + 1 : acc),
    0,
  );

  // Personalization
  const jobWords = jobTitle.toLowerCase().split(/\s+/);
  let personalizationHits = 0;
  jobWords.forEach((w) => {
    if (text.toLowerCase().includes(w)) personalizationHits++;
  });

  const personalizationScore = jobWords.length
    ? personalizationHits / jobWords.length
    : 0;

  // Technical density
  const techTerms = ["api", "react", "next.js", "shopify", "node", "database"];
  const techHits = techTerms.filter((t) =>
    text.toLowerCase().includes(t),
  ).length;
  const technicalDensity = techHits / wordCount;

  // Confidence score
  const assertive = ["will", "deliver", "guarantee", "confident", "solve"];
  const weak = ["maybe", "try", "hope", "possibly"];
  let confidenceScore = 0;
  assertive.forEach((w) => {
    if (text.toLowerCase().includes(w)) confidenceScore += 1;
  });
  weak.forEach((w) => {
    if (text.toLowerCase().includes(w)) confidenceScore -= 1;
  });

  // Spam score (generic phrases)
  const generic = [
    "dear hiring manager",
    "best regards",
    "i am very interested",
  ];
  const spamScore = generic.reduce(
    (acc, phrase) => (text.toLowerCase().includes(phrase) ? acc + 1 : acc),
    0,
  );

  return {
    wordCount,
    sentenceCount,
    avgSentenceLength,
    readabilityScore,
    hookScore,
    personalizationScore,
    technicalDensity,
    confidenceScore,
    spamScore,
  };
}
