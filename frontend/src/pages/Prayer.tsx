import { LockKeyhole } from "lucide-react";
import { PageHead } from "../components/Elements";
import VisitorForm from "../features/forms/VisitorForm";
export default function Prayer() {
  return (
    <>
      <PageHead label="Care & community" title="Prayer Corner" tone="peach">
        You can ask for prayer here, with or without your name.
      </PageHead>
      <div className="wrap pad form-layout">
        <VisitorForm prayer />
        <aside className="note-block sage">
          <LockKeyhole />
          <h2>How we handle requests</h2>
          <p>
            Your request goes to authorized administrators. It is private and
            never appears on the website.
          </p>
          <p>
            Choose anonymous submission to leave out your name and email. Please
            share only what the team needs to know.
          </p>
          <p className="hint">
            Authorized administrators can review your request, update its status and delete it after follow-up.
          </p>
        </aside>
      </div>
    </>
  );
}
