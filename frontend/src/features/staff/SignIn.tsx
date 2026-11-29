import { useRef, useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { LockKeyhole } from "lucide-react";
import { useToast, Problem } from "../../components/Feedback";
import { request, clearData } from "../../services/api";
import { useData } from "../../hooks/useData";
import { baseFor } from "./common";
import type { Account } from "../../types";
export default function SignIn() {
  const navigate = useNavigate(),
    say = useToast();
  const [busy, setBusy] = useState(false),
    [error, setError] = useState<Error | null>(null);
  const lock = useRef(false);
  const { data } = useData<Account | null>("/auth/status");
  useEffect(() => {
    if (data) navigate(baseFor(data.role), { replace: true });
  }, [data, navigate]);
  return (
    <div className="wrap pad sign-in">
      <form
        className="form-card"
        onSubmit={async (e) => {
          e.preventDefault();
          if (lock.current) return;
          lock.current = true;
          const fd = new FormData(e.currentTarget);
          setBusy(true);
          setError(null);
          try {
            const user = await request<Account>("/auth/login", "POST", {
              username: fd.get("username"),
              password: fd.get("password"),
            });
            clearData();
            say("You’re signed in.");
            navigate(baseFor(user.role), { replace: true });
          } catch (err) {
            setError(err as Error);
          } finally {
            setBusy(false);
            lock.current = false;
          }
        }}
      >
        <div className="eyebrow">
          <LockKeyhole size={16} />
          Staff workspace
        </div>
        <h1>Staff sign in</h1>
        <p>Use the account supplied by your Sunday School administrator.</p>
        <fieldset disabled={busy}>
          <label className="field">
            Username
            <input
              required
              name="username"
              autoComplete="username"
              maxLength={64}
            />
          </label>
          <label className="field">
            Password
            <input
              required
              name="password"
              type="password"
              autoComplete="current-password"
              maxLength={128}
            />
          </label>
          {error && <Problem error={error} />}
          <button className="btn" disabled={busy}>
            {busy ? "Signing in…" : "Sign in"}
          </button>
        </fieldset>
      </form>
    </div>
  );
}
