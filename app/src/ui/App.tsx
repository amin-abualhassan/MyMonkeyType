import { createBrowserRouter, RouterProvider } from "react-router";
import { Layout } from "./Layout.tsx";
import { ROUTES } from "./routes.ts";
import { PagePlaceholder } from "./pages/placeholder.tsx";

const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      {
        path: ROUTES.practice,
        element: (
          <PagePlaceholder
            id="practice"
            title="practice"
            note="Typing screen arrives in M2."
          />
        ),
      },
      {
        path: ROUTES.library,
        element: (
          <PagePlaceholder
            id="library"
            title="library"
            note="Snippet library arrives in M6."
          />
        ),
      },
      {
        path: ROUTES.stats,
        element: (
          <PagePlaceholder
            id="stats"
            title="stats"
            note="Stats arrive in M6."
          />
        ),
      },
      {
        path: ROUTES.settings,
        element: (
          <PagePlaceholder
            id="settings"
            title="settings"
            note="Settings arrive in M4/M5."
          />
        ),
      },
    ],
  },
]);

export function App() {
  return <RouterProvider router={router} />;
}
