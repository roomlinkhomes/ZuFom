import { useEffect, useRef, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "./firebase";
import {
  FaArrowRight,
  FaArrowLeft,
  FaPause,
  FaPlay,
  FaMobileAlt,
  FaGlobe,
  FaPoll,
  FaVideo,
  FaFlask,
  FaStar,
  FaClipboardList,
  FaBug,
  FaLaptop,
  FaComments,
} from "react-icons/fa";

import Register from "./pages/Register";
import Auth from "./pages/Auth";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Wallet from "./pages/Wallet";
import Orders from "./pages/Orders";
import VerifyEmail from "./pages/VerifyEmail";
import Profile from "./pages/Profile";
import ResetPassword from "./pages/ResetPassword";
import AppTesting from "./pages/AppTesting";
import WebsiteTesting from "./pages/WebsiteTesting";
import Surveys from "./pages/Surveys";
import Ugc from "./pages/Ugc";
import Reviews from "./pages/Reviews";
import LogoLoader from "./components/LogoLoader";
import CookieConsent from "./components/CookieConsent";
import ConsentTracking from "./components/ConsentTracking";

const AIRBNB_RED = "#FF385C";

const AUTH_PATHS = ["/auth", "/login", "/register", "/reset-password"];
const PRIVATE_PATHS = ["/dashboard", "/wallet", "/orders", "/profile", "/verify-email"];

const ROUTE_META = {
  "/": {
    title: "ZuFom — UGC, App & Website Testing, Surveys, Reviews & Side Income",
    description:
      "Order ratings & reviews, app testing, website testing, surveys, and UGC—or join as a student or worker to earn side money online.",
  },
  "/reviews": {
    title: "Ratings & Reviews Packages | ZuFom",
    description:
      "Order authentic Google Business, Play Store, and product reviews—or earn by leaving verified reviews on ZuFom.",
  },
  "/app-testing": {
    title: "App Testing & QA | ZuFom",
    description:
      "Get real Android and iOS testers to find bugs, or get paid to test apps on your phone.",
  },
  "/website-testing": {
    title: "Website Testing & Usability | ZuFom",
    description:
      "Test website UX, responsiveness, and checkout flows—or earn side income testing websites.",
  },
  "/surveys": {
    title: "Surveys & Market Research | ZuFom",
    description:
      "Collect real survey responses for your brand, or earn rewards completing paid online surveys.",
  },
  "/ugc": {
    title: "UGC & Creator Marketplace | ZuFom",
    description:
      "Hire creators for short-form UGC videos and demos—or earn as a student creator on ZuFom.",
  },
};

// Service icons shown at the top of the hero — each links to its page
const serviceIcons = [
  { name: "Reviews & Ratings", href: "/reviews", Icon: FaStar, color: "#F59E0B" },
  { name: "App Testing", href: "/app-testing", Icon: FaMobileAlt, color: "#FF385C" },
  { name: "Website Testing", href: "/website-testing", Icon: FaGlobe, color: "#3B82F6" },
  { name: "Surveys", href: "/surveys", Icon: FaPoll, color: "#8B5CF6" },
  { name: "UGC & Content", href: "/ugc", Icon: FaVideo, color: "#EC4899" },
  { name: "Bug Reports", href: "/app-testing", Icon: FaBug, color: "#EF4444" },
  { name: "Usability", href: "/website-testing", Icon: FaLaptop, color: "#10B981" },
  { name: "Feedback", href: "/surveys", Icon: FaComments, color: "#6366F1" },
  { name: "Research", href: "/surveys", Icon: FaClipboardList, color: "#0EA5E9" },
];

// Free photos under the Unsplash License: https://unsplash.com/license
const unsplash = (id, width = 900) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=70`;

const services = [
  {
    name: "App Testing",
    description: "Real people try your Android or iOS app and report what breaks.",
    href: "/app-testing",
    image: "photo-1608714783717-618b2de85e39", // Mohammadreza alidoost
    alt: "Hand holding a smartphone",
  },
  {
    name: "Website Testing",
    description: "Usability, speed and mobile layout, checked with structured feedback.",
    href: "/website-testing",
    image: "photo-1667056624790-f0e8e391c086", // Ben Maffin
    alt: "Hands typing on a laptop",
  },
  {
    name: "Surveys & Research",
    description: "Market research answers from the audience you choose.",
    href: "/surveys",
    image: "photo-1763547932627-2846b65cc025", // blue sky
    alt: "Woman using her phone at a cafe table",
  },
  {
    name: "UGC & Content",
    description: "Short product videos and demos made by student creators.",
    href: "/ugc",
    image: "photo-1764162051296-63c5cddf6ba6", // Detail .co
    alt: "Man filming himself with a phone on a tripod",
  },
  {
    name: "Reviews & Ratings",
    description: "Hear what people honestly think of your business, app or product.",
    href: "/reviews",
    image: "photo-1753351056236-9b5d333dcc40", // Vitaly Gariev
    alt: "Two friends looking at a phone together",
  },
];

const audiences = [
  {
    title: "Businesses & clients",
    description:
      "Top up your wallet and order reviews, app tests, website tests, surveys, or UGC with clear packages.",
  },
  {
    title: "Students & side-hustlers",
    description:
      "Earn flexible side income between lectures by testing apps, reviewing websites, and filling surveys.",
  },
  {
    title: "UGC creators",
    description:
      "Pitch on content briefs, record videos from your phone, and get paid after approval.",
  },
];

const steps = [
  {
    title: "Pick your side",
    description:
      "Top up your wallet to order a service, or sign up as a student/worker to browse paid tasks.",
  },
  {
    title: "Select a package or task",
    description:
      "Choose reviews, app/website tests, surveys, or UGC — or claim a task that fits your schedule.",
  },
  {
    title: "Deliver & get results",
    description: "Track orders in your dashboard, or submit verified work to earn rewards.",
  },
];

const faqs = [
  {
    q: "What is ZuFom?",
    a: "ZuFom is a two-sided platform where businesses order ratings & reviews, app testing, website testing, surveys, and UGC via wallet top-ups — and students or workers earn side money completing tasks.",
  },
  {
    q: "Can students earn side money on ZuFom?",
    a: "Yes. Students and everyday workers can sign up, pick flexible tasks like app/website testing, surveys, reviews, or UGC, and earn after verification.",
  },
  {
    q: "How do clients pay for services?",
    a: "Clients top up their ZuFom wallet and purchase fixed packages for Reviews & Ratings, App Testing, Website Testing, Surveys, or UGC.",
  },
  {
    q: "What kind of reviews can I order?",
    a: "You can order reviews for Google Business profiles, Play Store apps, and website or product pages.",
  },
  {
    q: "How does app testing work?",
    a: "Choose a package, share your testing link, and real testers explore your app, report bugs, and submit feedback.",
  },
  {
    q: "How does website testing work?",
    a: "Share your website URL and goals. Participants check functionality, usability, and responsive behavior across devices.",
  },
  {
    q: "How do surveys work?",
    a: "Pick a response package and audience criteria; we collect responses and deliver the results.",
  },
  {
    q: "How do UGC creators get paid?",
    a: "Creators apply for eligible campaigns, submit deliverables, and get paid after approval.",
  },
  {
    q: "How do I track my orders or earnings?",
    a: "Orders, wallet balances, and task statuses are tracked in your ZuFom Dashboard and Orders page.",
  },
];

/* Fades content up the first time it scrolls into view */
function Reveal({ children, delay = 0, className = "" }) {
  const ref = useRef(null);
  const [shown, setShown] = useState(() => !("IntersectionObserver" in window));

  useEffect(() => {
    if (shown) return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setShown(true);
      },
      { threshold: 0.15 }
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [shown]);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`transition duration-700 ease-out ${
        shown ? "" : "motion-safe:translate-y-6 motion-safe:opacity-0"
      } ${className}`}
    >
      {children}
    </div>
  );
}

/* Auto-advancing, swipeable, endless slider */
function ServiceSlider() {
  const trackRef = useRef(null);
  const held = useRef(false);
  const resumeTimer = useRef(null);
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(
    () => !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );

  const total = services.length;
  const slides = [...services, ...services]; // second copy makes the loop seamless

  const offsetOf = (i) => {
    const items = trackRef.current.children;
    return items[i].offsetLeft - items[0].offsetLeft;
  };

  const currentIndex = () => {
    const { scrollLeft, children } = trackRef.current;
    let best = 0;
    for (let i = 1; i < children.length; i += 1) {
      if (Math.abs(offsetOf(i) - scrollLeft) < Math.abs(offsetOf(best) - scrollLeft)) best = i;
    }
    return best;
  };

  const move = (direction) => {
    const track = trackRef.current;
    if (!track) return;
    let i = currentIndex();

    // Jump to the identical card in the other copy, so motion never rewinds
    if ((direction > 0 && i >= total) || (direction < 0 && i === 0)) {
      i = direction > 0 ? i - total : total;
      track.scrollTo({ left: offsetOf(i), behavior: "instant" });
    }
    track.scrollTo({ left: offsetOf(i + direction), behavior: "smooth" });
  };

  useEffect(() => {
    if (!playing) return undefined;
    const timer = setInterval(() => {
      if (!held.current && !document.hidden) move(1);
    }, 3500);
    return () => clearInterval(timer);
  }, [playing]);

  useEffect(() => () => clearTimeout(resumeTimer.current), []);

  const hold = () => {
    clearTimeout(resumeTimer.current);
    held.current = true;
  };
  const release = (wait = 0) => {
    clearTimeout(resumeTimer.current);
    resumeTimer.current = setTimeout(() => {
      held.current = false;
    }, wait);
  };

  const controlClass =
    "flex h-10 w-10 items-center justify-center rounded-full border border-gray-200 text-gray-700 transition hover:border-gray-900 active:scale-95";

  return (
    <div className="mx-auto max-w-7xl">
      <div
        ref={trackRef}
        onScroll={() => setActive(currentIndex() % total)}
        onPointerEnter={(e) => e.pointerType === "mouse" && hold()}
        onPointerLeave={(e) => e.pointerType === "mouse" && release()}
        onTouchStart={hold}
        onTouchEnd={() => release(4000)}
        onTouchCancel={() => release(4000)}
        onFocus={hold}
        onBlur={() => release()}
        className="relative flex snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto px-5 [scrollbar-width:none] sm:scroll-px-6 sm:gap-5 sm:px-6 [&::-webkit-scrollbar]:hidden"
      >
        {slides.map((service, i) => (
          <a
            key={`${service.name}-${i}`}
            href={service.href}
            aria-hidden={i >= total}
            tabIndex={i >= total ? -1 : undefined}
            className="group relative aspect-[4/5] w-[82%] shrink-0 snap-start overflow-hidden rounded-3xl bg-gray-200 sm:w-[46%] lg:w-[31.5%]"
          >
            <img
              src={unsplash(service.image)}
              alt={service.alt}
              loading={i < 3 ? "eager" : "lazy"}
              className={`absolute inset-0 h-full w-full object-cover transition-transform duration-[3500ms] ease-out group-hover:scale-110 ${
                active === i % total ? "motion-safe:scale-110" : "scale-100"
              }`}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-6 text-white">
              <h3 className="text-2xl font-semibold tracking-tight">{service.name}</h3>
              <p className="mt-2 text-sm leading-6 text-white/85">{service.description}</p>
              <span className="mt-4 inline-flex items-center gap-2 text-sm font-medium transition-all group-hover:gap-3">
                Explore <FaArrowRight className="text-xs" />
              </span>
            </div>
          </a>
        ))}
      </div>

      <div className="mt-6 flex items-center justify-between px-5 sm:px-6">
        <div className="flex gap-1.5" aria-hidden="true">
          {services.map((service, i) => (
            <span
              key={service.name}
              className={`h-1.5 rounded-full transition-all duration-500 ${
                active === i ? "w-7 bg-gray-900" : "w-1.5 bg-gray-300"
              }`}
            />
          ))}
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => move(-1)} aria-label="Previous service" className={controlClass}>
            <FaArrowLeft className="text-xs" />
          </button>
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            aria-label={playing ? "Pause slideshow" : "Play slideshow"}
            className={controlClass}
          >
            {playing ? <FaPause className="text-xs" /> : <FaPlay className="text-xs" />}
          </button>
          <button type="button" onClick={() => move(1)} aria-label="Next service" className={controlClass}>
            <FaArrowRight className="text-xs" />
          </button>
        </div>
      </div>
    </div>
  );
}

function FaqItem({ q, a, isOpen, onToggle }) {
  return (
    <div className="border-b border-gray-200">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        className="flex w-full items-center justify-between gap-4 py-5 text-left"
      >
        <span className="font-medium text-gray-900">{q}</span>
        <span className={`text-xl text-gray-400 transition-transform duration-300 ${isOpen ? "rotate-45" : ""}`}>
          +
        </span>
      </button>
      <div
        className={`grid transition-all duration-300 ${
          isOpen ? "visible grid-rows-[1fr]" : "invisible grid-rows-[0fr]"
        }`}
      >
        <div className="overflow-hidden">
          <p className="pb-5 text-sm leading-7 text-gray-600">{a}</p>
        </div>
      </div>
    </div>
  );
}

function AppContent() {
  const path = window.location.pathname;
  const isAuthPath = AUTH_PATHS.includes(path);
  const isPrivatePath = PRIVATE_PATHS.includes(path);

  const [openFaq, setOpenFaq] = useState(0);
  const [authReady, setAuthReady] = useState(!isAuthPath);

  useEffect(() => {
    const meta = ROUTE_META[path];
    if (meta) {
      document.title = meta.title;
      const descEl = document.querySelector('meta[name="description"]');
      if (descEl) descEl.setAttribute("content", meta.description);
    }

    let robotsEl = document.querySelector('meta[name="robots"]');
    if (!robotsEl) {
      robotsEl = document.createElement("meta");
      robotsEl.setAttribute("name", "robots");
      document.head.appendChild(robotsEl);
    }
    robotsEl.setAttribute(
      "content",
      isAuthPath || isPrivatePath ? "noindex, nofollow" : "index, follow"
    );
  }, [path, isAuthPath, isPrivatePath]);

  useEffect(() => {
    if (!isAuthPath) return undefined;

    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user?.emailVerified) {
        window.location.replace("/dashboard");
        return;
      }
      setAuthReady(true);
    });

    function onPageShow(event) {
      if (event.persisted && auth.currentUser?.emailVerified) {
        window.location.replace("/dashboard");
      }
    }

    window.addEventListener("pageshow", onPageShow);
    return () => {
      unsubscribe();
      window.removeEventListener("pageshow", onPageShow);
    };
  }, [isAuthPath]);

  if (isAuthPath && !authReady) return <LogoLoader />;

  if (path === "/auth") return <Auth />;
  if (path === "/login") return <Login />;
  if (path === "/register") return <Register />;
  if (path === "/reset-password") return <ResetPassword />;
  if (path === "/verify-email") return <VerifyEmail />;
  if (path === "/dashboard") return <Dashboard />;
  if (path === "/wallet") return <Wallet />;
  if (path === "/orders") return <Orders />;
  if (path === "/profile") return <Profile />;
  if (path === "/app-testing") return <AppTesting />;
  if (path === "/website-testing") return <WebsiteTesting />;
  if (path === "/surveys") return <Surveys />;
  if (path === "/ugc") return <Ugc />;
  if (path === "/reviews") return <Reviews />;

  const navLink = "hidden text-sm text-gray-600 transition hover:text-gray-900 md:block";

  return (
    <main className="min-h-screen overflow-x-clip bg-white text-gray-900">
      <style>{`
        html { scroll-behavior: smooth; }
        @keyframes rise { from { opacity: 0; transform: translateY(18px); } to { opacity: 1; transform: none; } }
        .rise { animation: rise .7s cubic-bezier(.2,.7,.2,1) both; }
        @media (prefers-reduced-motion: reduce) {
          html { scroll-behavior: auto; }
          .rise { animation: none; }
        }
      `}</style>

      {/* NAVIGATION */}
      <nav className="sticky top-0 z-50 border-b border-gray-100 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-3 sm:px-6">
          <a href="/" className="flex items-center gap-2 text-xl font-semibold tracking-tight" style={{ color: AIRBNB_RED }}>
            <img src="/trygrowth-icon.png" alt="ZuFom Logo" className="h-7 w-7 object-contain" />
            ZuFom
          </a>
          <div className="flex items-center gap-6">
            <a href="#services" className={navLink}>Services</a>
            <a href="#earn" className={navLink}>Earn side money</a>
            <a href="#how-it-works" className={navLink}>How it works</a>
            <a href="#faq" className={navLink}>FAQ</a>
            <a href="/wallet" className={navLink}>Wallet</a>
            <a href="/register" className="rounded-full bg-gray-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-gray-700">
              Get started
            </a>
          </div>
        </div>
      </nav>

      {/* HERO */}
      <header className="mx-auto max-w-7xl px-5 pb-10 pt-12 sm:px-6 sm:pb-14 sm:pt-20">
        {/* 9 tappable service icons */}
        <div className="rise mb-6 flex flex-wrap items-center gap-2 sm:gap-3">
          {serviceIcons.map(({ name, href, Icon, color }) => (
            <a
              key={name}
              href={href}
              aria-label={name}
              title={name}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-gray-200 bg-white transition hover:scale-110 hover:shadow-md sm:h-10 sm:w-10"
            >
              <Icon className="h-4 w-4 sm:h-5 sm:w-5" style={{ color }} />
            </a>
          ))}
        </div>

        {/* Category pill */}
        <div
          className="rise mb-6 inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium"
          style={{
            backgroundColor: "#FFF0F2",
            color: AIRBNB_RED,
            animationDelay: "60ms",
          }}
        >
          <FaFlask />
          Reviews · Testing · Surveys · Content
        </div>

        <h1 className="rise max-w-4xl text-[2.5rem] font-semibold leading-[1.08] tracking-tight sm:text-6xl lg:text-7xl" style={{ animationDelay: "120ms" }}>
          Get your product tested.{" "}
          <span style={{ color: AIRBNB_RED }}>Or get paid to test it.</span>
        </h1>
        <p className="rise mt-5 max-w-xl text-base leading-7 text-gray-600 sm:text-lg sm:leading-8" style={{ animationDelay: "180ms" }}>
          Businesses order app and website tests, surveys, reviews and UGC.
          Students and workers complete the tasks and earn on their own schedule.
        </p>
        <div className="rise mt-7 flex flex-wrap items-center gap-x-6 gap-y-3" style={{ animationDelay: "260ms" }}>
          <a
            href="/register"
            className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium text-white transition hover:opacity-90 active:scale-95 sm:px-7 sm:py-3.5 sm:text-base"
            style={{ backgroundColor: AIRBNB_RED }}
          >
            Start earning side money
            <FaArrowRight className="text-xs" />
          </a>
          <a
            href="#services"
            className="py-2 text-sm font-medium text-gray-700 underline decoration-gray-300 underline-offset-4 transition hover:decoration-gray-900 sm:text-base"
          >
            Order services &amp; packages
          </a>
        </div>
      </header>

      {/* SERVICES */}
      <section id="services" className="rise scroll-mt-20 pb-20 sm:pb-28" style={{ animationDelay: "360ms" }}>
        <h2 className="sr-only">Our five services</h2>
        <ServiceSlider />
      </section>

      {/* WHO IT'S FOR */}
      <section className="bg-[#FAF7F5] px-5 py-20 sm:px-6 sm:py-28">
        <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[1fr_1.4fr]">
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            One marketplace,
            <br />
            two ways in.
          </h2>
          <div>
            {audiences.map(({ title, description }, i) => (
              <Reveal key={title} delay={i * 100} className="border-t border-gray-300/70 py-6">
                <h3 className="text-xl font-medium">{title}</h3>
                <p className="mt-2 max-w-xl leading-7 text-gray-600">{description}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how-it-works" className="scroll-mt-16 px-5 py-20 sm:px-6 sm:py-28">
        <div className="mx-auto max-w-7xl">
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">How it works</h2>
          <ol className="mt-10 grid gap-8 md:grid-cols-3">
            {steps.map(({ title, description }, i) => (
              <li key={title}>
                <Reveal delay={i * 150} className="border-t-2 border-gray-900 pt-5">
                  <span className="text-sm font-medium" style={{ color: AIRBNB_RED }}>Step {i + 1}</span>
                  <h3 className="mt-2 text-xl font-medium">{title}</h3>
                  <p className="mt-2 leading-7 text-gray-600">{description}</p>
                </Reveal>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* EARN / WORK SECTION */}
      <section id="earn" className="scroll-mt-16 px-5 pb-20 sm:px-6 sm:pb-28">
        <div className="mx-auto grid max-w-7xl items-center gap-10 lg:grid-cols-2 lg:gap-16">
          <Reveal>
            <img
              src={unsplash("photo-1758273239330-9f32922ead06", 1200)}
              alt="Young woman filming herself at home"
              loading="lazy"
              className="aspect-[4/3] w-full rounded-3xl bg-gray-200 object-cover"
            />
          </Reveal>
          <Reveal delay={150}>
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              Side money, on your schedule.
            </h2>
            <p className="mt-4 leading-7 text-gray-600">
              Pick tasks that fit your device and free time, follow the brief, and
              earn once verification is complete.
            </p>
            <ul className="mt-6">
              {[
                "Test mobile apps and websites and submit bug reports.",
                "Leave verified reviews for Google Business, Play Store, or products.",
                "Earn rewards filling surveys and market research forms.",
                "Create short UGC videos for brands without needing a huge following.",
              ].map((item) => (
                <li key={item} className="border-t border-gray-200 py-3.5 text-gray-700">
                  {item}
                </li>
              ))}
            </ul>
            <a
              href="/register"
              className="mt-4 inline-flex items-center gap-2 text-sm font-medium underline underline-offset-4 sm:text-base"
              style={{ color: AIRBNB_RED }}
            >
              Join as a student or worker <FaArrowRight className="text-xs" />
            </a>
          </Reveal>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="scroll-mt-16 bg-[#FAF7F5] px-5 py-20 sm:px-6 sm:py-28">
        <div className="mx-auto max-w-3xl">
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Questions</h2>
          <div className="mt-8">
            {faqs.map((item, index) => (
              <FaqItem
                key={item.q}
                q={item.q}
                a={item.a}
                isOpen={openFaq === index}
                onToggle={() => setOpenFaq(openFaq === index ? -1 : index)}
              />
            ))}
          </div>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="px-5 py-12 sm:px-6 sm:py-20">
        <Reveal className="mx-auto max-w-7xl rounded-3xl bg-gray-900 px-6 py-12 text-white sm:px-14 sm:py-20">
          <h2 className="max-w-2xl text-3xl font-semibold tracking-tight sm:text-5xl">
            Order services or start earning today.
          </h2>
          <a
            href="/register"
            className="mt-8 inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-medium text-gray-900 transition hover:bg-gray-100 sm:px-7 sm:py-3.5 sm:text-base"
          >
            Create free account <FaArrowRight className="text-xs" />
          </a>
        </Reveal>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-gray-100 px-5 py-8 sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 text-sm text-gray-500 lg:flex-row lg:items-center lg:justify-between">
          <p>© {new Date().getFullYear()} ZuFom. All rights reserved.</p>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            <a href="/reviews" className="hover:text-gray-800">Reviews</a>
            <a href="/app-testing" className="hover:text-gray-800">App Testing</a>
            <a href="/website-testing" className="hover:text-gray-800">Web Testing</a>
            <a href="/surveys" className="hover:text-gray-800">Surveys</a>
            <a href="/ugc" className="hover:text-gray-800">UGC</a>
            <a href="/wallet" className="hover:text-gray-800">Wallet</a>
            <a href="#faq" className="hover:text-gray-800">FAQ</a>
            <a href="/privacy-policy.html" className="hover:text-gray-800">Privacy Policy</a>
            <a href="/terms-of-use.html" className="hover:text-gray-800">Terms of Use</a>
            <button
              type="button"
              onClick={() => window.dispatchEvent(new Event("zufom:open-cookie-settings"))}
              className="text-left hover:text-gray-800"
            >
              Cookie Settings
            </button>
          </div>
        </div>
      </footer>
    </main>
  );
}

export default function App() {
  return (
    <>
      <AppContent />
      <CookieConsent />
      <ConsentTracking />
    </>
  );
}
