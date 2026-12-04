import AdminLayout from "../../../components/AdminLayout";
import ArticleForm from "../../../components/admin/ArticleForm";
import { getSessionFromReq } from "../../../lib/auth";

export async function getServerSideProps({ req }) {
  const session = getSessionFromReq(req);
  if (!session) return { redirect: { destination: "/admin/login", permanent: false } };
  if (session.role !== "TEAM_MEMBER") return { redirect: { destination: "/admin/articles/new", permanent: false } };
  return { props: {} };
}

export default function NewSubmission() {
  return (
    <AdminLayout title="Submit an Article" role="TEAM_MEMBER">
      <ArticleForm isNew isAdmin={false} article={{}} />
    </AdminLayout>
  );
}
