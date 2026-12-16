import { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { User, Zap, Briefcase, Layout, Mail, Menu, X, Home } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import VengeanceButton from "./VengeanceButton";

import { usePortfolio } from "../context/PortfolioContext";

const NavLink = ({ href, icon: Icon, label, isActive, onClick }) => (
  <Link
    to={href === "projects" ? "/projects" : `/#${href}`}
    onClick={onClick}
    aria-current={isActive ? "page" : undefined}
    className={`group flex items-center gap-1.5 text-sm font-medium transition-colors whitespace-nowrap ${isActive ? "text-[#0A84FF]" : "text-[#8B949E] hover:text-white"}`}
  >
    <Icon className="w-4 h-4 opacity-70 group-hover:opacity-100 transition-opacity" />
    <span>{label}</span>
  </Link>
);

export default function Navbar() {
  const { site, personalInfo } = usePortfolio();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [active, setActive] = useState("");
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const items = [
    { label: site.navigation.home, href: "hero", icon: Home },
    { label: site.navigation.about, href: "about", icon: User },
    { label: site.navigation.skills, href: "skills", icon: Zap },
    { label: site.navigation.experience, href: "experience", icon: Briefcase },
    { label: site.navigation.projects, href: "projects", icon: Layout },
    { label: site.navigation.contact, href: "contact", icon: Mail }
  ].filter(item=>item.href === "hero" || item.href === "projects" || site.visibility[item.href]);

  useEffect(() => {
    if (pathname !== "/") return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setActive(e.target.id);
        });
      },
      { threshold: 0.15, rootMargin: "-80px 0px -40% 0px" }
    );
    items.forEach((l) => {
      const el = document.getElementById(l.href);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [pathname, site.visibility]);

  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [pathname]);

  const isItemActive = (id) => pathname.startsWith("/projects") ? id === "projects" : pathname === "/" && (active === id || (active === "" && id === "hero"));

  function scrollToSection(id) {
    setIsMobileMenuOpen(false);
    if (pathname !== "/") {
      navigate(`/#${id}`);
      return;
    }
    setTimeout(() => {
      if (id === "hero") {
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      const el = document.getElementById(id);
      if (!el) return;
      const top = el.getBoundingClientRect().top + window.pageYOffset - 80;
      window.scrollTo({ top, behavior: "smooth" });
    }, 150);
  }

  return (
    <>
      <header
        className="fixed top-0 inset-x-0 z-[100] h-16 flex px-0"
        style={{ filter: "drop-shadow(0px 4px 15px rgba(10, 132, 255, 0.4))" }}
      >

        {/* Left Side Bar - Flexible width */}
        <div className="flex-1 h-10 bg-[#050505] z-20 relative min-w-0">
          <svg className="absolute inset-0 w-full h-full" preserveAspectRatio="none">
            <line x1="0" y1="39.5" x2="100%" y2="39.5" stroke="currentColor" strokeOpacity={0.4} strokeWidth={1} className="text-[#0A84FF]" />
            <line x1="0" y1="36.5" x2="100%" y2="36.5" stroke="currentColor" strokeOpacity={0.4} strokeWidth={1} className="text-[#0A84FF]" />
          </svg>
        </div>

        {/* Responsive Notch Container - 3 Slices */}
        <div className="flex h-16 relative z-10 shrink-0 -ml-px">

          {/* Left Slice (Corner) */}
          <div className="w-[50px] h-full relative shrink-0">
            {/* Glass Background */}
            <div className="absolute inset-0 bg-[#050505]" style={{ clipPath: "path('M0 0 H50 V64 C25 64 25 40 0 40 Z')" }} />
            {/* Outlines */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 50 64">
              <path d="M0 39.5 C25 39.5 25 63.5 50 63.5" fill="none" stroke="currentColor" strokeOpacity={0.4} strokeWidth={1} className="text-[#0A84FF]" />
              <path d="M0 36.5 C25 36.5 25 60.5 50 60.5" fill="none" stroke="currentColor" strokeOpacity={0.4} strokeWidth={1} className="text-[#0A84FF]" />
            </svg>
          </div>

          {/* Center Slice (Flexible Content Area) */}
          <div className="flex-1 h-full relative min-w-0 -ml-px">
            {/* Background & Lines Layer */}
            <div className="absolute inset-0 bg-[#050505]">
              <svg className="absolute inset-0 w-full h-full pointer-events-none" preserveAspectRatio="none">
                <line x1="0" y1="63.5" x2="100%" y2="63.5" stroke="currentColor" strokeOpacity={0.4} strokeWidth={1} className="text-[#0A84FF]" />
                <line x1="0" y1="60.5" x2="100%" y2="60.5" stroke="currentColor" strokeOpacity={0.4} strokeWidth={1} className="text-[#0A84FF]" />
              </svg>
            </div>

            {/* Content Layer */}
            <div className="relative w-full h-full flex items-end justify-between gap-4 lg:gap-12 pb-2 px-4 md:px-8">

              {/* Logo (Left) */}
              <div className="flex justify-start shrink-0 mb-1">
                <button
                  onClick={() => scrollToSection("hero")}
                  className="bg-transparent border-none cursor-pointer flex-shrink-0 relative group"
                >
                  <span className="text-lg sm:text-2xl font-black tracking-tight text-white group-hover:opacity-80 transition-opacity">
                    {site.brand}<span className="text-[#0A84FF]">.</span>
                  </span>
                </button>
              </div>

              {/* Desktop Center Nav Links */}
              <nav className="hidden xl:flex gap-5 items-center justify-center shrink-0 mb-1">
                {items.map(item => (
                  <NavLink key={item.href} {...item} isActive={isItemActive(item.href)} onClick={() => { setIsMobileMenuOpen(false); if (pathname === "/" && item.href !== "projects") scrollToSection(item.href); }} />
                ))}
              </nav>

              {/* Desktop Right Actions & Mobile Menu */}
              <div className="flex items-center gap-4 shrink-0 mb-1">
                <div className="hidden xl:block">
                  <VengeanceButton {...(site.visibility.contact ? { onClick: () => scrollToSection("contact") } : { href: "mailto:" + personalInfo.email })} size="sm">
                    {site.navigation.hire}
                  </VengeanceButton>
                </div>
                {/* Mobile Menu Button */}
                <button
                  className="xl:hidden p-2 text-[#8B949E] hover:text-white transition-colors bg-transparent border-none cursor-pointer"
                  onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                  aria-label="Toggle menu"
                  aria-expanded={isMobileMenuOpen}
                  aria-controls="mobile-navigation"
                >
                  {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
                </button>
              </div>

            </div>
          </div>

          {/* Right Slice (Corner) */}
          <div className="w-[50px] h-full relative shrink-0 -ml-px">
            {/* Glass Background */}
            <div className="absolute inset-0 bg-[#050505]" style={{ clipPath: "path('M0 0 H50 V40 C25 40 25 64 0 64 Z')" }} />
            {/* Outlines */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 50 64">
              <path d="M0 63.5 C25 63.5 25 39.5 50 39.5" fill="none" stroke="currentColor" strokeOpacity={0.4} strokeWidth={1} className="text-[#0A84FF]" />
              <path d="M0 60.5 C25 60.5 25 36.5 50 36.5" fill="none" stroke="currentColor" strokeOpacity={0.4} strokeWidth={1} className="text-[#0A84FF]" />
            </svg>
          </div>

        </div>

        {/* Right Side Bar - Flexible width */}
        <div className="flex-1 h-10 bg-[#050505] z-20 relative min-w-0 -ml-px">
          <svg className="absolute inset-0 w-full h-full" preserveAspectRatio="none">
            <line x1="0" y1="39.5" x2="100%" y2="39.5" stroke="currentColor" strokeOpacity={0.4} strokeWidth={1} className="text-[#0A84FF]" />
            <line x1="0" y1="36.5" x2="100%" y2="36.5" stroke="currentColor" strokeOpacity={0.4} strokeWidth={1} className="text-[#0A84FF]" />
          </svg>
        </div>

      </header>

      {/* Mobile Menu Overlay */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.2 }}
            id="mobile-navigation"
            className="fixed inset-0 top-[64px] z-[90] bg-[#050505]/95 backdrop-blur-xl p-6 xl:hidden h-[calc(100vh-64px)] overflow-y-auto"
          >
            <nav className="flex flex-col gap-3">
              {/* Combine all items */}
              {items.map(item => {
                const isActive = isItemActive(item.href);
                return (
                  <Link
                    key={item.href}
                    to={item.href === "projects" ? "/projects" : `/#${item.href}`}
                    aria-current={isActive ? "page" : undefined}
                    className={`flex items-center gap-4 p-4 rounded-xl transition-colors ${isActive ? "bg-[#0A84FF]/10 text-[#0A84FF] border border-[#0A84FF]/20" : "text-[#8B949E] hover:text-white hover:bg-[#21262D] border border-transparent"}`}
                    onClick={() => { setIsMobileMenuOpen(false); if (pathname === "/" && item.href !== "projects") scrollToSection(item.href); }}
                  >
                    <item.icon className="w-6 h-6 opacity-80" />
                    <span className="font-semibold text-lg">{item.label}</span>
                  </Link>
                );
              })}
              
              <div className="h-px bg-[#30363D]/60 my-4" />
              
              <div className="flex justify-center mt-2">
                <VengeanceButton {...(site.visibility.contact ? { onClick: () => scrollToSection("contact") } : { href: "mailto:" + personalInfo.email })}>
                  {site.navigation.hire}
                </VengeanceButton>
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
