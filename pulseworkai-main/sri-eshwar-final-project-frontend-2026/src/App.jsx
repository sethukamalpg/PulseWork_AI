import React, { useEffect, useState } from "react";
import { Routes, Route, Navigate, useNavigate, useLocation } from "react-router-dom";
import {
  GlobalStyle,
  Shell,
  Topbar,
  Brand,
  Layout,
  Sidebar,
  Nav,
  NavItem,
  Main,
} from "./styles";
import {
  LayoutDashboard,
  ListTodo,
  Users as UsersIcon,
  BarChart3,
  Settings as SettingsIcon,
} from "lucide-react";
import api from "./services/api";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Tasks from "./pages/Tasks";
import CreateTask from "./pages/CreateTask";
import Users from "./pages/Users";
import Analytics from "./pages/Analytics";
import SettingsPage from "./pages/Settings";

function LayoutShell({ user, onLogout, children }) {
  const nav = useNavigate();
  const location = useLocation();
  const links = [
    ["/dashboard", "Dashboard", LayoutDashboard],
    ["/tasks", "Tasks", ListTodo],
    ...(user?.role === "admin" ? [["/users", "Users", UsersIcon]] : []),
    ["/analytics", "Analytics", BarChart3],
    ["/settings", "Settings", SettingsIcon],
  ];

  return (
    <Shell>
      <Topbar>
        <Brand>
          Pulse<span>Works</span>
        </Brand>
        <div>
          {user?.name || "Workspace"} ({user?.role || "user"})
          <button onClick={onLogout} style={{ marginLeft: 12 }}>
            Logout
          </button>
        </div>
      </Topbar>
      <Layout>
        <Sidebar>
          <Nav>
            {links.map(([path, label, Icon]) => (
              <NavItem
                key={path}
                className={location.pathname === path ? "active" : ""}
                onClick={() => nav(path)}
              >
                <Icon size={18} />
                <span className="label">{label}</span>
              </NavItem>
            ))}
          </Nav>
        </Sidebar>
        <Main>{children}</Main>
      </Layout>
    </Shell>
  );
}

function WorkspacePage({ user, authLoading, onLogout, adminOnly = false, children }) {
  if (authLoading) {
    return (
      <Shell>
        <Main>Loading workspace...</Main>
      </Shell>
    );
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  if (adminOnly && user.role !== "admin") {
    return <Navigate to="/dashboard" replace />;
  }
  return (
    <LayoutShell user={user} onLogout={onLogout}>
      {children}
    </LayoutShell>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const nav = useNavigate();

  useEffect(() => {
    let active = true;
    async function loadSession() {
      try {
        const response = await api.get("/auth/me");
        if (active) {
          setUser(response.data?.user || null);
        }
      } catch {
        if (active) {
          setUser(null);
        }
      } finally {
        if (active) {
          setAuthLoading(false);
        }
      }
    }
    loadSession();
    return () => {
      active = false;
    };
  }, []);

  async function logout() {
    try {
      await api.post("/auth/logout");
    } catch {
      // Ignore logout network errors and clear local session state.
    } finally {
      setUser(null);
      nav("/login", { replace: true });
    }
  }

  return (
    <>
      <GlobalStyle />
      <Routes>
        <Route
          path="/login"
          element={
            user && !authLoading ? (
              <Navigate to="/dashboard" replace />
            ) : (
              <Login onLogin={setUser} />
            )
          }
        />
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route
          path="/dashboard"
          element={
            <WorkspacePage user={user} authLoading={authLoading} onLogout={logout}>
              <Dashboard user={user} />
            </WorkspacePage>
          }
        />
        <Route
          path="/tasks"
          element={
            <WorkspacePage user={user} authLoading={authLoading} onLogout={logout}>
              <Tasks user={user} />
            </WorkspacePage>
          }
        />
        <Route
          path="/tasks/create"
          element={
            <WorkspacePage user={user} authLoading={authLoading} onLogout={logout} adminOnly>
              <CreateTask />
            </WorkspacePage>
          }
        />
        <Route
          path="/users"
          element={
            <WorkspacePage user={user} authLoading={authLoading} onLogout={logout} adminOnly>
              <Users />
            </WorkspacePage>
          }
        />
        <Route
          path="/analytics"
          element={
            <WorkspacePage user={user} authLoading={authLoading} onLogout={logout}>
              <Analytics />
            </WorkspacePage>
          }
        />
        <Route
          path="/settings"
          element={
            <WorkspacePage user={user} authLoading={authLoading} onLogout={logout}>
              <SettingsPage onUserUpdate={setUser} />
            </WorkspacePage>
          }
        />
      </Routes>
    </>
  );
}
