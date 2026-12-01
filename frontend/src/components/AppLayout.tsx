import { Outlet } from "react-router-dom";
import { Toaster } from "sonner";
import { Sidebar } from "./Sidebar";

export function AppLayout() {
  return (
    <div className="app">
      <Sidebar />
      <main className="main">
        <Outlet />
      </main>
      <Toaster position="bottom-right" toastOptions={{ style: { fontFamily: "var(--sans)" } }} />
    </div>
  );
}
