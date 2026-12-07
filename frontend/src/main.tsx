import { Component, Suspense, lazy, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Link, Route, Routes } from "react-router-dom";
import "./styles/fonts.css";
import "@fontsource/instrument-serif/latin-400-italic.css";
import "./styles/base.css";
import "./styles/public.css";
import Layout from "./app/Layout";
import Metadata from "./app/Metadata";
import Home from "./pages/Home";
import { Toasts, Loading } from "./components/Feedback";
const Lessons = lazy(() => import("./pages/Lessons"));
const LessonDetail = lazy(() => import("./pages/LessonDetail"));
const Challenges = lazy(() => import("./pages/Challenges"));
const Play = lazy(() => import("./features/challenges/Play"));
const Events = lazy(() => import("./pages/Events"));
const EventDetail = lazy(() => import("./pages/EventDetail"));
const About = lazy(() => import("./pages/About"));
const Prayer = lazy(() => import("./pages/Prayer"));
const Questions = lazy(() => import("./pages/Questions"));
const SignIn = lazy(() => import("./features/staff/SignIn"));
const Legal = lazy(() => import("./pages/Legal"));
const Workspace = lazy(() => import("./features/staff/Workspace"));
function NotFound() {
  return (
    <section className="wrap pad">
      <h1>Page not found</h1>
      <p>This page may have moved or is no longer published.</p>
      <Link className="btn" to="/">
        Go home
      </Link>
    </section>
  );
}
class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <main className="wrap pad">
        <h1>This page couldn’t open</h1>
        <button className="btn" onClick={() => location.reload()}>
          Reload page
        </button>
      </main>
    ) : (
      this.props.children
    );
  }
}
createRoot(document.getElementById("root")!).render(
  <Boundary>
    <BrowserRouter>
      <Toasts>
        <Metadata />
        <Suspense fallback={<Loading />}>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<Home />} />
              <Route path="lessons" element={<Lessons />} />
              <Route path="lessons/:id" element={<LessonDetail />} />
              <Route path="challenges" element={<Challenges />} />
              <Route path="challenges/:id" element={<Play />} />
              <Route path="events" element={<Events />} />
              <Route path="events/:id" element={<EventDetail />} />
              <Route path="about" element={<About />} />
              <Route path="prayer" element={<Prayer />} />
              <Route path="questions" element={<Questions />} />
              <Route path="privacy" element={<Legal page="privacy" />} />
              <Route path="terms" element={<Legal page="terms" />} />
              <Route path="staff" element={<SignIn />} />
              <Route path="*" element={<NotFound />} />
            </Route>
            <Route path="/admin/*" element={<Workspace role="ADMIN" />} />
            <Route path="/teacher/*" element={<Workspace role="TEACHER" />} />
          </Routes>
        </Suspense>
      </Toasts>
    </BrowserRouter>
  </Boundary>,
);
