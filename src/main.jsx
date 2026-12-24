import React from "react";
import ReactDOM from "react-dom/client";
import "./index.css";
import App from "./App";
import StatsbombShowcase from "./statsbomb-showcase/StatsbombShowcase";
import FootballCompanion from "./football-companion/FootballCompanion";
import BettingNotebook from "./betting-notebook/BettingNotebook";
import Status from "./status/Status";

import { createHashRouter, RouterProvider } from "react-router-dom";

const router = createHashRouter([
  {
    path: "/",
    element: <App />,
  },
  {
    path: "/statsbomb-showcase",
    element: <StatsbombShowcase />,
  },
  {
    path: "/football-companion",
    element: <FootballCompanion />,
  },
  {
    path: "/betting-notebook",
    element: <BettingNotebook />,
  },
  {
    path: "/taste-map",
    // loaded on demand: the map library is large and only this page uses it
    lazy: async () => ({
      Component: (await import("./restaurant-map/RestaurantMap")).default,
    }),
  },
  {
    path: "/status",
    element: <Status />,
  },
]);

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(
  <React.StrictMode>
    <RouterProvider router={router} />
  </React.StrictMode>,
);
