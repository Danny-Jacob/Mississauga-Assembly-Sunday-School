import { useEffect, useState, lazy, Suspense } from "react";
import {
  Link,
  NavLink,
  Navigate,
  useNavigate,
  useParams,
} from "react-router-dom";
import {
  BookOpen,
  CalendarDays,
  Heart,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Puzzle,
  Settings,
  Users,
  UserRound,
  X,
} from "lucide-react";
import { Logo } from "../../components/Elements";
import { DeveloperCredit } from "../../components/DeveloperCredit";
import { Loading, Problem, useToast } from "../../components/Feedback";
import { useData } from "../../hooks/useData";
import { ApiError, request, clearData } from "../../services/api";
import { baseFor, collections } from "./common";
import Overview from "./Overview";
import Library from "./Library";
import type { Account, Role, Kind } from "../../types";
import "../../styles/staff.css";
const Editor = lazy(() => import("./Editor"));
const Inbox = lazy(() => import("./Inbox"));
const Accounts = lazy(() => import("./Accounts"));
const SiteSettings = lazy(() => import("./Settings"));
const links = [
  ["", "Overview", LayoutDashboard],
  ["lessons", "Lessons", BookOpen],
  ["challenges", "Challenges", Puzzle],
  ["events", "Events & galleries", CalendarDays],
  ["teachers", "Teacher profiles", Users],
  ["faqs", "FAQs", HelpCircle],
  ["questions", "Question moderation", MessageSquare],
  ["prayers", "Prayer requests", Heart],
  ["accounts", "Staff accounts", UserRound],
  ["settings", "Site settings", Settings],
] as const;
export default function Workspace({ role }: { role: Role }) {
  const {
    data: user,
    error,
    loading,
    reload,
  } = useData<Account>("/auth/session");
  const { "*": rest = "" } = useParams();
  const [section = "", id = "", action = ""] = rest.split("/");
  const nav = useNavigate(),
    say = useToast();
  const [menu, setMenu] = useState(false);
  const [out, setOut] = useState(false);
  const base = baseFor(role);
  useEffect(() => {
    setMenu(false);
  }, [rest]);
  useEffect(() => {
    const expired = () => {
      clearData();
      say("Your session has expired. Please sign in again.", "warning");
      nav("/staff", { replace: true });
    };
    window.addEventListener("staff-session-expired", expired);
    return () => window.removeEventListener("staff-session-expired", expired);
  }, [nav, say]);
  if (loading) return <Loading />;
  if (error)
    return (error as ApiError).status === 401 ? (
      <Navigate to="/staff" replace />
    ) : (
      <Problem error={error} retry={reload} />
    );
  if (!user) return null;
  if (user.role !== role) return <Navigate to={baseFor(user.role)} replace />;
  const available = role === "ADMIN" ? links : links.slice(0, 3);
  const segments = rest.replace(/\/+$/, "").split("/");
  const validPath = segments.length === 1 || (Object.hasOwn(collections, section) && !!id && (segments.length === 2 || (segments.length === 3 && action === "copy" && id !== "new")));
  const permitted = validPath && available.some(([key]) => key === section);
  return (
    <div className="workspace">
      <a className="skip" href="#main">
        Skip to workspace
      </a>
      <header className="staff-bar">
        <Logo />
        <div className="row">
          <span className="identity">
            {user.username} · {role === "ADMIN" ? "Administrator" : "Teacher"}
          </span>
          <button
            disabled={out}
            className="btn quiet small"
            onClick={async () => {
              if (out) return;
              setOut(true);
              try {
                await request("/auth/logout", "POST", {});
                clearData();
                nav("/staff", { replace: true });
              } catch (e) {
                say((e as Error).message, "error");
                setOut(false);
              }
            }}
          >
            <LogOut size={15} />
            {out ? "Signing out…" : "Sign out"}
          </button>
          <button
            className="icon-btn staff-menu"
            aria-expanded={menu}
            aria-label="Workspace navigation"
            onClick={() => setMenu(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>
        </div>
      </header>
      <div className="workspace-body">
        <aside className={"sidebar " + (menu ? "opened" : "")}>
          <div className="eyebrow">
            {role === "ADMIN" ? "Administration" : "Teaching team"}
          </div>
          <nav aria-label="Staff navigation">
            {available.map(([key, label, Icon]) => (
              <NavLink key={key} end={!key} to={base + (key ? "/" + key : "")}>
                <Icon size={18} />
                {label}
              </NavLink>
            ))}
          </nav>
          <Link className="link" to="/">
            View public site
          </Link>
        </aside>
        <main id="main" tabIndex={-1} className="workspace-main">
          <Suspense fallback={<Loading />}>
            {!permitted ? (
              <>
                <h1>Page unavailable</h1>
                <Link to={base}>Return to overview</Link>
              </>
            ) : !section ? (
              <Overview base={base} />
            ) : section in collections ? (
              id ? (
                <Editor
                  key={rest}
                  kind={section as Kind}
                  id={id}
                  copy={action === "copy"}
                  user={user}
                />
              ) : (
                <Library key={section} kind={section as Kind} user={user} />
              )
            ) : section === "accounts" ? (
              <Accounts currentId={user.id} />
            ) : section === "settings" ? (
              <SiteSettings />
            ) : (
              <Inbox key={section} kind={section as "prayers" | "questions"} />
            )}
          </Suspense>
          <footer className="staff-footer">
            <DeveloperCredit />
          </footer>
        </main>
      </div>
    </div>
  );
}
