const ALLOWED_FIELDS = [
  "slug",
  "title",
  "type",
  "summary",
  "body",
  "fileUrl",
  "coverImageUrl",
  "externalUrl",
  "author",
  "published",
  "publishedAt",
  "submittedByTeamMemberId",
];

export function sanitizeArticleInput(data) {
  const out = {};
  for (const key of ALLOWED_FIELDS) {
    if (data[key] !== undefined) out[key] = data[key];
  }
  if (out.publishedAt) out.publishedAt = new Date(out.publishedAt);
  if (out.published && !out.publishedAt) out.publishedAt = new Date();
  return out;
}

// What a TEAM_MEMBER may set on their own submission: content only. They can
// never set published/publishedAt, author (the server fills that in from
// their own profile, so a submission can't be attributed to someone else),
// or submittedByTeamMemberId (the server sets that from the session).
const TEAM_SUBMISSION_FIELDS = ["slug", "title", "type", "summary", "body", "fileUrl", "coverImageUrl", "externalUrl"];

export function sanitizeTeamArticleSubmission(data) {
  const out = {};
  for (const key of TEAM_SUBMISSION_FIELDS) {
    if (data[key] !== undefined) out[key] = data[key];
  }
  return out;
}
