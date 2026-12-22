import React, { useState } from "react";
import {
  FaArrowRight,
  FaCheckCircle,
  FaVideo,
  FaCamera,
  FaBullhorn,
  FaUsers,
  FaInstagram,
  FaMobileAlt,
  FaLightbulb,
  FaEnvelope,
  FaUser,
  FaBuilding,
  FaPlay,
  FaComments,
  FaImage,
} from "react-icons/fa";

const RED = "#FF385C";

const services = [
  {
    icon: <FaVideo />,
    title: "UGC Video Creation",
    description:
      "Get authentic short-form videos showcasing your products, services or brand experience.",
  },
  {
    icon: <FaCamera />,
    title: "Product Photography",
    description:
      "Showcase your products through relatable lifestyle images and creative product photography.",
  },
  {
    icon: <FaMobileAlt />,
    title: "Social Media Content",
    description:
      "Create content designed for platforms such as Instagram, TikTok, Facebook and other social channels.",
  },
  {
    icon: <FaComments />,
    title: "Testimonials & Experiences",
    description:
      "Commission genuine customer-style experiences and testimonials based on real product or service usage.",
  },
  {
    icon: <FaBullhorn />,
    title: "Promotional Content",
    description:
      "Present your offers, product features and brand messages through engaging creator-led content.",
  },
  {
    icon: <FaImage />,
    title: "Creative Campaigns",
    description:
      "Develop content concepts and creative assets tailored to your campaign objectives.",
  },
];

const benefits = [
  "Content created around your brand objectives",
  "Access to different creator styles",
  "Authentic product and service demonstrations",
  "Content for multiple social platforms",
  "Campaign-based creator coordination",
  "Clear content requirements and deliverables",
];

const process = [
  {
    number: "01",
    title: "Share your brief",
    description:
      "Tell us about your brand, product, target audience and the type of content you need.",
  },
  {
    number: "02",
    title: "Plan your campaign",
    description:
      "We review your requirements, content formats, creator preferences and deliverables.",
  },
  {
    number: "03",
    title: "Content creation",
    description:
      "Suitable creators produce content according to the agreed campaign brief.",
  },
  {
    number: "04",
    title: "Review and delivery",
    description:
      "Your content is reviewed against the agreed requirements and delivered according to the campaign scope.",
  },
];

const faqs = [
  {
    question: "What is UGC?",
    answer:
      "User-generated content (UGC) is content created by people rather than produced as traditional brand advertising. It can include videos, product demonstrations, photos and genuine experiences.",
  },
  {
    question: "Who can request UGC services?",
    answer:
      "Businesses, startups, e-commerce brands, agencies and organisations can request content campaigns through TryGrowth.",
  },
  {
    question: "Can I specify the type of content I need?",
    answer:
      "Yes. You can specify the content format, platform, style, product, key messages and other requirements in your campaign brief.",
  },
  {
    question: "Can I use the content in paid advertisements?",
    answer:
      "Usage rights depend on the agreement for each campaign. Tell us if you intend to use the content in paid advertising so the necessary rights can be agreed before production.",
  },
  {
    question: "How much does UGC content cost?",
    answer:
      "Pricing depends on the number of creators, content format, production requirements, deliverables and usage rights. Submit an enquiry for a campaign quote.",
  },
];

