import Link from "next/link";
import prisma from "@/lib/prisma";
import { newsToggleAction, saveNewsAction } from "../actions";
import { Card, Field, btnCls, btnGhostCls, inputCls } from "../_ui";
import { NEWS_CATEGORIES } from "@/lib/content";
import { formatDate } from "@/lib/news";

export default async function AdminNews({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  const { edit } = await searchParams;
  const [articles, states] = await Promise.all([
    prisma.newsArticle.findMany({ orderBy: { createdAt: "desc" }, take: 100 }),
    prisma.state.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ]);
  const a = articles.find((x) => x.id === edit);
  const op = (id: string, name: string, label: string) => (
    <form action={newsToggleAction}><input type="hidden" name="id" value={id} /><button name="op" value={name} className={btnGhostCls}>{label}</button></form>
  );
  return (
    <div className="space-y-5 text-sm">
      <h1 className="font-display text-xl font-bold text-ink">News</h1>
      <Card title={a ? `Edit: ${a.title}` : "New article"}>
        <form action={saveNewsAction} className="grid gap-3 sm:grid-cols-2" key={a?.id ?? "new"}>
          {a && <input type="hidden" name="id" value={a.id} />}
          <div className="sm:col-span-2"><Field label="Title"><input name="title" required defaultValue={a?.title} className={inputCls} /></Field></div>
          <Field label="Category"><select name="category" defaultValue={a?.category ?? "General"} className={inputCls}>{NEWS_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
          <Field label="State (optional)"><select name="stateId" defaultValue={a?.stateId ?? ""} className={inputCls}><option value="">— none —</option>{states.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>
          <div className="sm:col-span-2"><Field label="Summary" hint="One or two sentences shown on the news list."><textarea name="summary" rows={2} defaultValue={a?.summary ?? ""} className={inputCls} /></Field></div>
          <div className="sm:col-span-2"><Field label="Story" hint="Plain text. Leave a blank line between paragraphs."><textarea name="content" rows={10} required defaultValue={a?.content} className={inputCls} /></Field></div>
          <Field label="Image URL (https or /images/…)"><input name="imageUrl" defaultValue={a?.imageUrl ?? ""} className={inputCls} /></Field>
          <Field label="Image credit"><input name="imageCredit" defaultValue={a?.imageCredit ?? ""} className={inputCls} /></Field>
          <Field label="Source name"><input name="source" defaultValue={a?.source ?? ""} className={inputCls} /></Field>
          <Field label="Source link (https)"><input name="sourceUrl" defaultValue={a?.sourceUrl ?? ""} className={inputCls} /></Field>
          <Field label="Web address ending" hint="Optional. Made from the title if empty."><input name="slug" defaultValue={a?.slug ?? ""} className={inputCls} /></Field>
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <label className="flex items-center gap-1.5"><input type="checkbox" name="isBreaking" defaultChecked={a?.isBreaking} /> Breaking</label>
            <label className="flex items-center gap-1.5"><input type="checkbox" name="isPinned" defaultChecked={a?.isPinned} /> Pinned</label>
            <label className="flex items-center gap-1.5 font-semibold"><input type="checkbox" name="publish" defaultChecked={a?.isPublished} /> Published</label>
          </div>
          <div className="flex gap-2 sm:col-span-2"><button className={btnCls}>{a ? "Save changes" : "Save article"}</button>{a && <Link href="/admin/news" className={btnGhostCls}>Cancel</Link>}</div>
        </form>
      </Card>
      <Card title={`Articles (${articles.length})`}>
        {articles.length === 0 && <p className="text-muted">Nothing yet.</p>}
        <ul className="divide-y divide-border">
          {articles.map((x) => (
            <li key={x.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <div className="min-w-0">
                <p className="truncate font-medium text-ink">{x.title}</p>
                <p className="text-xs text-muted">{x.category} · {x.isPublished ? `published ${formatDate(x.publishedAt)}` : "draft"}{x.isBreaking ? " · breaking" : ""}{x.isPinned ? " · pinned" : ""}</p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <Link href={`/admin/news?edit=${x.id}`} className={btnGhostCls}>Edit</Link>
                {op(x.id, x.isPublished ? "unpublish" : "publish", x.isPublished ? "Unpublish" : "Publish")}
                {op(x.id, "pin", x.isPinned ? "Unpin" : "Pin")}
                {op(x.id, "breaking", x.isBreaking ? "Not breaking" : "Breaking")}
                {op(x.id, "delete", "Delete")}
              </div>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
