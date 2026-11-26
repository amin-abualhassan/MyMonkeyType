import { createBrowserRouter, RouterProvider } from "react-router";
import { Layout } from "./Layout.tsx";
import { ROUTES } from "./routes.ts";
import { LibraryPage } from "./pages/LibraryPage.tsx";
import { PracticePage } from "./pages/PracticePage.tsx";
import { SettingsPage } from "./pages/SettingsPage.tsx";
import { StatsPage } from "./pages/StatsPage.tsx";

const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      {
        path: ROUTES.practice,
        element: <PracticePage />,
      },
      {
        path: ROUTES.library,
        element: <LibraryPage />,
      },
      {
        path: ROUTES.stats,
        element: <StatsPage />,
      },
      {
        path: ROUTES.settings,
        element: <SettingsPage />,
      },
    ],
  },
]);

export function App() {
  return <RouterProvider router={router} />;
}
