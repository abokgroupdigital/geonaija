"use client";

import { useState } from "react";
import Link from "next/link";
import { submitContactMessage } from "../actions";

type Department = {
  title: string;
  description: string;
  email: string;
  extra?: string;
  topics?: string[];
};

const departments: Department[] = [
  {
    title: "Customer Support",
    description: "For users having issues with the website.",
    email: "support@geonaija.com",
    extra: "Response time: within 24 hours",
  },
  {
    title: "Schools & Institutions",
    description: "For schools that want GeoNaija for teaching.",
    email: "schools@geonaija.com",
    topics: ["School partnerships", "Teacher training", "Student access", "Educational packages"],
  },
  {
    title: "Government Relations",
    description: "For ministries, agencies and state governments.",
    email: "government@geonaija.com",
    topics: ["Data collaboration", "Educational initiatives", "State information updates", "National partnerships"],
  },
  {
    title: "Business & Partnerships",
    description: "For companies and organizations.",
    email: "partnerships@geonaija.com",
    topics: ["Sponsorship", "Collaborations", "Corporate partnerships"],
  },
  {
    title: "Investors",
    description: "Dedicated contact for funding.",
    email: "investors@geonaija.com",
    topics: ["Investment opportunities", "Pitch deck requests", "Financial information"],
  },
];

export default function ContactForm() {
  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "" });
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("sending");
    try {
      const res = await submitContactMessage(form);
      setStatus(res.success ? "sent" : "error");
    } catch {
      setStatus("error");
    }
  }

  return (
    <main className="min-h-screen bg-page">
      <nav className="flex h-11 items-center justify-between bg-primary px-5 sm:px-8">
        <Link href="/" className="font-display text-base font-bold text-white">
          Geo<span className="text-gold">Naija</span>
        </Link>
        <div className="hidden gap-4 sm:flex">
          <Link href="/" className="text-xs font-medium text-white/70 hover:text-white">Home</Link>
          <Link href="/states" className="text-xs font-medium text-white/70 hover:text-white">States</Link>
          <Link href="/support" className="text-xs font-medium text-white/70 hover:text-white">Support</Link>
          <Link href="/contact" className="border-b-2 border-gold pb-0.5 text-xs font-medium text-white">Contact</Link>
        </div>
      </nav>

      <div className="mx-auto max-w-3xl p-5 sm:p-10">
        <h1 className="font-display text-2xl font-bold text-ink">Contact Us</h1>
        <p className="mt-2 text-sm text-muted">
          Reach the right team directly, or send a general message below.
        </p>

        {/* General Enquiries */}
        <div className="mt-8 rounded-lg border border-border bg-white p-5">
          <h2 className="font-display text-base font-semibold text-ink">General Enquiries</h2>
          <p className="mt-1 text-sm text-muted">
            For anyone with general questions —{" "}
            <a href="mailto:hello@geonaija.com" className="font-medium text-primary hover:underline">
              hello@geonaija.com
            </a>
            , or use the form below.
          </p>

          {status === "sent" ? (
            <div className="mt-4 rounded-lg border border-primary bg-mint p-4 text-sm text-primary">
              Thanks — your message has been received.
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-3">
              <input
                required
                placeholder="Your name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="rounded-md border border-border bg-white px-3 py-2 text-sm text-ink outline-none focus:border-primary"
              />
              <input
                required
                type="email"
                placeholder="Your email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="rounded-md border border-border bg-white px-3 py-2 text-sm text-ink outline-none focus:border-primary"
              />
              <input
                required
                placeholder="Subject"
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                className="rounded-md border border-border bg-white px-3 py-2 text-sm text-ink outline-none focus:border-primary"
              />
              <textarea
                required
                placeholder="Your message"
                rows={5}
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                className="rounded-md border border-border bg-white px-3 py-2 text-sm text-ink outline-none focus:border-primary"
              />
              {status === "error" && (
                <p role="alert" className="text-sm text-red-700">We could not send your message. Please check your details and try again.</p>
              )}
              <button
                type="submit"
                disabled={status === "sending"}
                className="rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark disabled:opacity-60"
              >
                {status === "sending" ? "Sending…" : "Send message"}
              </button>
            </form>
          )}
        </div>

        {/* Other departments */}
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {departments.map((d) => (
            <div key={d.email} className="rounded-lg border border-border bg-white p-4">
              <h3 className="font-display text-sm font-semibold text-ink">{d.title}</h3>
              <p className="mt-1 text-xs text-muted">{d.description}</p>
              <a href={`mailto:${d.email}`} className="mt-2 block text-sm font-medium text-primary hover:underline">
                {d.email}
              </a>
              {d.extra && <p className="mt-1 text-xs text-body">{d.extra}</p>}
              {d.topics && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {d.topics.map((t) => (
                    <span key={t} className="rounded-full bg-mint px-2 py-0.5 text-[10px] font-medium text-primary">
                      {t}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      <footer className="border-t border-border bg-white px-5 py-4 text-center sm:px-8">
        <div className="flex justify-center gap-4 text-xs text-muted">
          <Link href="/about" className="hover:text-primary">About</Link>
          <Link href="/support" className="hover:text-primary">Support</Link>
          <Link href="/contact" className="hover:text-primary">Contact</Link>
        </div>
      </footer>
    </main>
  );
}