import AdminLayout from "../../../components/AdminLayout";
import { getSessionFromReq } from "../../../lib/auth";
import { db } from "../../../lib/db";

export async function getServerSideProps({ req }) {
  const session = getSessionFromReq(req);
  if (!session) return { redirect: { destination: "/admin/login", permanent: false } };
  if (session.role !== "TEAM_MEMBER") return { redirect: { destination: "/admin/articles", permanent: false } };

  const { data } = await db("articles")
    .select("*")
    .eq("submittedByTeamMemberId", session.teamMemberId)
    .order("createdAt", { ascending: false });

  return { props: { articles: data || [] } };
}

export default function MySubmissions({ articles }) {
  return (
    <AdminLayout title="My Submissions" role="TEAM_MEMBER">
      <p style={{ marginBottom: "20px" }}>
        <a href="/admin/submit/new" style={{ background: "#7a1f2b", color: "#fff", padding: "8px 16px", borderRadius: "4px", textDecoration: "none" }}>
          + Submit New Article
        </a>
      </p>

      {articles.length ? (
        <table style={{ width: "100%", borderCollapse: "collapse", background: "#fff" }}>
          <thead>
            <tr style={{ textAlign: "left", borderBottom: "2px solid #eee" }}>
              <th style={{ padding: "10px" }}>Title</th>
              <th style={{ padding: "10px" }}>Status</th>
              <th style={{ padding: "10px" }}></th>
            </tr>
          </thead>
          <tbody>
            {articles.map((a) => (
              <tr key={a.id} style={{ borderBottom: "1px solid #eee" }}>
                <td style={{ padding: "10px" }}>{a.title}</td>
                <td style={{ padding: "10px" }}>
                  {a.published ? (
                    <span style={{ color: "#166534" }}>Published</span>
                  ) : (
                    <span style={{ color: "#9a6a12" }}>Pending review</span>
                  )}
                </td>
                <td style={{ padding: "10px", textAlign: "right" }}>
                  {!a.published ? <a href={`/admin/submit/${a.id}`}>Edit</a> : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p style={{ color: "#666" }}>You haven&rsquo;t submitted anything yet.</p>
      )}
    </AdminLayout>
  );
}
