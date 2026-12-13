import { ArrowUpRight, Play } from "lucide-react";

export interface MediaArticle {
  id: string;
  publication: string;
  headline: string;
  subheadline?: string;
  date: string;
  dateLabel: string;
  year: string;
  url: string;
  embedUrl?: string;
  verified: boolean;
}

interface MediaArticleRowProps {
  article: MediaArticle;
  onPlayVideo?: (article: MediaArticle) => void;
}

export default function MediaArticleRow({ article, onPlayVideo }: MediaArticleRowProps) {
  const isVideo = Boolean(article.embedUrl && onPlayVideo);
  const articleContent = (
    <>
      <div className="media-row-meta">
        <span>{article.publication}</span>
        <time dateTime={article.date || undefined}>{article.dateLabel}</time>
      </div>
      <h3>{article.headline}</h3>
      {isVideo ? (
        <span className="media-row-action">Watch video <Play size={16} strokeWidth={1.5} aria-hidden="true" /></span>
      ) : (
        article.url && <span className="media-row-action">Read article <ArrowUpRight size={16} strokeWidth={1.5} aria-hidden="true" /></span>
      )}
    </>
  );

  if (isVideo && onPlayVideo) {
    return (
      <button
        type="button"
        className="media-article-row media-article-row-button"
        onClick={() => onPlayVideo(article)}
        aria-label={`Play ${article.headline} from ${article.publication}`}
      >
        {articleContent}
      </button>
    );
  }

  return article.url ? (
    <a className="media-article-row" href={article.url} target="_blank" rel="noopener noreferrer" aria-label={`Read ${article.headline} on ${article.publication}`}>
      {articleContent}
    </a>
  ) : (
    <article className="media-article-row media-article-row-unlinked">
      {articleContent}
    </article>
  );
}
