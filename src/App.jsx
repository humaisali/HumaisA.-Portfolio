import { lazy, Suspense, useEffect, useState } from "react";
import { BrowserRouter, Routes, Route, Outlet, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import { AuthProvider } from "./admin/context/AuthContext";
import AdminRouter from "./admin/AdminRouter";
import Particles from "./components/Particles";
import Navbar from "./components/Navbar";
import StatsStrip from "./components/StatsStrip";
import Hero from "./components/Hero";
import About from "./components/About";
import Skills from "./components/Skills";
import Experience from "./components/Experience";
import Certifications from "./components/Certifications";
import Projects from "./components/Projects";
import Contact from "./components/Contact";
import Footer from "./components/Footer";
import PortfolioChatBot from "./components/PortfolioChatBot";
import KineticTextLoader from "./components/KineticTextLoader";
import AllProjects from "./pages/AllProjects";
import ProjectNotFound from "./pages/ProjectNotFound";
import { PortfolioProvider, usePortfolio } from "./context/PortfolioContext";
import "./projects.css";

const PORTFOLIO_LOADING_MS = 3000;
const ProjectDetails = lazy(() => import("./pages/ProjectDetails"));

function PublicRouteEffects() {
  const {projects, personalInfo, site, ready} = usePortfolio();
  const { pathname, hash } = useLocation();

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const section = hash ? document.getElementById(hash.slice(1)) : null;
      if (section) section.scrollIntoView({ behavior: "instant", block: "start" });
      else window.scrollTo({ top: 0, behavior: "instant" });
    });
    return () => cancelAnimationFrame(frame);
  }, [pathname, hash, ready]);

  useEffect(() => {
    const pagePath = pathname.replace(/\/+$/, "") || "/";
    const project = projects.find(item => pagePath === `/projects/${item.slug}`);
    const title = project ? `${project.title} | ${personalInfo.name}` : pagePath === "/projects" ? `All Projects | ${personalInfo.name}` : site.seoTitle;
    const description = project?.description || site.seoDescription;
    const originalTitle = document.title;
    document.title = title;
    const metadata = {
      'meta[name="description"]': description,
      'meta[name="author"]': personalInfo.name,
      'meta[property="og:title"]': title,
      'meta[property="og:description"]': description,
      'meta[property="og:image"]': new URL(project?.image || site.socialPreviewImage || '/og-image.png', location.origin).href,
      'meta[name="twitter:title"]': title,
      'meta[name="twitter:description"]': description,
      'meta[name="twitter:image"]': new URL(project?.image || site.socialPreviewImage || '/og-image.png', location.origin).href,
    };
    const previous = Object.entries(metadata).flatMap(([selector, content]) => {
      const element = document.querySelector(selector);
      if (!element) return [];
      const oldValue = element.content;
      element.content = content;
      return [[element, oldValue]];
    });
    return () => {
      document.title = originalTitle;
      previous.forEach(([element, content]) => { element.content = content; });
    };
  }, [pathname, projects, personalInfo.name, site.seoTitle, site.seoDescription, site.socialPreviewImage]);
  return null;
}

function PublicLayout() {
  const {site} = usePortfolio();
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const timeout = window.setTimeout(() => setLoading(false), PORTFOLIO_LOADING_MS);
    return () => window.clearTimeout(timeout);
  }, []);
  if (loading) return <KineticTextLoader />;
  return (
    <div className="noise bg-[#050709] min-h-screen relative overflow-x-clip">
      {site.visibility.particles && <Particles />}
      <div className="relative z-10">
        <Navbar />
        <Suspense fallback={<div role="status" className="min-h-screen px-6 pt-40 text-center text-[#70bdff]">Loading project details…</div>}>
          <PublicRouteEffects />
          <Outlet />
        </Suspense>
        <Footer />
      </div>
      {site.visibility.chatbot && <PortfolioChatBot />}
    </div>
  );
}

function Portfolio() {
  const {site} = usePortfolio();
  return (
    <motion.main id="main-content" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5 }}>
      <Hero />
      {site.visibility.stats && <StatsStrip />}
      {site.visibility.about && <About />}
      {site.visibility.skills && <Skills />}
      {site.visibility.experience && <Experience />}
      {site.visibility.certifications && <Certifications />}
      {site.visibility.projects && <Projects />}
      {site.visibility.contact && <Contact />}
    </motion.main>
  );
}

export default function App() {
  return (
    <PortfolioProvider><AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route path="/" element={<Portfolio />} />
            <Route path="/projects" element={<AllProjects />} />
            <Route path="/projects/:slug" element={<ProjectDetails />} />
            <Route path="*" element={<ProjectNotFound />} />
          </Route>
          <Route path="/admin/*" element={<AdminRouter />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider></PortfolioProvider>
  );
}
