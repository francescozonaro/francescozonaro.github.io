const DEFAULT_ICON = "/favicon.ico";
const DEFAULT_APPLE_ICON = "/img/main/apple-touch-icon.png";

const APP_ICONS = {
  "football-companion": {
    title: "Football Companion",
    icon: "/img/football-companion/apple-touch-icon.png",
    appleIcon: "/img/football-companion/apple-touch-icon.png",
  },
  "betting-notebook": {
    title: "Betting Notebook",
    icon: "/img/football-companion/apple-touch-icon.png",
    appleIcon: "/img/football-companion/apple-touch-icon.png",
  },
  "restaurant-map": { title: "Taste Map" },
  status: {
    title: "Status",
    icon: "/img/football-companion/apple-touch-icon.png",
    appleIcon: "/img/football-companion/apple-touch-icon.png",
  },
};

export function getAppIcon(key) {
  const entry = APP_ICONS[key] || {};
  return {
    title: entry.title,
    icon: entry.icon || DEFAULT_ICON,
    appleIcon: entry.appleIcon || DEFAULT_APPLE_ICON,
  };
}
