import type { Metadata } from "next";
import { ManagePage } from "@/components/manage-page";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Contact messages | PunjabSkillUp",
  robots: { index: false, follow: false },
};

export default async function ManageContactMessagesPage() {
  await requireAdmin();
  const admin = createAdminClient();
  const { data: messages, error } = await admin
    .from("contact_messages")
    .select("id,name,email,message,created_at")
    .order("created_at", { ascending: false })
    .limit(250);

  if (error) {
    console.error("Admin contact message list load failed.", error.message);
    return (
      <ManagePage>
        <header className="manage-heading">
          <span className="manage-eyebrow">ADMINISTRATION</span>
          <h1>Contact messages</h1>
        </header>
        <p className="manage-message" role="alert">
          Contact messages are unavailable. Check that the contact message database migration has been applied, then refresh.
        </p>
      </ManagePage>
    );
  }

  return (
    <ManagePage>
      <header className="manage-heading">
        <span className="manage-eyebrow">ADMINISTRATION</span>
        <h1>Contact messages</h1>
        <p>Messages sent through the public contact form.</p>
      </header>

      {messages?.length ? (
        <div className="manage-table-wrap">
          <table className="manage-table contact-message-admin-table">
            <thead>
              <tr>
                <th scope="col">Sender</th>
                <th scope="col">Message</th>
                <th scope="col">Received</th>
              </tr>
            </thead>
            <tbody>
              {messages.map((message) => (
                <tr key={message.id}>
                  <th scope="row">
                    <span>{message.name}</span>
                    <a className="manage-table-subtext" href={`mailto:${message.email}`}>{message.email}</a>
                  </th>
                  <td className="contact-message-body">{message.message}</td>
                  <td>
                    {new Intl.DateTimeFormat("en-IN", {
                      dateStyle: "medium",
                      timeStyle: "short",
                      timeZone: "Asia/Kolkata",
                    }).format(new Date(message.created_at))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="manage-empty">
          <h2>No contact messages yet</h2>
          <p>New messages from the contact form will appear here.</p>
        </div>
      )}
    </ManagePage>
  );
}
