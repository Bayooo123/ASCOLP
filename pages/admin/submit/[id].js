import AdminLayout from "../../../components/AdminLayout";
import ArticleForm from "../../../components/admin/ArticleForm";
import { getSessionFromReq } from "../../../lib/auth";
import { db } from "../../../lib/db";

export async function getServerSideProps({ req, params }) {
  const session = getSessionFromReq(req);
  if (!session) return { redirect: { destination: "/admin/login", permanent: false } };
  if (session.role !== "TEAM_MEMBER") return { redirect: { destination: "/admin/articles", permanent: false } };

  const { data: article } = await db("articles").select("*").eq("id", params.id).maybeSingle();
  if (!article) return { notFound: true };

  const isOwner = article.submittedByTeamMemberId === session.teamMemberId;
  if (!isOwner || article.published) return { redirect: { destination: "/admin/submit", permanent: false } };

  return { props: { article } };
}

export default function EditSubmission({ article }) {
  return (
    <AdminLayout title={`Edit: ${article.title}`} role="TEAM_MEMBER">
      <ArticleForm article={article} isAdmin={false} redirectTo="/admin/submit" />
    </AdminLayout>
  );
}
