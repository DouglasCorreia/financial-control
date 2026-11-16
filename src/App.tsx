import { useEffect, useLayoutEffect } from "react";
import { useAuthStore } from "@/stores/useAuthStore";
import { useThemeStore } from "@/stores/useThemeStore";

import Login from "@/pages/login/Login";
import Dashboard from "@/pages/dashboard/Dashboard";

import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import ProtectedRoute from "./routes/ProtectedRoute";
import Register from "./pages/register/Register";
import AppLayout from "./layouts/AppLayout";
import Profile from "./pages/profile/Profile";
import Budget from "./pages/budget/Budget";
import Categories from "./pages/categories/Categories";
import Expenses from "./pages/expenses/Expenses";

function App() {
  const initialize = useAuthStore((state) => state.initialize);
  const user = useAuthStore((state) => state.user);
  const theme = useThemeStore((state) => state.theme);

  useLayoutEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  useEffect(() => {
    let cleanup: (() => void) | undefined;
    let isMounted = true;

    initialize().then((unsubscribe) => {
      if (isMounted) {
        cleanup = unsubscribe;
      } else {
        unsubscribe();
      }
    });

    return () => {
      isMounted = false;
      cleanup?.();
    };
  }, [initialize]);

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/login"
          element={user ? <Navigate to="/dashboard" replace /> : <Login />}
        />

        <Route
          path="/cadastro"
          element={user ? <Navigate to="/dashboard" replace /> : <Register />}
        />

        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/budget" element={<Budget />} />
            <Route path="/categories" element={<Categories />} />
            <Route path="/expenses" element={<Expenses />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
