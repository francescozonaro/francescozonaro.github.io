import { ListCard } from "../../components/ListCard";
import { LinkRow } from "../../components/LinkRow";

const TOP_STORIES = 5;

// The Guardian's trail text comes as HTML (tags and entities): keep only the text.
const toPlainText = (html) =>
  new DOMParser().parseFromString(html, "text/html").body.textContent;

export function EditorialPiecesWidget({ stories = [], loading = false }) {
  const top = stories.slice(0, TOP_STORIES);
  return (
    <ListCard
      title="Editorial pieces"
      count={top.length}
      loading={loading}
      emptyTitle="No stories available right now"
      emptyHint="The Guardian's football picks show up here"
    >
      {top.map((s) => (
        <LinkRow key={s.id} links={[{ type: "link", url: s.url }]}>
          <p className="text-[11px] font-semibold text-primary">{s.title}</p>
          {s.trail && (
            <p className="text-[10px] text-primary/50 line-clamp-2">
              {toPlainText(s.trail)}
            </p>
          )}
        </LinkRow>
      ))}
    </ListCard>
  );
}
