import { db } from "../../../lib/db";
import { getSessionFromReq } from "../../../lib/auth";
import { sanitizeArticleInput, sanitizeTeamArticleSubmission } from "../../../lib/articleFields";

export default async function handler(req, res) {
  const session = getSessionFromReq(req);
  if (!session) return res.status(403).json({ error: "Forbidden" });

  const { id } = req.query;
  const isAdmin = session.role === "ADMIN";

  const { data: article } = await db("articles").select("*").eq("id", id).maybeSingle();
  if (!article) return res.status(404).json({ error: "Not found" });

  // A team member may only touch their own submission, and only before an
  // admin has published it — once published, it's the admin's to manage.
  const isOwner = session.role === "TEAM_MEMBER" && article.submittedByTeamMemberId === session.teamMemberId;
  const canEditAsOwner = isOwner && !article.published;
  if (!isAdmin && !canEditAsOwner) return res.status(403).json({ error: "Forbidden" });

  if (req.method === "GET") {
    return res.status(200).json(article);
  }

  if (req.method === "PUT") {
    const updateData = isAdmin ? sanitizeArticleInput(req.body || {}) : sanitizeTeamArticleSubmission(req.body || {});
    const { data: updated, error } = await db("articles").update(updateData).eq("id", id).select().single();
    if (error) {
      if (error.code === "23505") return res.status(409).json({ error: "That slug is already in use" });
      return res.status(500).json({ error: "Failed to update article" });
    }
    return res.status(200).json(updated);
  }

  if (req.method === "DELETE") {
    await db("articles").delete().eq("id", id);
    return res.status(204).end();
  }

  res.setHeader("Allow", "GET, PUT, DELETE");
  return res.status(405).json({ error: "Method not allowed" });
}
