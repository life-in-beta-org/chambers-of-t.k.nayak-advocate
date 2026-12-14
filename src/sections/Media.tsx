import { useEffect, useState } from "react";
import { X } from "lucide-react";
import mediaData from "../data/media.json";
import MediaArticleRow, { type MediaArticle } from "../components/MediaArticleRow";

interface MediaProps {
  page?: boolean;
}

type MediaRecord = Record<string, unknown>;

function isRecord(value: unknown): value is MediaRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function firstString(record: MediaRecord, keys: string[]) {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return "";
}

function isVerified(record: MediaRecord) {
  const value = record.verified ?? record.isVerified ?? record.verificationStatus;
  return value === true || (typeof value === "string" && ["verified", "confirmed"].includes(value.toLowerCase()));
}

function validUrl(value: string) {
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) ? value : "";
  } catch {
    return "";
  }
}

function normalizeArticle(value: unknown, index: number): MediaArticle {
  const record = isRecord(value) ? value : {};
  const date = firstString(record, ["date", "publicationDate", "publishedAt", "published_date"]);
  const parsedDate = Date.parse(date);
  const dateObject = Number.isNaN(parsedDate) ? null : new Date(parsedDate);

  return {
    id: firstString(record, ["id", "slug"]) || `media-record-${index + 1}`,
    publication: firstString(record, ["publication", "publicationName", "outlet", "source"]) || "Publication unavailable",
    headline: firstString(record, ["headline", "title", "articleTitle"]) || "Headline unavailable",
    subheadline: firstString(record, ["subheadline", "subtitle"]),
    date,
    dateLabel: dateObject ? new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" }).format(dateObject) : "Date unavailable",
    year: dateObject ? String(dateObject.getFullYear()) : "",
    url: validUrl(firstString(record, ["url", "link", "articleUrl"])),
    embedUrl: validUrl(firstString(record, ["embedUrl", "videoEmbedUrl"])),
    verified: isVerified(record),
  };
}

const articles = (Array.isArray(mediaData) ? mediaData : []).map(normalizeArticle);

function newestFirst(left: MediaArticle, right: MediaArticle) {
  const leftDate = Date.parse(left.date);
  const rightDate = Date.parse(right.date);
  if (Number.isNaN(leftDate) || Number.isNaN(rightDate)) return 0;
  return rightDate - leftDate;
}

export default function Media({ page = false }: MediaProps) {
  const [activeVideo, setActiveVideo] = useState<MediaArticle | null>(null);
  const homepageArticles = articles.filter((article) => article.verified && (article.url || article.embedUrl)).sort(newestFirst).slice(0, 3);

  useEffect(() => {
    if (!activeVideo) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setActiveVideo(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeVideo]);

  return (
    <section id={page ? "media-page" : "media"} className="editorial-section media-section">
      <div className="container-site">
        <div className="section-heading-row">
          <div>
            <p className="eyebrow">{page ? "Press and Coverage" : "Selected Press Coverage"}</p>
            <h2 className="section-title">In the Media</h2>
          </div>
          <div className="section-intro-block">
            <p className="section-intro">News coverage and reporting featuring our chambers and its legal work.</p>
            {!page && <a className="section-link" href="/media">View all coverage <span aria-hidden="true">-&gt;</span></a>}
          </div>
        </div>
        {page ? (
          <MediaArchive onPlayVideo={setActiveVideo} />
        ) : (
          <MediaList articles={homepageArticles} emptyMessage="No verified press coverage has been supplied." onPlayVideo={setActiveVideo} />
        )}
      </div>
      {activeVideo?.embedUrl && (
        <div
          className="media-video-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={activeVideo.headline}
          onClick={() => setActiveVideo(null)}
        >
          <div className="media-video-modal" onClick={(event) => event.stopPropagation()}>
            <div className="media-video-modal-header">
              <div>
                <p className="media-video-modal-meta">{activeVideo.publication} · {activeVideo.dateLabel}</p>
                <h3>{activeVideo.headline}</h3>
                {activeVideo.subheadline && <p className="media-video-modal-subheadline">{activeVideo.subheadline}</p>}
              </div>
              <button
                type="button"
                className="media-video-modal-close"
                onClick={() => setActiveVideo(null)}
                aria-label="Close video player"
              >
                <X size={20} strokeWidth={1.5} aria-hidden="true" />
              </button>
            </div>
            <div className="media-video-modal-frame">
              {(() => {
                const params = new URL(activeVideo.embedUrl).searchParams;
                const iframeWidth = params.get("width") || "560";
                const iframeHeight = params.get("height") || "430";
                return (
                  <iframe
                    src={activeVideo.embedUrl}
                    title={activeVideo.headline}
                    width={iframeWidth}
                    height={iframeHeight}
                    style={{ border: "none", overflow: "hidden" }}
                    scrolling="no"
                    frameBorder="0"
                    allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
                    allowFullScreen={false}
                  />
                );
              })()}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

function MediaList({ articles: visibleArticles, emptyMessage, onPlayVideo }: { articles: MediaArticle[]; emptyMessage: string; onPlayVideo?: (article: MediaArticle) => void }) {
  return visibleArticles.length === 0 ? (
    <div className="empty-state"><span className="empty-state-mark" aria-hidden="true">—</span><p>{emptyMessage}</p></div>
  ) : (
    <div className="media-list">{visibleArticles.map((article) => <MediaArticleRow article={article} key={article.id} onPlayVideo={onPlayVideo} />)}</div>
  );
}

function MediaArchive({ onPlayVideo }: { onPlayVideo?: (article: MediaArticle) => void }) {
  const [query, setQuery] = useState("");
  const [year, setYear] = useState("all");
  const years = Array.from(new Set(articles.map((article) => article.year).filter(Boolean))).sort((left, right) => Number(right) - Number(left));
  const normalizedQuery = query.trim().toLowerCase();
  const filteredArticles = articles
    .filter((article) => !normalizedQuery || `${article.headline} ${article.publication}`.toLowerCase().includes(normalizedQuery))
    .filter((article) => year === "all" || article.year === year)
    .sort(newestFirst);

  return (
    <div className="media-archive">
      <div className="media-filters" role="search">
        <label>Search coverage<input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Headline or publication" /></label>
        <label>Filter by year<select value={year} onChange={(event) => setYear(event.target.value)}><option value="all">All years</option>{years.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
      </div>
      <MediaList articles={filteredArticles} emptyMessage="No coverage matches your search." onPlayVideo={onPlayVideo} />
    </div>
  );
}
