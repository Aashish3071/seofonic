"use client";

/**
 * Content and Calendar (PRD FR-007 to FR-012): the 30-day plan, briefs,
 * drafts, the editor with versions and approval, and publishing to any
 * kind of site. AI parts are switched off, with the key to add, when no AI
 * key is set. Nothing is shown as live until the site answered or the page
 * opened.
 */
import { useEffect, useMemo, useState } from "react";
import { Download, Loader2, Plus, Sparkles } from "lucide-react";
import type { ArticleRecord, PlanItem, PublishingDestination, SiteBuilder, WorkspaceState } from "@/lib/types";
import { AI_KEYS_NOTE, PLAN_SOURCE_LABEL, articleStatus } from "@/lib/content/labels";
import { NOT_MEASURED } from "@/lib/content/qa";
import { exportArticle } from "@/lib/content/exportFile";
import { markdownToHtml } from "@/lib/content/markdown";
import { modeOf, preauthorized } from "@/lib/agent/modes";
import { BUILDER_NAMES, CONNECT_FORMS, SITE_BUILDERS, builderShown, isSiteBuilder, sendsToSite } from "@/lib/content/destination";

/** The same limits the checks use (src/lib/engine/drafts.ts). */
const TITLE = { min: 25, max: 65 };
const DESCRIPTION = { min: 70, max: 160 };

type Merge = (patch: Partial<WorkspaceState>) => void;

function useApi(workspaceId: string, merge: Merge) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  async function call(url: string, body: Record<string, unknown>, label: string) {
    setBusy(label);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "x-workspace": workspaceId, "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      const patch: Partial<WorkspaceState> = {};
      if (Array.isArray(data.articles)) patch.articles = data.articles;
      if ("contentPlan" in data) patch.contentPlan = data.contentPlan ?? undefined;
      if ("publishing" in data) patch.publishing = data.publishing ?? undefined;
      if (typeof data.monthlyArticlesUsed === "number") {
        patch.monthlyArticlesUsed = data.monthlyArticlesUsed;
        patch.articlesMonth = data.articlesMonth;
      }
      if (Object.keys(patch).length) merge(patch);
      if (!res.ok) setError(data.error ?? data.message ?? "That didn’t work. Try again.");
      else if (typeof data.message === "string") setNotice(data.message);
      return res.ok ? data : null;
    } catch {
      setError("Seofonic couldn’t be reached. Check your connection and try again.");
      return null;
    } finally {
      setBusy(null);
    }
  }
  return { busy, error, notice, call };
}

const dateLabel = (d: string | null | undefined) =>
  d
    ? new Date(d + "T00:00:00Z").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" })
    : "No date";

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

