import React from "react";
import ReactDOM from "react-dom/client";
import "./index.css";
import App from "./App";
import StoryPage from "./football-analytics/StoryPage";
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
    path: "/5000-to-1",
    element: <StoryPage title="5,000-to-1: Football's greatest outlier" />,
  },
  {
    path: "/its-coming-rome",
    element: <StoryPage title="It's coming Rome" />,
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
    path: "/status",
    element: <Status />,
  },
]);

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(
  <React.StrictMode>
    <RouterProvider router={router} />
  </React.StrictMode>
);
