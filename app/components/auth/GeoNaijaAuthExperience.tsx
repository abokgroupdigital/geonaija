"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState, type FocusEvent, type FormEvent } from "react";
import { SignIn, SignUp, useAuth } from "@clerk/nextjs";
import AuthFrame from "@/app/components/AuthFrame";
import { focusFromField, gazeFromLength, isPasswordField, resolveMascotFocus, type FieldInfo, type MascotFocus } from "@/lib/auth-focus";
import MascotLite from "./MascotLite";
import { useMascotRenderer, useReducedMotion } from "./mascot-env";
import "./geo-naija-auth.css";

const GeoNaijaMascot = dynamic(() => import("./GeoNaijaMascot"), {
  ssr: false,
  loading: () => <div className="mascot-loading">Exploring Nigeria…</div>,
});

const COPY = {
  "sign-in": { eyebrow: "WELCOME BACK", title: "Continue your journey.", text: "Sign in to your GeoNaija account to continue exploring.", what: "sign-in" },
  "sign-up": { eyebrow: "JOIN GEONAIJA", title: "Start your journey.", text: "Create your GeoNaija account to bookmark places and keep exploring.", what: "sign-up" },
} as const;

const asField = (el: EventTarget | null): (FieldInfo & { tag: string; value: string }) | null => {
  if (!(el instanceof HTMLElement)) return null;
  const i = el as HTMLInputElement;
  return { tag: el.tagName, type: i.type, name: i.name, id: i.id, autocomplete: i.autocomplete, value: i.value ?? "" };
};

export default function GeoNaijaAuthExperience({ mode, admin = false }: { mode: "sign-in" | "sign-up"; admin?: boolean }) {
  const copy = COPY[mode];
  const { isSignedIn } = useAuth(); // Clerk's own confirmation: the only source of "success"
  const env = useMascotRenderer();
  const reducedMotion = useReducedMotion();
  const [failed, setFailed] = useState(false); // the 3D scene threw: fall back to 2D
  const renderer = env === "pending" ? "pending" : failed ? "lite" : env;

  const [focus, setFocus] = useState<MascotFocus>("idle");
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [gaze, setGaze] = useState(0);
  const mascotFocus = resolveMascotFocus(focus, isSignedIn);

  const form = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [onScreen, setOnScreen] = useState(true);
  const [tabVisible, setTabVisible] = useState(true);

  // Watch the real Clerk form for the "show password" switch (Clerk flips the input's type between password and text).
  useEffect(() => {
    const box = form.current;
    if (!box) return;
    const check = () => {
      const pw = Array.from(box.querySelectorAll<HTMLInputElement>("input")).find((i) => isPasswordField({ name: i.name, id: i.id, autocomplete: i.autocomplete, type: i.type }));
      setPasswordVisible(Boolean(pw) && pw!.type === "text");
    };
    const mo = new MutationObserver(check);
    mo.observe(box, { subtree: true, childList: true, attributes: true, attributeFilter: ["type"] });
    return () => mo.disconnect();
  }, []);

  // Stop drawing frames while the page is in a background tab or the mascot is scrolled out of view (saves battery on phones).
  useEffect(() => {
    const el = stage.current;
    const io = el && "IntersectionObserver" in window ? new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting), { threshold: 0.05 }) : null;
    if (el && io) io.observe(el);
    const vis = () => setTabVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", vis);
    return () => { io?.disconnect(); document.removeEventListener("visibilitychange", vis); };
  }, [renderer]);

  const onFocus = (e: FocusEvent<HTMLDivElement>) => {
    const f = asField(e.target);
    const next = f && focusFromField(f);
    if (!next) return;
    setFocus(next);
    setGaze(next === "email" ? gazeFromLength(f.value.length) : 0);
  };
  const onBlur = (e: FocusEvent<HTMLDivElement>) => {
    const to = e.relatedTarget;
    const f = asField(to);
    if (f && focusFromField(f)) return; // another field takes over in onFocus
    // The "show password" eye button sits next to the password input: pressing it must not make the mascot forget where we are.
    const group = to instanceof HTMLElement ? to.parentElement?.closest('[class*="cl-formField"]') : null;
    const pw = group?.querySelector("input");
    if (pw && isPasswordField({ name: pw.name, id: pw.id, autocomplete: pw.autocomplete, type: pw.type })) return;
    setFocus("idle");
  };
  const onInput = (e: FormEvent<HTMLDivElement>) => {
    const f = asField(e.target);
    if (f && focusFromField(f) === "email") setGaze(gazeFromLength(f.value.length));
  };

  const active = onScreen && tabVisible;
  const appearance = {
    variables: { colorPrimary: "#176B43", borderRadius: "0.75rem", fontFamily: "inherit" },
    elements: {
      rootBox: "geonaija-clerk-root",
      cardBox: "geonaija-clerk-cardbox",
      card: "geonaija-clerk-card",
      // Admin accounts are not self-service, so the admin address hides "Sign up".
      ...(admin ? { footerAction: { display: "none" } } : {}),
    },
  };

  return (
    <main className="geonaija-auth" data-mode={mode}>
      <section className="auth-hero">
        <div className="auth-brand">
          <Link href="/" aria-label="GeoNaija home"><span className="auth-brand-name">GeoNaija</span></Link>
          <span>EXPLORE. DISCOVER. KNOW NIGERIA.</span>
        </div>

        <div className="auth-mascot-area">
          <div ref={stage} className="mascot-stage" data-renderer={renderer} data-focus={mascotFocus} data-pw-visible={passwordVisible ? "true" : "false"}>
            {renderer === "pending" && <div className="mascot-loading">Exploring Nigeria…</div>}
            {renderer === "3d" && <GeoNaijaMascot focus={mascotFocus} passwordVisible={passwordVisible} gaze={gaze} active={active} reducedMotion={reducedMotion} onFail={() => setFailed(true)} />}
            {renderer === "lite" && <MascotLite focus={mascotFocus} passwordVisible={passwordVisible} />}
          </div>
          <h2>Explore Nigeria.</h2>
          <p>Discover the people, places, resources, education and opportunities that make Nigeria extraordinary.</p>
        </div>

        <div className="auth-footer">Your gateway to discovering Nigeria.</div>
      </section>

      <section className="auth-form-area">
        <div className="auth-form-container">
          <div className="auth-heading">
            <span>{admin ? "GEONAIJA ADMINISTRATION" : copy.eyebrow}</span>
            <h1>{admin ? "Admin sign-in." : copy.title}</h1>
            <p>{admin ? "Authorised administrators only." : copy.text}</p>
          </div>

          {/* Clerk owns everything inside this box: sign-in, sign-up, password reset, verification codes and Google. We only listen. */}
          <div ref={form} className="clerk-login" onFocus={onFocus} onBlur={onBlur} onInput={onInput}>
            <AuthFrame what={copy.what}>
              {mode === "sign-in"
                ? <SignIn appearance={appearance} />
                : <SignUp routing="path" path="/sign-up" signInUrl="/sign-in" fallbackRedirectUrl="/profile" appearance={appearance} />}
            </AuthFrame>
          </div>

          <p className="auth-security">Secure authentication powered by Clerk.</p>
        </div>
      </section>
    </main>
  );
}
