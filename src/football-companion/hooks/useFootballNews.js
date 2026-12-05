import { useState, useEffect } from "react";
import { fetchFootballNews } from "../api/newsApi";

const NO_STORIES = [];

// The Guardian football front page, loaded once per visit (it is the current
// front page, so it does not follow the selected date).
export function useFootballNews() {
  const [stories, setStories] = useState(NO_STORIES);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    fetchFootballNews(controller.signal)
      .then(setStories)
      .catch((err) => {
        if (!controller.signal.aborted) console.error(err);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  return { stories, loading };
}
