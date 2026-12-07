import { useEffect, useRef, useState } from "react";
import { DeveloperCredit } from "../components/DeveloperCredit";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import {
  ChevronDown,
  Heart,
  LogIn,
  Menu,
  MessageCircle,
  X,
} from "lucide-react";
import { Logo, Location } from "../components/Elements";
const routes = [
  ["/", "Home"],
  ["/lessons", "Lessons"],
  ["/challenges", "Challenges"],
  ["/events", "Events"],
  ["/about", "About"],
];
export default function Layout() {
  const [mobile, setMobile] = useState(false);
  const [connect, setConnect] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const loc = useLocation();
  useEffect(() => {
    setMobile(false);
    setConnect(false);
  }, [loc.pathname, loc.search]);
  useEffect(() => {
    const close = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setConnect(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (connect) ref.current?.querySelector("button")?.focus();
        setConnect(false);
        setMobile(false);
      }
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [connect]);
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <header className="masthead">
        <div className="wrap bar">
          <Logo />
          <button
            className="menu-toggle icon-btn"
            aria-controls="main-nav"
            aria-expanded={mobile}
            aria-label={mobile ? "Close navigation" : "Open navigation"}
            onClick={() => setMobile(!mobile)}
          >
            {mobile ? <X /> : <Menu />}
          </button>
          <nav
            id="main-nav"
            className={"main-nav " + (mobile ? "is-open" : "")}
            aria-label="Main navigation"
          >
            {routes.map(([to, name]) => (
              <NavLink to={to} end={to === "/"} key={to}>
                {name}
              </NavLink>
            ))}
            <div className="dropdown" ref={ref}>
              <button
                aria-expanded={connect}
                aria-controls="connect-menu"
                className={
                  "nav-link " +
                  (["/prayer", "/questions"].includes(loc.pathname)
                    ? "active"
                    : "")
                }
                onClick={() => setConnect(!connect)}
              >
                Connect <ChevronDown size={15} />
              </button>
              {connect && (
                <div className="dropdown-panel" id="connect-menu">
                  <Link to="/prayer">
                    <Heart size={17} />
                    Prayer Corner
                  </Link>
                  <Link to="/questions">
                    <MessageCircle size={17} />
                    Bible Q&amp;A
                  </Link>
                </div>
              )}
            </div>
            <Link to="/staff" className="staff-link">
              <LogIn size={16} />
              Staff sign in
            </Link>
          </nav>
        </div>
      </header>
      <main id="main" tabIndex={-1}>
        <Outlet />
      </main>
      <footer className="footer">
        <div className="wrap foot-grid">
          <div>
            <Logo />
            <Location />
          </div>
          <div>
            <strong>Explore</strong>
            <Link to="/lessons">Weekly lessons</Link>
            <Link to="/challenges">Memory challenges</Link>
            <Link to="/events">Events &amp; gallery</Link>
          </div>
          <div>
            <strong>Our community</strong>
            <Link to="/about">About &amp; teachers</Link>
            <Link to="/prayer">Prayer Corner</Link>
            <Link to="/questions">Bible Q&amp;A</Link>
            <a href="mailto:saugasundayschool@gmail.com">saugasundayschool@gmail.com</a>
          </div>
          <div>
            <strong>Staff</strong>
            <Link to="/staff">Staff sign in</Link>
          </div>
        </div>
        <div className="wrap foot-note">
          <span>Mississauga Assembly Sunday School</span>
          <span><Link to="/privacy">Privacy policy</Link> · <Link to="/terms">Terms of use</Link></span>
          <DeveloperCredit />
        </div>
      </footer>
    </>
  );
}
