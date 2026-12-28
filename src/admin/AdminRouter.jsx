import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import { useEffect, useState } from "react";
import { api } from "./api";

import AdminLayout  from "./components/AdminLayout";
import Login        from "./pages/Login";
import Overview     from "./pages/Overview";
import ContentEditor from "./pages/ContentEditor";
import "./admin.css";
import Messages     from "./pages/Messages";
import { sectionPaths } from "../../server/shared/portfolio.js";

function ProtectedLayout({ unread }) {
  const { admin, loading } = useAuth();

  if (loading) return (
    <div className="min-h-screen bg-[#050709] flex items-center justify-center">
      <span className="w-8 h-8 rounded-full border-2 border-[#30363D] border-t-[#0A84FF] animate-spin" />
    </div>
  );

  if (!admin) return <Navigate to="/admin/login" replace />;

  return <AdminLayout unread={unread} />;
}

export default function AdminRouter() {
  const [unread, setUnread] = useState(0);
  const { admin } = useAuth();

  useEffect(() => {
    if (!admin) return;
    const refresh = () => api.getMessageStats().then(d => setUnread(d.unread)).catch(() => {});
    refresh();
    const timer = setInterval(refresh, 15000);
    return () => clearInterval(timer);
  }, [admin]);

  return (
    <Routes>
      <Route path="login" element={<Login />} />
      <Route element={<ProtectedLayout unread={unread} />}>
        <Route index             element={<Overview />} />
        {Object.entries(sectionPaths).map(([section, path]) => (
          <Route key={section} path={path} element={<ContentEditor key={section} section={section} />} />
        ))}
        <Route path="messages"   element={<Messages />} />
        <Route path="*"          element={<Navigate to="/admin" replace />} />
      </Route>
    </Routes>
  );
}