export default function UGCContent() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    company: "",
    website: "",
    industry: "",
    contentType: "",
    platform: "",
    quantity: "",
    budget: "",
    message: "",
  });

  const [submitted, setSubmitted] = useState(false);

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    // Connect this form to Firebase or your backend when ready.
    setSubmitted(true);
  };

  const inputClass =
    "w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-[#FF385C] focus:ring-2 focus:ring-[#FF385C]/10";

  return (
    <div className="min-h-screen bg-white text-gray-900">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-gray-100 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-3 sm:px-6">
          <a href="/" className="flex items-center gap-2">
            <img
              src="/trygrowth-icon.png"
              alt="TryGrowth"
              className="h-8 w-8 object-contain"
            />
            <span className="text-lg font-bold tracking-tight">
              TryGrowth
            </span>
          </a>

          <div className="flex items-center gap-3">
            <a
              href="/"
              className="hidden text-sm font-medium text-gray-600 transition hover:text-gray-900 sm:block"
            >
              Home
            </a>

            <a
              href="/auth"
              className="rounded-lg px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90"
              style={{ backgroundColor: RED }}
            >
              Get Started
            </a>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="px-5 pb-20 pt-16 sm:px-6 sm:pt-24">
        <div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-2">
          <div>
            <div
              className="mb-6 inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold"
              style={{ backgroundColor: "#FFF1F3", color: RED }}
            >
              <FaVideo />
              UGC & Content Creation
            </div>

            <h1 className="max-w-2xl text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
              Make your brand feel{" "}
              <span style={{ color: RED }}>more human.</span>
            </h1>

            <p className="mt-6 max-w-xl text-base leading-8 text-gray-600 sm:text-lg">
              Connect your brand with creators who can bring your products and
              services to life through authentic videos, photos and engaging
              social media content.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href="#request"
                className="inline-flex items-center gap-2 rounded-xl px-6 py-3.5 text-sm font-semibold text-white transition hover:opacity-90"
                style={{ backgroundColor: RED }}
              >
                Request Content
                <FaArrowRight />
              </a>

              <a
                href="#how-it-works"
                className="rounded-xl border border-gray-200 px-6 py-3.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
              >
                How It Works
              </a>
            </div>

            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-sm text-gray-500">
              <span className="flex items-center gap-2">
                <FaCheckCircle style={{ color: RED }} />
                Creator-led content
              </span>
              <span className="flex items-center gap-2">
                <FaCheckCircle style={{ color: RED }} />
                Brand-focused campaigns
              </span>
            </div>
          </div>

          {/* Hero visual */}
          <div className="rounded-3xl bg-gray-50 p-6 sm:p-10">
            <div className="grid grid-cols-2 gap-4">
              <div className="relative flex min-h-64 flex-col justify-between overflow-hidden rounded-2xl bg-gray-900 p-5 text-white">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15">
                  <FaVideo />
                </div>

                <div>
                  <p className="text-xs font-medium text-white/70">
                    CONTENT FORMAT
                  </p>
                  <h3 className="mt-2 text-xl font-bold">
                    Short-form video
                  </h3>
                  <p className="mt-2 text-sm text-white/70">
                    Product stories that connect.
                  </p>
                </div>

                <FaPlay className="absolute right-5 top-5 text-white/30" />
              </div>

              <div className="flex min-h-64 flex-col justify-between rounded-2xl p-5" style={{ backgroundColor: "#FFF1F3" }}>
                <div
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-white"
                  style={{ color: RED }}
                >
                  <FaCamera />
                </div>

                <div>
                  <p className="text-xs font-medium text-gray-500">
                    CONTENT FORMAT
                  </p>
                  <h3 className="mt-2 text-xl font-bold text-gray-900">
                    Product photos
                  </h3>
                  <p className="mt-2 text-sm text-gray-600">
                    Visuals that showcase your brand.
                  </p>
                </div>
              </div>

              <div className="col-span-2 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold text-gray-400">
                      YOUR BRAND
                    </p>
                    <h3 className="mt-1 font-bold">
                      One campaign. Different creative possibilities.
                    </h3>
                  </div>

                  <div
                    className="flex h-11 w-11 items-center justify-center rounded-xl"
                    style={{ backgroundColor: "#FFF1F3", color: RED }}
                  >
                    <FaLightbulb className="text-xl" />
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap gap-2">
                  {["Videos", "Photos", "Reviews", "Social content"].map(
                    (item) => (
                      <span
                        key={item}
                        className="rounded-full bg-gray-50 px-3 py-2 text-xs font-medium text-gray-600"
                      >
                        {item}
                      </span>
                    )
                  )}
                </div>
              </div>
            </div>

            <p className="mt-5 text-center text-xs text-gray-400">
              Illustrative content campaign concept
            </p>
          </div>
        </div>
      </section>

      {/* Services */}
      <section className="border-t border-gray-100 px-5 py-20 sm:px-6">
        <div className="mx-auto max-w-7xl">
          <div className="max-w-2xl">
            <p
              className="text-sm font-bold uppercase tracking-wider"
              style={{ color: RED }}
            >
              What we offer
            </p>

            <h2 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
              Content that gives your brand a voice.
            </h2>

            <p className="mt-4 leading-7 text-gray-600">
              From product demonstrations to creator-led campaigns, get
              content that communicates your brand in a relatable way.
            </p>
          </div>

          <div className="mt-12 grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((service) => (
              <div key={service.title}>
                <div
                  className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl text-xl"
                  style={{ backgroundColor: "#FFF1F3", color: RED }}
                >
                  {service.icon}
                </div>

                <h3 className="text-lg font-bold">{service.title}</h3>

                <p className="mt-3 text-sm leading-7 text-gray-600">
                  {service.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Who it's for */}
      <section className="bg-gray-50 px-5 py-20 sm:px-6">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto max-w-2xl text-center">
            <p
              className="text-sm font-bold uppercase tracking-wider"
              style={{ color: RED }}
            >
              Who it's for
            </p>

            <h2 className="mt-3 text-3xl font-extrabold sm:text-4xl">
              Built for brands that want to connect.
            </h2>

            <p className="mt-4 leading-7 text-gray-600">
              Whether you're introducing a new product or growing an existing
              brand, creator-led content can help you communicate your value.
            </p>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {[
              {
                icon: <FaBuilding />,
                title: "Businesses & Brands",
                description:
                  "Showcase products, explain services and create content for your marketing campaigns.",
              },
              {
                icon: <FaBullhorn />,
                title: "Marketing Agencies",
                description:
                  "Source creator-led content for clients and support your campaign production needs.",
              },
              {
                icon: <FaLightbulb />,
                title: "Startups & E-commerce",
                description:
                  "Introduce new products and create relatable content for your target customers.",
              },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-2xl border border-gray-100 bg-white p-7"
              >
                <div className="mb-5 text-2xl" style={{ color: RED }}>
                  {item.icon}
                </div>

                <h3 className="text-lg font-bold">{item.title}</h3>

                <p className="mt-3 text-sm leading-7 text-gray-600">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section className="px-5 py-20 sm:px-6">
        <div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-2">
          <div>
            <p
              className="text-sm font-bold uppercase tracking-wider"
              style={{ color: RED }}
            >
              Why TryGrowth
            </p>

            <h2 className="mt-3 text-3xl font-extrabold sm:text-4xl">
              Your ideas. Your brand. Your creative direction.
            </h2>

            <p className="mt-5 leading-8 text-gray-600">
              Your brand has a story worth telling. TryGrowth helps you plan
              creator-led content campaigns around your products, audience
              and marketing objectives.
            </p>

            <a
              href="#request"
              className="mt-8 inline-flex items-center gap-2 text-sm font-bold"
              style={{ color: RED }}
            >
              Plan your content campaign
              <FaArrowRight />
            </a>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            {benefits.map((benefit) => (
              <div key={benefit} className="flex items-start gap-3">
                <FaCheckCircle
                  className="mt-1 flex-shrink-0"
                  style={{ color: RED }}
                />
                <p className="text-sm font-medium leading-6 text-gray-700">
                  {benefit}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Process */}
      <section
        id="how-it-works"
        className="bg-gray-50 px-5 py-20 sm:px-6"
      >
        <div className="mx-auto max-w-7xl">
          <div className="max-w-2xl">
            <p
              className="text-sm font-bold uppercase tracking-wider"
              style={{ color: RED }}
            >
              How it works
            </p>

            <h2 className="mt-3 text-3xl font-extrabold sm:text-4xl">
              From campaign brief to finished content.
            </h2>
          </div>

          <div className="mt-12 grid gap-8 md:grid-cols-4">
            {process.map((step) => (
              <div key={step.number}>
                <p
                  className="text-3xl font-extrabold"
                  style={{ color: RED }}
                >
                  {step.number}
                </p>

                <h3 className="mt-5 text-lg font-bold">{step.title}</h3>

                <p className="mt-3 text-sm leading-7 text-gray-600">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Request form */}
      <section id="request" className="px-5 py-20 sm:px-6">
        <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-2">
          <div>
            <p
              className="text-sm font-bold uppercase tracking-wider"
              style={{ color: RED }}
            >
              Start a content campaign
            </p>

            <h2 className="mt-3 text-3xl font-extrabold sm:text-4xl">
              Tell us what you want to create.
            </h2>

            <p className="mt-5 max-w-lg leading-8 text-gray-600">
              Share your content requirements, campaign objectives and brand
              details. We'll review your brief and discuss the next steps.
            </p>

            <div className="mt-8 space-y-5">
              {[
                "Describe your brand and campaign objectives.",
                "Choose the content formats and platforms you need.",
                "Tell us about your expected deliverables and budget.",
              ].map((item) => (
                <div key={item} className="flex items-start gap-3">
                  <FaCheckCircle
                    className="mt-1"
                    style={{ color: RED }}
                  />
                  <p className="text-sm text-gray-600">{item}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-8">
            {submitted ? (
              <div className="py-12 text-center">
                <FaCheckCircle
                  className="mx-auto text-4xl"
                  style={{ color: RED }}
                />

                <h3 className="mt-5 text-xl font-bold">
                  Enquiry received
                </h3>

                <p className="mt-3 text-sm leading-7 text-gray-600">
                  This is currently a frontend confirmation. The form still
                  needs to be connected to your backend before enquiries are
                  actually saved or delivered.
                </p>

                <button
                  onClick={() => setSubmitted(false)}
                  className="mt-6 text-sm font-semibold"
                  style={{ color: RED }}
                >
                  Submit another enquiry
                </button>
              </div>
            ) : (
              <>
                <h3 className="text-xl font-bold">
                  Request UGC & Content Creation
                </h3>

                <p className="mt-2 text-sm text-gray-500">
                  Complete the details below to get started.
                </p>

                <form onSubmit={handleSubmit} className="mt-7 space-y-5">
                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <label className="mb-2 block text-sm font-semibold">
                        Full name *
                      </label>
                      <div className="relative">
                        <FaUser className="absolute left-4 top-4 text-gray-400" />
                        <input
                          required
                          name="name"
                          value={form.name}
                          onChange={handleChange}
                          placeholder="Your name"
                          className={`${inputClass} pl-11`}
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-semibold">
                        Email address *
                      </label>
                      <div className="relative">
                        <FaEnvelope className="absolute left-4 top-4 text-gray-400" />
                        <input
                          required
                          type="email"
                          name="email"
                          value={form.email}
                          onChange={handleChange}
                          placeholder="you@example.com"
                          className={`${inputClass} pl-11`}
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      Company or brand
                    </label>
                    <input
                      name="company"
                      value={form.company}
                      onChange={handleChange}
                      placeholder="Your company or brand name"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      Website or social media link
                    </label>
                    <input
                      name="website"
                      value={form.website}
                      onChange={handleChange}
                      placeholder="https://"
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      Industry
                    </label>
                    <input
                      name="industry"
                      value={form.industry}
                      onChange={handleChange}
                      placeholder="e.g. Fashion, Beauty, Technology, Food"
                      className={inputClass}
                    />
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <label className="mb-2 block text-sm font-semibold">
                        Content type *
                      </label>
                      <select
                        required
                        name="contentType"
                        value={form.contentType}
                        onChange={handleChange}
                        className={inputClass}
                      >
                        <option value="">Select content type</option>
                        <option value="UGC videos">UGC videos</option>
                        <option value="Product photography">
                          Product photography
                        </option>
                        <option value="Testimonials">
                          Testimonials & experiences
                        </option>
                        <option value="Social media content">
                          Social media content
                        </option>
                        <option value="Promotional content">
                          Promotional content
                        </option>
                        <option value="Multiple formats">
                          Multiple formats
                        </option>
                        <option value="Other">Other</option>
                      </select>
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-semibold">
                        Target platform
                      </label>
                      <select
                        name="platform"
                        value={form.platform}
                        onChange={handleChange}
                        className={inputClass}
                      >
                        <option value="">Select platform</option>
                        <option value="TikTok">TikTok</option>
                        <option value="Instagram">Instagram</option>
                        <option value="Facebook">Facebook</option>
                        <option value="YouTube">YouTube</option>
                        <option value="Multiple platforms">
                          Multiple platforms
                        </option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <label className="mb-2 block text-sm font-semibold">
                        Number of content pieces
                      </label>
                      <select
                        name="quantity"
                        value={form.quantity}
                        onChange={handleChange}
                        className={inputClass}
                      >
                        <option value="">Select quantity</option>
                        <option value="1 - 5">1 - 5</option>
                        <option value="6 - 10">6 - 10</option>
                        <option value="11 - 20">11 - 20</option>
                        <option value="Above 20">Above 20</option>
                        <option value="Not sure yet">Not sure yet</option>
                      </select>
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-semibold">
                        Estimated budget
                      </label>
                      <select
                        name="budget"
                        value={form.budget}
                        onChange={handleChange}
                        className={inputClass}
                      >
                        <option value="">Select budget</option>
                        <option value="Below ₦100,000">Below ₦100,000</option>
                        <option value="₦100,000 - ₦300,000">
                          ₦100,000 - ₦300,000
                        </option>
                        <option value="₦300,000 - ₦500,000">
                          ₦300,000 - ₦500,000
                        </option>
                        <option value="₦500,000 - ₦1,000,000">
                          ₦500,000 - ₦1,000,000
                        </option>
                        <option value="Above ₦1,000,000">
                          Above ₦1,000,000
                        </option>
                        <option value="Need a quote">Need a quote</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      Campaign details *
                    </label>
                    <textarea
                      required
                      name="message"
                      value={form.message}
                      onChange={handleChange}
                      rows={5}
                      placeholder="Describe your brand, the content you need and any specific requirements..."
                      className={inputClass}
                    />
                  </div>

                  <button
                    type="submit"
                    className="flex w-full items-center justify-center gap-2 rounded-xl px-6 py-4 text-sm font-bold text-white transition hover:opacity-90"
                    style={{ backgroundColor: RED }}
                  >
                    Submit Enquiry
                    <FaArrowRight />
                  </button>

                  <p className="text-center text-xs leading-5 text-gray-400">
                    Submitting this form does not automatically create or
                    launch a campaign.
                  </p>
                </form>
              </>
            )}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="bg-gray-50 px-5 py-20 sm:px-6">
        <div className="mx-auto max-w-4xl">
          <div className="text-center">
            <p
              className="text-sm font-bold uppercase tracking-wider"
              style={{ color: RED }}
            >
              FAQs
            </p>

            <h2 className="mt-3 text-3xl font-extrabold sm:text-4xl">
              Frequently asked questions
            </h2>
          </div>

          <div className="mt-10 space-y-4">
            {faqs.map((faq) => (
              <details
                key={faq.question}
                className="group rounded-xl border border-gray-100 bg-white p-5"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-bold">
                  {faq.question}
                  <span
                    className="text-xl transition group-open:rotate-45"
                    style={{ color: RED }}
                  >
                    +
                  </span>
                </summary>

                <p className="mt-4 text-sm leading-7 text-gray-600">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="px-5 py-20 sm:px-6">
        <div
          className="mx-auto max-w-7xl rounded-3xl px-6 py-14 text-center sm:px-12"
          style={{ backgroundColor: RED }}
        >
          <h2 className="text-3xl font-extrabold text-white sm:text-4xl">
            Give your brand a story people can connect with.
          </h2>

          <p className="mx-auto mt-5 max-w-2xl leading-7 text-white/90">
            Tell us what you want to create. Let's plan a content campaign
            around your brand.
          </p>

          <a
            href="#request"
            className="mt-8 inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-bold transition hover:bg-gray-100"
            style={{ color: RED }}
          >
            Request Content
            <FaArrowRight />
          </a>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-100 px-6 py-8">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 text-sm text-gray-500 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} TryGrowth. All rights reserved.
          </p>
          <div className="flex gap-5">
            <a href="/wallet" className="hover:text-gray-800">
              Wallet
            </a>
            <a href="/#faq" className="hover:text-gray-800">
              FAQ
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}