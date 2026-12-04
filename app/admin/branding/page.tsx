import prisma from "@/lib/prisma";
import { saveBrandingAction } from "../actions";
import { Card, Field, btnCls, inputCls } from "../_ui";
import { SOCIAL_KEYS, parseSocialLinks } from "@/lib/content";

export default async function AdminBranding() {
  const b = await prisma.brandingConfig.findUnique({ where: { id: "main" } });
  const social = parseSocialLinks(b?.socialLinks);
  const v = {
    siteName: b?.siteName ?? "GeoNaija", siteDescription: b?.siteDescription ?? "The Ultimate Platform for Nigerian States, Governance, and Culture",
    primaryColor: b?.primaryColor ?? "#0A5C36", secondaryColor: b?.secondaryColor ?? "#D4A017",
  };
  return (
    <div className="space-y-4 text-sm">
      <h1 className="font-display text-xl font-bold text-ink">Branding &amp; settings</h1>
      <p className="text-muted">Site name, description and the two brand colours apply to the whole public site as soon as you save (the primary colour and the gold accent follow your choice; a few fixed-colour elements, like the home-page header, keep their design).</p>
      <form action={saveBrandingAction} className="space-y-4">
        <Card title="Identity">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Site name"><input name="siteName" required defaultValue={v.siteName} className={inputCls} /></Field>
            <Field label="Description"><input name="siteDescription" required defaultValue={v.siteDescription} className={inputCls} /></Field>
            <Field label="Primary colour" hint="Like #0A5C36"><input name="primaryColor" defaultValue={v.primaryColor} className={inputCls} /></Field>
            <Field label="Secondary colour"><input name="secondaryColor" defaultValue={v.secondaryColor} className={inputCls} /></Field>
            <Field label="Logo (light background) URL"><input name="logoLightUrl" defaultValue={b?.logoLightUrl ?? ""} className={inputCls} /></Field>
            <Field label="Logo (dark background) URL"><input name="logoDarkUrl" defaultValue={b?.logoDarkUrl ?? ""} className={inputCls} /></Field>
            <Field label="Favicon URL"><input name="faviconUrl" defaultValue={b?.faviconUrl ?? ""} className={inputCls} /></Field>
          </div>
        </Card>
        <Card title="Contact & social">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Contact email"><input type="email" name="contactEmail" defaultValue={b?.contactEmail ?? ""} className={inputCls} /></Field>
            <Field label="Phone"><input name="phoneNumber" defaultValue={b?.phoneNumber ?? ""} className={inputCls} /></Field>
            {SOCIAL_KEYS.map((k) => <Field key={k} label={`${k[0].toUpperCase()}${k.slice(1)} (https)`}><input name={k} defaultValue={social[k] ?? ""} className={inputCls} /></Field>)}
          </div>
        </Card>
        <button className={btnCls}>Save settings</button>
      </form>
    </div>
  );
}
