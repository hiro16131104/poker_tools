import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
// Tailwind のユーティリティで上書きできるよう、個別の CSS を先に読み込む
import "./pages/equity/equity.css";
import "./index.css";
import { Layout } from "./components/Layout";
import { EquityCalculator } from "./pages/equity/EquityCalculator";
import { Home } from "./pages/Home";
import { JamCalculator } from "./pages/jam/JamCalculator";
import { NotFound } from "./pages/NotFound";
import { StackCalculator } from "./pages/stack/StackCalculator";

const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: "/", element: <Home /> },
      { path: "/stack-calculator", element: <StackCalculator /> },
      { path: "/equity-calculator", element: <EquityCalculator /> },
      { path: "/jam-calculator", element: <JamCalculator /> },
      { path: "*", element: <NotFound /> },
    ],
  },
]);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
