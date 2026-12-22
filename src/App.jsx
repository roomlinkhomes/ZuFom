import { useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "./firebase";
import {
  FaMobileAlt,
  FaGlobe,
  FaPoll,
  FaVideo,
  FaUsers,
  FaCheckCircle,
  FaArrowRight,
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

const AIRBNB_RED = "#FF385C";

const AUTH_PATHS = [
  "/auth",
  "/login",
  "/register",
  "/reset-password",
];

// Service icons shown in the hero — each links to its page
const serviceIcons = [
  {
    name: "Reviews & Ratings",
    href: "/reviews",
    Icon: FaStar,
    color: "#F59E0B",
  },
  {
    name: "App Testing",
    href: "/app-testing",
    Icon: FaMobileAlt,
    color: "#FF385C",
  },
  {
    name: "Website Testing",
    href: "/website-testing",
    Icon: FaGlobe,
    color: "#3B82F6",
  },
  {
    name: "Surveys",
    href: "/surveys",
    Icon: FaPoll,
    color: "#8B5CF6",
  },
  {
    name: "UGC & Content",
    href: "/ugc",
    Icon: FaVideo,
    color: "#EC4899",
  },
  {
    name: "Bug Reports",
    href: "/app-testing",
    Icon: FaBug,
    color: "#EF4444",
  },
  {
    name: "Usability",
    href: "/website-testing",
    Icon: FaLaptop,
    color: "#10B981",
  },
  {
    name: "Feedback",
    href: "/surveys",
    Icon: FaComments,
    color: "#6366F1",
  },
  {
    name: "Research",
    href: "/surveys",
    Icon: FaClipboardList,
    color: "#0EA5E9",
  },
];

const services = [
  {
    name: "Reviews & Ratings",
    description:
      "Get authentic reviews for your Google Business, Play Store app, or website / product page.",
    Icon: FaStar,
    label: "Social Proof",
    href: "/reviews",
  },
  {
    name: "App Testing",
    description:
      "Real people test your Android or iOS app, find bugs and give structured feedback.",
    Icon: FaMobileAlt,
    label: "Testing & QA",
    href: "/app-testing",
  },
  {
    name: "Website Testing",
    description:
      "Test your website for usability, functionality and responsive behaviour across devices.",
    Icon: FaGlobe,
    label: "Testing & QA",
    href: "/website-testing",
  },
  {
    name: "Surveys & Research",
    description:
      "Reach real respondents for market research, customer feedback and product validation.",
    Icon: FaPoll,
    label: "Research",
    href: "/surveys",
  },
  {
    name: "UGC & Content Creation",
    description:
      "Get authentic user-generated videos, product demos and creative content for your brand.",
    Icon: FaVideo,
    label: "Creator Marketplace",
    href: "/ugc",
  },
];

const benefits = [
  {
    title: "For Businesses",
    description:
      "Order reviews, app tests, website tests, surveys or content with clear packages and delivery.",
    Icon: FaStar,
  },
  {
    title: "For Creators",
    description:
      "Apply for content campaigns, submit deliverables and get paid after approval.",
    Icon: FaVideo,
  },
  {
    title: "For Participants",
    description:
      "Test apps, complete surveys, leave reviews and earn rewards for completed tasks.",
    Icon: FaUsers,
  },
];

const steps = [
  {
    number: "01",
    title: "Choose a service",
    description:
      "Pick Reviews, App Testing, Website Testing, Surveys or UGC.",
  },
  {
    number: "02",
    title: "Select a package",
    description:
      "Choose how many reviews, testers, responses or pieces of content you need.",
  },
  {
    number: "03",
    title: "Get delivery",
    description:
      "Track your order from the dashboard and receive the results.",
  },
];

const faqs = [
  {
    q: "What is ZuFom?",
    a: "ZuFom helps businesses get Google Business and Play Store reviews, test apps and websites, run surveys, and order authentic content — with clear packages and delivery tracking.",
  },
  {
    q: "What kind of reviews can I order?",
    a: "You can order reviews for Google Business profiles, Play Store apps, and website or product pages.",
  },
  {
    q: "How does app testing work?",
    a: "Choose a package, share your testing link, and real testers explore your app, report bugs and submit feedback.",
  },
  {
    q: "How does website testing work?",
    a: "Share your website URL and goals. Participants check functionality, usability and responsive behaviour, then report issues.",
  },
  {
    q: "How do surveys work?",
    a: "Pick a response package, share your survey link and target audience. We collect responses and deliver the results.",
  },
  {
    q: "Can I earn money on ZuFom?",
    a: "Yes. Registered participants can complete testing, survey and content tasks and receive payment after successful verification.",
  },
  {
    q: "How do creators get paid?",
    a: "Creators apply for eligible content campaigns, submit deliverables, and get paid after approval.",
  },
  {
    q: "How do I track my orders?",
    a: "All orders and progress appear in your ZuFom dashboard and Orders page.",
  },
  {
    q: "How do I contact support?",
    a: "Use the support option inside your dashboard or contact the ZuFom team through the available support channels.",
  },
];

function FaqItem({ q, a, isOpen, onToggle }) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5">
      <button
        onClick={onToggle}
        aria-expanded={isOpen}
        className="flex w-full items-center justify-between gap-4 text-left"
      >
        <span className="font-semibold text-gray-900">{q}</span>

        <span
          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-gray-300 text-gray-500 transition-transform ${
            isOpen ? "rotate-45" : ""
          }`}
        >
          +
        </span>
      </button>

      {isOpen && (
        <p className="mt-3 text-sm leading-6 text-gray-600">{a}</p>
      )}
    </div>
  );
}

function App() {
  const path = window.location.pathname;
  const isAuthPath = AUTH_PATHS.includes(path);

  const [openFaq, setOpenFaq] = useState(0);
  const [authReady, setAuthReady] = useState(!isAuthPath);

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

  if (isAuthPath && !authReady) {
    return <LogoLoader />;
  }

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

  return (
    <main className="min-h-screen bg-white">
      {/* NAVIGATION */}
      <nav className="sticky top-0 z-50 border-b border-gray-100 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 sm:py-3">
          <a
            href="/"
            className="flex items-center gap-2 text-xl font-bold tracking-tight sm:text-2xl"
            style={{ color: AIRBNB_RED }}
          >
            <img
              src="/trygrowth-icon.png"
              alt="ZuFom Logo"
              className="h-7 w-7 object-contain"
            />
            ZuFom
          </a>

          <div className="flex items-center gap-4 sm:gap-6">
            <a
              href="#services"
              className="hidden text-sm font-medium text-gray-600 hover:text-gray-900 sm:block"
            >
              Services
            </a>

            <a
              href="#how-it-works"
              className="hidden text-sm font-medium text-gray-600 hover:text-gray-900 sm:block"
            >
              How it works
            </a>

            <a
              href="#faq"
              className="hidden text-sm font-medium text-gray-600 hover:text-gray-900 sm:block"
            >
              FAQ
            </a>

            <a
              href="/wallet"
              className="hidden text-sm font-medium text-gray-600 hover:text-gray-900 sm:block"
            >
              Wallet
            </a>

            <a
              href="/auth"
              className="rounded-lg px-3 py-2 text-xs font-semibold text-white transition hover:opacity-90 sm:px-5 sm:py-2.5 sm:text-sm"
              style={{ backgroundColor: AIRBNB_RED }}
            >
              Get Started
            </a>
          </div>
        </div>
      </nav>

      {/* HERO */}
      <section className="px-6 py-20 sm:py-28">
        <div className="mx-auto max-w-7xl">
          <div className="max-w-4xl">
            {/* Service icons — tappable */}
            <div className="mb-7 flex flex-wrap items-center gap-2 sm:gap-3">
              {serviceIcons.map(({ name, href, Icon, color }) => (
                <a
                  key={name}
                  href={href}
                  aria-label={name}
                  title={name}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-gray-200 bg-white transition hover:scale-110 hover:shadow-md sm:h-10 sm:w-10"
                >
                  <Icon
                    className="h-4 w-4 sm:h-5 sm:w-5"
                    style={{ color }}
                  />
                </a>
              ))}
            </div>

            <div
              className="mb-6 inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium"
              style={{
                backgroundColor: "#FFF0F2",
                color: AIRBNB_RED,
              }}
            >
              <FaFlask />
              Reviews · Testing · Surveys · Content
            </div>

            <h1 className="text-4xl font-bold tracking-tight text-gray-900 sm:text-6xl lg:text-7xl">
              Reviews, testing and research —
              <span style={{ color: AIRBNB_RED }}>
                {" "}done for you.
              </span>
            </h1>

            <p className="mt-7 max-w-2xl text-lg leading-8 text-gray-600 sm:text-xl">
              Get Google Business and Play Store reviews, have real people
              test your app or website, run surveys, or order authentic
              content. Pick a package and we handle the rest.
            </p>

            <div className="mt-9 flex flex-col gap-4 sm:flex-row">
              <a
                href="/auth"
                className="rounded-xl px-8 py-4 text-center font-semibold text-white transition hover:opacity-90"
                style={{ backgroundColor: AIRBNB_RED }}
              >
                Get Started
                <FaArrowRight className="ml-2 inline" />
              </a>

              <a
                href="#services"
                className="rounded-xl border border-gray-300 px-8 py-4 text-center font-semibold text-gray-700 transition hover:bg-gray-50"
              >
                See packages
              </a>
            </div>

            <p className="mt-6 text-sm text-gray-500">
              Google reviews · App testing · Website testing · Surveys · UGC
            </p>
          </div>
        </div>
      </section>

      {/* SERVICES */}
      <section
        id="services"
        className="border-y border-gray-100 bg-gray-50 px-6 py-24"
      >
        <div className="mx-auto max-w-7xl">
          <div className="max-w-2xl">
            <p
              className="text-sm font-semibold uppercase tracking-wider"
              style={{ color: AIRBNB_RED }}
            >
              Our services
            </p>

            <h2 className="mt-3 text-3xl font-bold text-gray-900 sm:text-4xl">
              Five services. Clear packages. Real delivery.
            </h2>

            <p className="mt-4 leading-7 text-gray-600">
              Every service has fixed packages so you know exactly what
              you’re paying for — reviews, testers, survey responses or
              content.
            </p>
          </div>

          <div className="mt-12 grid gap-x-12 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {services.map(({ name, description, Icon, label, href }) => (
              <div key={name} className="group">
                <div
                  className="flex h-12 w-12 items-center justify-center"
                  style={{ color: AIRBNB_RED }}
                >
                  <Icon className="text-2xl" />
                </div>

                <p
                  className="mt-5 text-xs font-semibold uppercase tracking-wider"
                  style={{ color: AIRBNB_RED }}
                >
                  {label}
                </p>

                <h3 className="mt-2 text-xl font-bold text-gray-900">
                  {name}
                </h3>

                <p className="mt-3 text-sm leading-7 text-gray-600">
                  {description}
                </p>

                <a
                  href={href}
                  className="mt-5 inline-flex items-center gap-2 text-sm font-semibold transition group-hover:gap-3"
                  style={{ color: AIRBNB_RED }}
                >
                  View packages
                  <FaArrowRight />
                </a>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* WHO IT'S FOR */}
      <section className="px-6 py-24">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto max-w-2xl text-center">
            <p
              className="text-sm font-semibold uppercase tracking-wider"
              style={{ color: AIRBNB_RED }}
            >
              Who uses ZuFom
            </p>

            <h2 className="mt-3 text-3xl font-bold text-gray-900 sm:text-4xl">
              Built for clear outcomes.
            </h2>

            <p className="mt-4 text-gray-600">
              Whether you need reviews, testers, survey responses or
              content, there’s a package that matches what you want.
            </p>
          </div>

          <div className="mt-14 grid gap-7 md:grid-cols-3">
            {benefits.map(({ title, description, Icon }) => (
              <div
                key={title}
                className="rounded-2xl border border-gray-200 p-8 text-center"
              >
                <div
                  className="mx-auto flex h-16 w-16 items-center justify-center rounded-full"
                  style={{
                    backgroundColor: "#FFF0F2",
                    color: AIRBNB_RED,
                  }}
                >
                  <Icon className="text-2xl" />
                </div>

                <h3 className="mt-6 text-xl font-bold text-gray-900">
                  {title}
                </h3>

                <p className="mt-3 text-sm leading-7 text-gray-600">
                  {description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how-it-works" className="bg-gray-50 px-6 py-24">
        <div className="mx-auto max-w-7xl">
          <div className="text-center">
            <p
              className="text-sm font-semibold uppercase tracking-wider"
              style={{ color: AIRBNB_RED }}
            >
              Simple process
            </p>

            <h2 className="mt-3 text-3xl font-bold text-gray-900 sm:text-4xl">
              How it works
            </h2>
          </div>

          <div className="mt-14 grid gap-10 md:grid-cols-3">
            {steps.map(({ number, title, description }) => (
              <div key={number} className="text-center">
                <div
                  className="mx-auto flex h-16 w-16 items-center justify-center rounded-full text-xl font-bold"
                  style={{
                    backgroundColor: "#FFF0F2",
                    color: AIRBNB_RED,
                  }}
                >
                  {number}
                </div>

                <h3 className="mt-6 text-xl font-bold text-gray-900">
                  {title}
                </h3>

                <p className="mx-auto mt-3 max-w-sm leading-7 text-gray-600">
                  {description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PARTICIPATE */}
      <section className="px-6 py-24">
        <div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-2">
          <div>
            <p
              className="text-sm font-semibold uppercase tracking-wider"
              style={{ color: AIRBNB_RED }}
            >
              Earn on ZuFom
            </p>

            <h2 className="mt-3 text-3xl font-bold text-gray-900 sm:text-4xl">
              Complete tasks. Get paid.
            </h2>

            <p className="mt-5 leading-8 text-gray-600">
              Participants can test apps, leave reviews, fill surveys and
              create content for businesses that need it.
            </p>

            <div className="mt-8 space-y-4">
              {[
                "Test apps and websites and report bugs.",
                "Leave reviews for Google Business and Play Store.",
                "Complete surveys and research tasks.",
                "Create authentic content for brands.",
              ].map((item) => (
                <div key={item} className="flex items-start gap-3">
                  <FaCheckCircle
                    className="mt-1 shrink-0"
                    style={{ color: AIRBNB_RED }}
                  />
                  <p className="text-gray-700">{item}</p>
                </div>
              ))}
            </div>

            <a
              href="/register"
              className="mt-9 inline-flex items-center gap-2 rounded-xl px-7 py-4 font-semibold text-white transition hover:opacity-90"
              style={{ backgroundColor: AIRBNB_RED }}
            >
              Create account
              <FaArrowRight />
            </a>
          </div>

          <div className="rounded-3xl border border-gray-100 p-10 sm:p-14">
            <div
              className="flex h-16 w-16 items-center justify-center rounded-2xl"
              style={{
                backgroundColor: "#FFF0F2",
                color: AIRBNB_RED,
              }}
            >
              <FaUsers className="text-3xl" />
            </div>

            <h3 className="mt-8 text-2xl font-bold text-gray-900">
              Clear tasks. Clear rewards.
            </h3>

            <p className="mt-4 leading-8 text-gray-700">
              You don’t need a big following. Pick tasks that match your
              skills and time, complete them, and get paid after
              verification.
            </p>

            <p className="mt-6 text-sm font-medium text-gray-600">
              Browse tasks · Complete them · Get rewarded
            </p>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section
        id="faq"
        className="border-y border-gray-100 bg-gray-50 px-6 py-24"
      >
        <div className="mx-auto max-w-4xl">
          <div className="text-center">
            <p
              className="text-sm font-semibold uppercase tracking-wider"
              style={{ color: AIRBNB_RED }}
            >
              Need answers?
            </p>

            <h2 className="mt-3 text-3xl font-bold text-gray-900 sm:text-4xl">
              Frequently asked questions
            </h2>
          </div>

          <div className="mt-12 space-y-3">
            {faqs.map((item, index) => (
              <FaqItem
                key={item.q}
                q={item.q}
                a={item.a}
                isOpen={openFaq === index}
                onToggle={() =>
                  setOpenFaq(openFaq === index ? -1 : index)
                }
              />
            ))}
          </div>
        </div>
      </section>

      {/* FINAL CTA */}
      <section
        className="px-6 py-24"
        style={{ backgroundColor: AIRBNB_RED }}
      >
        <div className="mx-auto max-w-4xl text-center">
          <h2 className="text-3xl font-bold text-white sm:text-5xl">
            Ready to order?
          </h2>

          <p className="mx-auto mt-6 max-w-2xl leading-8 text-white/90">
            Choose Reviews, App Testing, Website Testing, Surveys or UGC.
            Create an account and place your first order in minutes.
          </p>

          <a
            href="/auth"
            className="mt-9 inline-flex items-center gap-2 rounded-xl bg-white px-8 py-4 font-semibold transition hover:bg-gray-100"
            style={{ color: AIRBNB_RED }}
          >
            Get Started
            <FaArrowRight />
          </a>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-gray-100 px-6 py-8">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 text-sm text-gray-500 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} ZuFom. All rights reserved.
          </p>

          <div className="flex gap-5">
            <a href="/wallet" className="hover:text-gray-800">
              Wallet
            </a>

            <a href="#faq" className="hover:text-gray-800">
              FAQ
            </a>
          </div>
        </div>
      </footer>
    </main>
  );
}

export default App;