function download(name: string, type: string, body: string) {
  const url = URL.createObjectURL(new Blob([body], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

interface Props {
  state: WorkspaceState;
  workspaceId: string;
  readOnly: boolean;
  /** The AI model that would write, or null when no AI key is set. */
  aiProvider: string | null;
  onState: (fn: (prev: WorkspaceState) => WorkspaceState) => void;
}

export function ContentModule({ state, workspaceId, readOnly, aiProvider, onState }: Props) {
  const merge: Merge = (patch) => onState((prev) => ({ ...prev, ...patch }));
  const api = useApi(workspaceId, merge);
  const [selected, setSelected] = useState<string | null>(null);
  const live = state.articles.filter((a) => a.state !== "archived");
  const archived = state.articles.filter((a) => a.state === "archived");
  const article = state.articles.find((a) => a.id === selected) ?? null;

  async function startArticle(body: { itemId?: string; topic?: string }) {
    const data = await api.call("/api/content", { action: "start_article", ...body }, "start");
    if (data?.articles?.[0]) setSelected(data.articles[0].id);
  }

  return (
    <div className="contentDesk">
      {!aiProvider && <p className="contentNote">{AI_KEYS_NOTE} Planning, editing, approval and publishing work without it.</p>}
      {api.error && <p className="actionError" role="alert">{api.error}</p>}
      {api.notice && <p className="contentNotice" role="status">{api.notice}</p>}

      {article ? (
        <ArticleEditor
          key={article.id}
          article={article}
          state={state}
          api={api}
          readOnly={readOnly}
          aiProvider={aiProvider}
          onClose={() => setSelected(null)}
        />
      ) : (
        <>
          <PlanSection state={state} api={api} readOnly={readOnly} onStart={startArticle} onOpen={setSelected} />
          <section className="contentSection">
            <h2>Articles</h2>
            {live.length ? (
              <ul className="contentList">
                {live.map((a) => (
                  <li key={a.id}>
                    <button className="contentRow" onClick={() => setSelected(a.id)}>
                      <span className="contentRow__title">{a.title}</span>
                      <span className="contentRow__meta">
                        {articleStatus(a)} · {dateLabel(a.scheduledDate)} · {a.wordCount.toLocaleString("en")} words
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="wsMuted">No articles yet. Start one from the plan, or from a topic of your own below.</p>
            )}
            <OwnTopic disabled={readOnly || !!api.busy} onStart={(topic) => startArticle({ topic })} />
            {archived.length > 0 && (
              <details className="contentDetails">
                <summary>Archived ({archived.length})</summary>
                <ul className="contentList">
                  {archived.map((a) => (
                    <li key={a.id}>
                      <button className="contentRow" onClick={() => setSelected(a.id)}>
                        <span className="contentRow__title">{a.title}</span>
                        <span className="contentRow__meta">Archived</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </section>
          <DestinationSection state={state} api={api} readOnly={readOnly} workspaceId={workspaceId} />
        </>
      )}
    </div>
  );
}

type Api = ReturnType<typeof useApi>;

function OwnTopic({ disabled, onStart }: { disabled: boolean; onStart: (topic: string) => void }) {
  const [topic, setTopic] = useState("");
  return (
    <form
      className="contentForm"
      onSubmit={(e) => {
        e.preventDefault();
        if (topic.trim().length >= 2) onStart(topic.trim());
        setTopic("");
      }}
    >
      <input aria-label="Article topic" placeholder="A topic or search of your own" value={topic} onChange={(e) => setTopic(e.target.value)} />
      <button className="wsBtn" disabled={disabled || topic.trim().length < 2}>
        <Plus size={14} /> Start article
      </button>
    </form>
  );
}

function PlanSection({
  state,
  api,
  readOnly,
  onStart,
  onOpen,
}: {
  state: WorkspaceState;
  api: Api;
  readOnly: boolean;
  onStart: (body: { itemId: string }) => void;
  onOpen: (id: string) => void;
}) {
  const plan = state.contentPlan;
  const [topic, setTopic] = useState("");
  const [date, setDate] = useState("");
  const disabled = readOnly || !!api.busy;
  return (
    <section className="contentSection">
      <div className="contentSection__head">
        <div>
          <h2>30-day plan</h2>
          <p className="wsMuted">
            {plan
              ? `${dateLabel(plan.from)} to ${dateLabel(plan.to)}. Built ${when(plan.createdAt)}.`
              : "Seofonic plans articles from your own data: searches your site shows up for without a good page, questions AI answers cite competitors for, and keywords no page covers."}
          </p>
        </div>
        <button
          className="wsBtn wsBtn--primary"
          disabled={disabled}
          onClick={() => api.call("/api/content", { action: "build_plan" }, "plan")}
        >
          {api.busy === "plan" && <Loader2 size={14} className="animate-spin" />}
          {plan ? "Rebuild plan" : "Build plan"}
        </button>
      </div>
      {plan && plan.basis.length > 0 && (
        <ul className="contentBasis">
          {plan.basis.map((b) => (
            <li key={b}>{b}</li>
          ))}
        </ul>
      )}
      {plan && plan.items.length > 0 && (
        <ul className="contentList">
          {plan.items.map((item) => (
            <PlanRow key={item.id} item={item} api={api} disabled={disabled} onStart={onStart} onOpen={onOpen} />
          ))}
        </ul>
      )}
      {plan && (
        <form
          className="contentForm"
          onSubmit={(e) => {
            e.preventDefault();
            void api
              .call("/api/content", { action: "add_plan_item", topic: topic.trim(), publishDate: date }, "add")
              .then((ok) => ok && (setTopic(""), setDate("")));
          }}
        >
          <input aria-label="Topic to add" placeholder="Add a topic" value={topic} onChange={(e) => setTopic(e.target.value)} />
          <input aria-label="Publish date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          <button className="wsBtn" disabled={disabled || topic.trim().length < 2 || !date}>
            <Plus size={14} /> Add
          </button>
        </form>
      )}
      {plan && <p className="wsMuted contentSmall">Rebuilding keeps topics you started, skipped or added, and replaces the rest with the current best topics.</p>}
    </section>
  );
}

function PlanRow({
  item,
  api,
  disabled,
  onStart,
  onOpen,
}: {
  item: PlanItem;
  api: Api;
  disabled: boolean;
  onStart: (body: { itemId: string }) => void;
  onOpen: (id: string) => void;
}) {
  const update = (body: Record<string, unknown>) =>
    api.call("/api/content", { action: "update_plan_item", itemId: item.id, ...body }, "item");
  return (
    <li className="planRow" data-status={item.status}>
      <input
        aria-label={`Date for ${item.topic}`}
        type="date"
        value={item.publishDate}
        disabled={disabled || item.status === "done"}
        onChange={(e) => e.target.value && void update({ publishDate: e.target.value })}
      />
      <div className="planRow__main">
        <p className="contentRow__title">{item.topic}</p>
        <details>
          <summary>
            {PLAN_SOURCE_LABEL[item.source.kind]} · {item.intent}
            {item.status === "skipped" ? " · skipped" : item.status === "done" ? " · live" : ""}
          </summary>
          <p className="wsMuted">{item.source.why}</p>
        </details>
      </div>
      <div className="planRow__actions">
        {item.articleId ? (
          <button className="wsBtn" onClick={() => onOpen(item.articleId!)}>
            Open article
          </button>
        ) : item.status === "skipped" ? (
          <button className="wsBtn wsBtn--quiet" disabled={disabled} onClick={() => void update({ status: "planned" })}>
            Bring back
          </button>
        ) : (
          <>
            <button className="wsBtn wsBtn--primary" disabled={disabled} onClick={() => onStart({ itemId: item.id })}>
              Start article
            </button>
            <button className="wsBtn wsBtn--quiet" disabled={disabled} onClick={() => void update({ status: "skipped" })}>
              Skip
            </button>
            {item.source.kind === "user" && (
              <button
                className="wsBtn wsBtn--quiet"
                disabled={disabled}
                onClick={() => void api.call("/api/content", { action: "remove_plan_item", itemId: item.id }, "item")}
              >
                Remove
              </button>
            )}
          </>
        )}
      </div>
    </li>
  );
}

function Count({ value, min, max }: { value: string; min: number; max: number }) {
  const n = value.trim().length;
  return (
    <span className="contentCount" data-ok={n >= min && n <= max || undefined}>
      {n} of {min} to {max} characters
    </span>
  );
}

function ArticleEditor({
  article,
  state,
  api,
  readOnly,
  aiProvider,
  onClose,
}: {
  article: ArticleRecord;
  state: WorkspaceState;
  api: Api;
  readOnly: boolean;
  aiProvider: string | null;
  onClose: () => void;
}) {
  const fromArticle = () => ({
    title: article.title,
    seoTitle: article.seoTitle,
    metaDescription: article.metaDescription,
    slug: article.slug,
    bodyMarkdown: article.bodyMarkdown,
    sources: article.sources.join("\n"),
  });
  const [form, setForm] = useState(fromArticle);
  // A fresh copy from the server (a save, a draft, a restore) replaces the form.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => setForm(fromArticle()), [article.updatedAt]);
  const saved = fromArticle();
  const dirty = (Object.keys(form) as (keyof typeof form)[]).some((k) => form[k] !== saved[k]);
  const archived = article.state === "archived";
  const isLive = article.state === "published";
  const disabled = readOnly || !!api.busy;
  const editable = !disabled && !archived;
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const act = (action: string, extra: Record<string, unknown> = {}, label = action) =>
    api.call("/api/content", { action, articleId: article.id, ...extra }, label);
  const save = () =>
    act("save_article", {
      title: form.title,
      seoTitle: form.seoTitle,
      metaDescription: form.metaDescription,
      slug: form.slug,
      bodyMarkdown: form.bodyMarkdown,
      sources: form.sources.split("\n").map((s) => s.trim()).filter(Boolean),
    }, "save");
  const month = new Date().toISOString().slice(0, 7);
  const used = state.articlesMonth === month ? state.monthlyArticlesUsed : 0;
  const brief = article.brief;
  const qa = article.qa;
  // Seofonic can send it itself: by webhook or through the connected site builder.
  const webhookSet = sendsToSite(state.publishing);
  // In advisory mode Seofonic sends nothing, so articles go out by hand.
  const advisory = modeOf(state) === "advisory";
  const webhook = webhookSet && !advisory;
  const autoPublish = webhook && preauthorized(state).autoPublish;

  return (
    <section className="contentSection articleEditor">
      <div className="contentSection__head">
        <div>
          <button className="wsBtn wsBtn--quiet" onClick={onClose}>
            Back to plan and articles
          </button>
          <h2>{article.title}</h2>
          <p className="wsMuted">
            {articleStatus(article)}
            {article.draftedBy ? ` · ${article.draftedBy}` : ""}
            {article.approval ? ` · Approved by ${article.approval.by}, ${when(article.approval.at)}` : ""}
          </p>
        </div>
      </div>

      {brief && (
        <details className="contentDetails" open={!article.bodyMarkdown}>
          <summary>Brief</summary>
          <dl className="briefList">
            <dt>Why this article</dt>
            <dd>{brief.reason}</dd>
            <dt>What the searcher wants</dt>
            <dd>{brief.searcherNeed}</dd>
            {brief.relatedSearches.length > 0 && (
              <>
                <dt>Related searches</dt>
                <dd>{brief.relatedSearches.join(" · ")}</dd>
              </>
            )}
            <dt>Your pages to link to</dt>
            <dd>
              {brief.internalLinks.length
                ? brief.internalLinks.map((l) => (
                    <span key={l.url} className="briefLink">
                      {l.title} <code>{l.url}</code>
                    </span>
                  ))
                : "None of the pages Seofonic has read are about this yet."}
            </dd>
            <dt>Outline</dt>
            <dd>
              {brief.outline.length ? (
                <ol>
                  {brief.outline.map((h) => (
                    <li key={h}>{h}</li>
                  ))}
                </ol>
              ) : (
                (brief.note ?? (aiProvider ? "No outline yet." : "No outline yet. Write your own sections in the draft."))
              )}
            </dd>
            {brief.checks.length > 0 && (
              <>
                <dt>Checks the AI parts passed{brief.aiProvider ? ` (${brief.aiProvider})` : ""}</dt>
                <dd>{brief.checks.join(" · ")}</dd>
              </>
            )}
          </dl>
          {aiProvider && editable && (
            <button className="wsBtn" disabled={disabled} onClick={() => void api.call("/api/content/ai", { action: "write_brief", articleId: article.id }, "brief")}>
              {api.busy === "brief" ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
              {brief.outline.length ? "Write the outline again" : "Write outline, search title and description"}
            </button>
          )}
        </details>
      )}

      <div className="articleFields">
        <label>
          Headline
          <input value={form.title} onChange={set("title")} disabled={!editable} />
        </label>
        <label>
          Search title <Count value={form.seoTitle} {...TITLE} />
          <input value={form.seoTitle} onChange={set("seoTitle")} disabled={!editable} />
        </label>
        <label>
          Search description <Count value={form.metaDescription} {...DESCRIPTION} />
          <textarea rows={2} value={form.metaDescription} onChange={set("metaDescription")} disabled={!editable} />
        </label>
        <label>
          Address on your site
          <input value={form.slug} onChange={set("slug")} disabled={!editable} />
        </label>
        <label>
          Article (Markdown)
          <textarea rows={18} value={form.bodyMarkdown} onChange={set("bodyMarkdown")} disabled={!editable} className="articleBody" />
        </label>
        <label>
          Sources, one address per line
          <textarea rows={3} value={form.sources} onChange={set("sources")} disabled={!editable} />
        </label>
      </div>
      <div className="taskCard__actions">
        <button className="wsBtn wsBtn--primary" disabled={!editable || !dirty} onClick={() => void save()}>
          {api.busy === "save" && <Loader2 size={14} className="animate-spin" />}
          Save and check
        </button>
        {dirty && <span className="wsMuted">Unsaved changes</span>}
        {aiProvider && editable && !isLive && (
          <button
            className="wsBtn"
            disabled={disabled || dirty || used >= state.monthlyArticlesLimit}
            title={dirty ? "Save your changes first" : undefined}
            onClick={() => void api.call("/api/content/ai", { action: "write_draft", articleId: article.id }, "draft")}
          >
            {api.busy === "draft" ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
            {article.bodyMarkdown ? "Write a new AI draft" : "Write the draft with AI"}
          </button>
        )}
        {aiProvider && (
          <span className="wsMuted">
            AI drafts this month: {used} of {state.monthlyArticlesLimit}.
            {article.bodyMarkdown ? " A new draft keeps the current text as a version." : ""}
          </span>
        )}
      </div>
      {api.busy === "draft" && <p className="wsMuted">Writing the draft. This can take up to a minute.</p>}

      {(article.claimsToCheck?.length ?? 0) > 0 && (
        <div className="contentClaims">
          <h3>Sentences to check before publishing</h3>
          <p className="wsMuted">
            These have numbers that aren’t on your pages or in your verified profile, or cite research, surveys or experts. Check each is true, or change it.
          </p>
          <ul>
            {article.claimsToCheck!.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
          {article.claimsCheckedBy ? (
            <p className="wsMuted">Checked by {article.claimsCheckedBy.by}, {when(article.claimsCheckedBy.at)}.</p>
          ) : (
            <button className="wsBtn" disabled={!editable || dirty} onClick={() => void act("confirm_claims")}>
              I checked these and they’re true
            </button>
          )}
        </div>
      )}

      <div className="contentQa">
        <h3>
          Checks: {qa.weightedScore} out of 100 {qa.passed ? "· ready for approval" : "· needs 85 and no problems"}
        </h3>
        <p className="wsMuted">
          Relevance to the search {qa.relevance} · Readability {qa.readability ?? "not measured (too short)"} · On-page {qa.onPageSeo}
        </p>
        {qa.hardFailures.length > 0 && (
          <ul className="contentProblems">
            {qa.hardFailures.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        )}
        <details className="contentDetails">
          <summary>What a person still checks</summary>
          <ul>
            <li>Evidence: {NOT_MEASURED.factualEvidence}</li>
            <li>Search intent: {NOT_MEASURED.intent}</li>
            <li>Originality: {NOT_MEASURED.originality}</li>
          </ul>
        </details>
      </div>

      <div className="contentPublish">
        <h3>Approval and publishing</h3>
        <label className="contentInline">
          Publish date
          <input
            type="date"
            value={article.scheduledDate ?? ""}
            disabled={disabled || archived || isLive}
            onChange={(e) => void act("set_date", { date: e.target.value || null }, "date")}
          />
        </label>
        <div className="taskCard__actions">
          {!article.approval && !isLive && !archived && (
            <button className="wsBtn wsBtn--primary" disabled={disabled || dirty || !qa.passed} onClick={() => void act("approve")}>
              Approve
            </button>
          )}
          {article.approval && !isLive && (
            <button className="wsBtn wsBtn--quiet" disabled={disabled} onClick={() => void act("withdraw_approval")}>
              Withdraw approval
            </button>
          )}
          {article.approval && !isLive && webhook && (
            <button
              className="wsBtn wsBtn--primary"
              disabled={disabled}
              onClick={() => void api.call("/api/content/publish", { action: "publish", articleId: article.id }, "publish")}
            >
              {api.busy === "publish" && <Loader2 size={14} className="animate-spin" />}
              Publish now
            </button>
          )}
        </div>
        {article.state === "scheduled" && (
          <p className="wsMuted">Seofonic sends it to your site on {dateLabel(article.scheduledDate)}, at its daily run (02:30 UTC). Withdraw approval to stop it.</p>
        )}
        {advisory && webhookSet && !isLive && !archived && (
          <p className="wsMuted">Seofonic is in advisory mode, so it won’t send this to your site. Post it yourself, then confirm the live page. The owner can change the mode in Settings.</p>
        )}
        {autoPublish && !article.approval && !isLive && !archived && (
          <p className="wsMuted">Autonomous mode: if it passes every check and doesn’t cover health, legal or money topics, Seofonic publishes it on its date without waiting for approval.</p>
        )}
        {article.approval && !webhook && !isLive && <ManualPublish article={article} api={api} disabled={disabled} />}
        {article.publishError && !isLive && (
          <p className="actionError">
            Last try, {when(article.publishError.at)}: {article.publishError.message}
          </p>
        )}
        {isLive && article.publication && (
          <div className="contentLive">
            <p>
              Live since {when(article.publication.at)}
              {article.publication.url ? (
                <>
                  {" "}at <a href={article.publication.url} target="_blank" rel="noreferrer">{article.publication.url}</a>
                </>
              ) : null}
              .
            </p>
            {article.publication.note && <p className="wsMuted">{article.publication.note}</p>}
            {article.publication.method !== "manual" && article.publication.method === state.publishing?.kind && !advisory ? (
              <button
                className="wsBtn wsBtn--quiet"
                disabled={disabled}
                onClick={() => {
                  // Taking a post down always needs its own yes, in every mode.
                  if (!window.confirm(`Ask your site to take “${article.title}” down? Visitors and search engines will no longer find it there.`)) return;
                  void api.call("/api/content/publish", { action: "unpublish", articleId: article.id, confirm: true }, "down");
                }}
              >
                Ask my site to take it down
              </button>
            ) : (
              <button className="wsBtn wsBtn--quiet" disabled={disabled} onClick={() => void api.call("/api/content/publish", { action: "mark_taken_down", articleId: article.id }, "down")}>
                I took it down
              </button>
            )}
          </div>
        )}
        <div className="taskCard__actions">
          <button className="wsBtn wsBtn--quiet" disabled={dirty} onClick={() => { const f = exportArticle(article, "md"); download(f.filename, f.type, f.body); }}>
            <Download size={14} /> Markdown
          </button>
          <button className="wsBtn wsBtn--quiet" disabled={dirty} onClick={() => { const f = exportArticle(article, "html"); download(f.filename, f.type, f.body); }}>
            <Download size={14} /> HTML
          </button>
          <button
            className="wsBtn wsBtn--quiet"
            disabled={dirty}
            onClick={() => void navigator.clipboard?.writeText(markdownToHtml(article.bodyMarkdown))}
          >
            Copy the HTML
          </button>
        </div>
      </div>

      {(article.versions?.length ?? 0) > 0 && (
        <details className="contentDetails">
          <summary>Earlier versions ({article.versions!.length})</summary>
          <ul className="contentList">
            {article.versions!.map((v, i) => (
              <li key={v.at + i} className="versionRow">
                <span>
                  {when(v.at)} · {v.by} · {v.note} · {v.bodyMarkdown.trim() ? v.bodyMarkdown.trim().split(/\s+/).length : 0} words
                </span>
                <button className="wsBtn wsBtn--quiet" disabled={!editable || dirty || isLive} onClick={() => void act("restore_version", { index: i })}>
                  Restore
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}

      <div className="taskCard__actions">
        {archived ? (
          <button className="wsBtn" disabled={disabled} onClick={() => void act("restore")}>
            Restore article
          </button>
        ) : (
          !isLive && (
            <button className="wsBtn wsBtn--quiet" disabled={disabled} onClick={() => void act("archive")}>
              Archive article
            </button>
          )
        )}
      </div>
    </section>
  );
}

function ManualPublish({ article, api, disabled }: { article: ArticleRecord; api: Api; disabled: boolean }) {
  const [url, setUrl] = useState("");
  return (
    <form
      className="contentForm"
      onSubmit={(e) => {
        e.preventDefault();
        void api.call("/api/content/publish", { action: "mark_live", articleId: article.id, url: url.trim() }, "live");
      }}
    >
      <p className="wsMuted contentWide">
        Post it on your site (download or copy it below), then paste its address. Seofonic opens the page to confirm it’s live.
      </p>
      <input aria-label="Live address" type="url" placeholder="https://your-site.com/blog/…" value={url} onChange={(e) => setUrl(e.target.value)} />
      <button className="wsBtn wsBtn--primary" disabled={disabled || !/^https?:\/\//.test(url.trim())}>
        {api.busy === "live" && <Loader2 size={14} className="animate-spin" />}
        Mark as live
      </button>
    </form>
  );
}

type DestinationChoice = PublishingDestination["kind"];

function DestinationSection({
  state,
  api,
  readOnly,
  workspaceId,
}: {
  state: WorkspaceState;
  api: Api;
  readOnly: boolean;
  workspaceId: string;
}) {
  const current: PublishingDestination = state.publishing ?? { kind: "manual" };
  const [kind, setKind] = useState<DestinationChoice>(current.kind);
  const [url, setUrl] = useState(current.webhookUrl ?? "");
  const [secret, setSecret] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [reconnect, setReconnect] = useState(false);
  const disabled = readOnly || !!api.busy;
  const builder = isSiteBuilder(kind) ? kind : null;
  const connectedHere = !!builder && current.kind === builder && builderShown(current);
  async function showSecret() {
    const res = await fetch("/api/content/publishing", { headers: { "x-workspace": workspaceId } });
    const data = await res.json().catch(() => ({}));
    setSecret(typeof data.secret === "string" ? data.secret : null);
  }
  async function connect(b: SiteBuilder) {
    const done = await api.call("/api/content/publishing", { action: "connect", kind: b, fields }, "connect");
    // The sign-in details leave the page once they're saved; they're never shown again.
    if (done) {
      setFields({});
      setReconnect(false);
    }
  }
  const choice = (value: DestinationChoice, label: string) => (
    <label key={value}>
      <input type="radio" name="publishKind" checked={kind === value} onChange={() => setKind(value)} disabled={disabled} />
      {label}
    </label>
  );
  return (
    <section className="contentSection">
      <h2>Where articles go</h2>
      <p className="wsMuted">
        Ready-made for WordPress, Webflow, Shopify and Ghost. Any other site works by webhook or by posting it yourself. Nothing is sent until an
        article is approved.
      </p>
      <div className="contentChoice" role="radiogroup" aria-label="How to publish">
        {choice("manual", "I post articles myself (download or copy, then give Seofonic the address)")}
        {SITE_BUILDERS.map((b) => choice(b, `Publish to my ${BUILDER_NAMES[b]} site`))}
        {choice("webhook", "Send approved articles to my site by webhook (any other CMS or site builder, or Zapier and Make)")}
      </div>

      {builder && connectedHere && !reconnect && (
        <>
          <p className="contentNotice">
            Connected: {current.builder!.label}. Added by {current.builder!.connectedBy}, {when(current.builder!.connectedAt)}.
          </p>
          <div className="taskCard__actions">
            <button className="wsBtn" disabled={disabled} onClick={() => void api.call("/api/content/publishing", { action: "test" }, "test")}>
              {api.busy === "test" && <Loader2 size={14} className="animate-spin" />}
              Check the connection
            </button>
            {!readOnly && (
              <button className="wsBtn wsBtn--quiet" disabled={disabled} onClick={() => setReconnect(true)}>
                Connect with new details
              </button>
            )}
          </div>
        </>
      )}

      {builder && (!connectedHere || reconnect) && (
        <div className="contentConnect">
          <p className="wsMuted">{CONNECT_FORMS[builder].help}</p>
          {CONNECT_FORMS[builder].fields.map((f) => (
            <label key={f.name} className="contentInline contentInline--stack">
              {f.label}
              {f.optional ? " (optional)" : ""}
              <input
                className="contentWideInput"
                type={f.secret ? "password" : "text"}
                autoComplete="off"
                spellCheck={false}
                placeholder={f.placeholder}
                value={fields[f.name] ?? ""}
                onChange={(e) => setFields((old) => ({ ...old, [f.name]: e.target.value }))}
                disabled={disabled}
              />
            </label>
          ))}
          <p className="wsMuted">
            Seofonic checks these with {BUILDER_NAMES[builder]} now, keeps them encrypted and never shows them again. You can revoke them in{" "}
            {BUILDER_NAMES[builder]} at any time.
          </p>
          <div className="taskCard__actions">
            <button className="wsBtn wsBtn--primary" disabled={disabled} onClick={() => void connect(builder)}>
              {api.busy === "connect" && <Loader2 size={14} className="animate-spin" />}
              Connect {BUILDER_NAMES[builder]}
            </button>
            {reconnect && (
              <button className="wsBtn wsBtn--quiet" disabled={disabled} onClick={() => setReconnect(false)}>
                Keep the current connection
              </button>
            )}
          </div>
        </div>
      )}

      {kind === "webhook" && (
        <input
          className="contentWideInput"
          aria-label="Webhook address"
          placeholder="https://…"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          disabled={disabled}
        />
      )}
      {!builder && (
        <div className="taskCard__actions">
          <button
            className="wsBtn wsBtn--primary"
            disabled={disabled || (kind === current.kind && (kind === "manual" || url.trim() === (current.webhookUrl ?? "")))}
            onClick={() => void api.call("/api/content/publishing", { action: "set", kind, webhookUrl: kind === "webhook" ? url.trim() : undefined }, "dest")}
          >
            Save
          </button>
          {kind === "webhook" && current.kind === "webhook" && current.webhookUrl && (
            <>
              <button className="wsBtn" disabled={disabled} onClick={() => void api.call("/api/content/publishing", { action: "test" }, "test")}>
                {api.busy === "test" && <Loader2 size={14} className="animate-spin" />}
                Send a test
              </button>
              {!readOnly && (
                <button className="wsBtn wsBtn--quiet" onClick={() => void showSecret()}>
                  Show signing key
                </button>
              )}
              <button
                className="wsBtn wsBtn--quiet"
                disabled={disabled}
                onClick={() => void api.call("/api/content/publishing", { action: "rotate_secret" }, "rotate").then(() => setSecret(null))}
              >
                New signing key
              </button>
            </>
          )}
        </div>
      )}
      {!builder && isSiteBuilder(current.kind) && (
        <p className="wsMuted">Saving this disconnects {BUILDER_NAMES[current.kind]} and forgets its sign-in details.</p>
      )}
      {current.test && kind === current.kind && (
        <p className={current.test.ok ? "contentNotice" : "actionError"}>
          {isSiteBuilder(current.kind) ? "Checked" : "Test"}, {when(current.test.at)}: {current.test.message}
        </p>
      )}
      {secret && kind === "webhook" && (
        <p className="wsMuted">
          Signing key: <code>{secret}</code>. Keep it private; anyone with it can send your site articles that look like Seofonic’s.
        </p>
      )}
      {builder && (
        <details className="contentDetails">
          <summary>What Seofonic does on {BUILDER_NAMES[builder]}</summary>
          <ul>
            <li>It publishes an approved article as a new post with its title, address (slug), body and description, and checks the live page opens on your site before showing it as live.</li>
            <li>If an article that was taken down is approved again, it updates the same post instead of making a second one.</li>
            <li>“Ask my site to take it down” turns the post back into a draft on {BUILDER_NAMES[builder]}. Seofonic never deletes posts or pages.</li>
            <li>What it may do on its own follows the mode in Settings: nothing is sent in advisory mode.</li>
          </ul>
        </details>
      )}
      {kind === "webhook" && current.kind === "webhook" && (
        <details className="contentDetails">
          <summary>What your site receives</summary>
          <ul>
            <li>A POST with JSON: <code>event</code> (<code>article.publish</code>, <code>article.unpublish</code> or <code>test</code>), <code>deliveryId</code>, <code>site</code> and <code>article</code> with title, search title, description, slug, publish date, <code>bodyMarkdown</code> and <code>bodyHtml</code>.</li>
            <li>Headers <code>X-Seofonic-Timestamp</code> and <code>X-Seofonic-Signature</code>: <code>sha256=</code> and the HMAC-SHA256 of <code>timestamp.body</code> with your signing key. Reject requests whose signature doesn’t match.</li>
            <li>Use <code>deliveryId</code> to ignore a repeat of the same delivery.</li>
            <li>Answer 2xx with <code>{"{"}&quot;url&quot;: &quot;…&quot;, &quot;id&quot;: &quot;…&quot;{"}"}</code>. Seofonic opens the address and shows it once it loads on your site.</li>
          </ul>
        </details>
      )}
    </section>
  );
}

/** Plan topics and articles by week, for the next 30 days and anything later or overdue. */
export function CalendarModule({ state, open }: { state: WorkspaceState; open: (tab: "content") => void }) {
  const rows = useMemo(() => {
    const list: { date: string | null; title: string; status: string; key: string }[] = [];
    const withArticle = new Set(state.articles.map((a) => a.planItemId).filter(Boolean));
    for (const a of state.articles)
      if (a.state !== "archived") list.push({ date: a.scheduledDate, title: a.title, status: articleStatus(a), key: a.id });
    for (const i of state.contentPlan?.items ?? [])
      if (!withArticle.has(i.id) && i.status === "planned")
        list.push({ date: i.publishDate, title: i.topic, status: "Planned, not started", key: i.id });
    return list.sort((x, y) => (x.date ?? "9999").localeCompare(y.date ?? "9999"));
  }, [state.articles, state.contentPlan]);
  if (!rows.length)
    return (
      <div className="wsEmpty">
        <p>Nothing is planned yet. Build the 30-day plan on the Content page and the dates show here.</p>
        <button className="wsBtn wsBtn--primary" onClick={() => open("content")}>
          Open Content
        </button>
      </div>
    );
  const weekOf = (d: string | null) => {
    if (!d) return "No date";
    const day = new Date(d + "T00:00:00Z");
    day.setUTCDate(day.getUTCDate() - ((day.getUTCDay() + 6) % 7));
    return "Week of " + day.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
  };
  const groups = new Map<string, typeof rows>();
  for (const r of rows) groups.set(weekOf(r.date), [...(groups.get(weekOf(r.date)) ?? []), r]);
  return (
    <div className="contentDesk">
      {[...groups].map(([week, items]) => (
        <section key={week} className="contentSection">
          <h2>{week}</h2>
          <ul className="contentList">
            {items.map((r) => (
              <li key={r.key} className="calendarRow">
                <span className="calendarRow__date">{dateLabel(r.date)}</span>
                <span className="contentRow__title">{r.title}</span>
                <span className="contentRow__meta">{r.status}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
