"use client";

import { useState } from "react";
import Link from "next/link";
import { submitContactMessage } from "../actions";

export default function ContactForm() {
  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "" });
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("sending");
    await submitContactMessage(form);
    setStatus("sent");
  }

  return (
    <main className="min-h-screen bg-page">
      <nav className="flex h-11 items-center justify-between bg-primary px-5 sm:px-8">
        <Link href="/" className="font-display text-base font-bold text-white">
          Geo<span className="text-gold">Naija</span>
        </Link>
        <div className="hidden gap-4 sm:flex">
          <Link href="/" className="text-xs font-medium text-white/70 hover:text-white">Home</Link>
          <Link href="/support" className="text-xs font-medium text-white/70 hover:text-white">Support</Link>
          <Link href="/contact" className="border-b-2 border-gold pb-0.5 text-xs font-medium text-white">Contact</Link>
        </div>
      </nav>

      <div className="mx-auto max-w-lg p-5 sm:p-10">
        <h1 className="font-display text-2xl font-bold text-ink">Contact Us</h1>
        <p className="mt-2 text-sm text-muted">
          Spotted an error, have a question, or want to reach the team? Send a message below.
        </p>

        {status === "sent" ? (
          <div className="mt-6 rounded-lg border border-primary bg-mint p-4 text-sm text-primary">
            Thanks — your message has been received.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-3">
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
    </main>
  );
}