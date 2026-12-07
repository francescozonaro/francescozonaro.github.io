import { FaReddit } from "react-icons/fa";
import { FaXTwitter } from "react-icons/fa6";

const LINK_TYPES = {
  reddit: { icon: FaReddit, label: "Reddit" },
  x: { icon: FaXTwitter, label: "X" },
};

function LinkButton({ type, url }) {
  const { icon: Icon, label } = LINK_TYPES[type] || {};
  if (!Icon) return null;

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="cardComponent smallEnlarge iconButton font-semibold"
      aria-label={label}
      title={label}
    >
      <Icon className="h-4 w-4" />
    </a>
  );
}

// A row with text on the left and an external link button (Reddit, X) per entry of `links` on the right.
export function LinkRow({ children, links = [] }) {
  const hasLinks = links.length > 0;
  return (
    <div className="p-3 flex flex-wrap items-center justify-between gap-3">
      <div
        className={`flex-1 text-sm ${hasLinks ? "min-w-[12rem]" : "min-w-0"}`}
      >
        {children}
      </div>
      {hasLinks && (
        <div className="flex items-center gap-2 flex-shrink-0">
          {links.map((link, i) => (
            <LinkButton key={i} type={link.type} url={link.url} />
          ))}
        </div>
      )}
    </div>
  );
}
