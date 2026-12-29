import { useEffect, useState } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

// Design 1: existing website
import Home from "./pages/public/Home";
import ProjectDetails from "./pages/public/ProjectDetails";

// Design 2: Luxury Premium
import LuxuryHome from "./designs/design2/Home";
import LuxuryProjectDetails from "./designs/design2/ProjectDetails";

// Design 3: Modern Minimal
import ModernHome from "./designs/design3/Home.jsx";
import ModernProjectDetails from "./designs/design3/ProjectDetails.jsx";


import { getSettings } from "./services/api";
import AdminLogin from "./pages/admin/AdminLogin";
import AdminDashboard from "./pages/admin/AdminDashboard.jsx";
import AdminInquiries from "./pages/admin/AdminInquiries";
import AdminSettings from "./pages/admin/AdminSettings";
import AdminMediaLibrary from "./pages/admin/AdminMediaLibrary";
import AdminDocuments from "./pages/admin/AdminDocuments";
import AdminSiteVisits from "./pages/admin/AdminSiteVisits";
import "./App.css";

function ProtectedRoute({ children }) {
  const token = localStorage.getItem("adminToken");
  return token ? children : <Navigate to="/admin" replace />;
}

function useActiveDesign() {
  const [activeDesign, setActiveDesign] = useState(null);

  useEffect(() => {
    let isMounted = true;
    const loadActiveDesign = async () => {
      try {
        const response = await getSettings();
        const settings = response?.settings || response?.data?.settings || response?.data || response;
        const selected = settings?.activeDesign;
        const valid = ["design1", "design2", "design3"].includes(selected) ? selected : "design1";
        if (isMounted) setActiveDesign(valid);
      } catch (error) {
        console.error("Unable to load active website design:", error.message);
        if (isMounted) setActiveDesign("design1");
      }
    };
    loadActiveDesign();
    return () => { isMounted = false; };
  }, []);

  return activeDesign;
}

function PublicHome() {
  const activeDesign = useActiveDesign();
  if (!activeDesign) return <main className="public-design-loading">Loading website…</main>;
  if (activeDesign === "design2") return <LuxuryHome />;
  if (activeDesign === "design3") return <ModernHome />;
  return <Home />;
}

function PublicProjectDetails() {
  const activeDesign = useActiveDesign();
  if (!activeDesign) return <main className="public-design-loading">Loading property details…</main>;
  if (activeDesign === "design2") return <LuxuryProjectDetails />;
  if (activeDesign === "design3") return <ModernProjectDetails />;
  return <ProjectDetails />;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<PublicHome />} />
        <Route path="/projects/:id" element={<PublicProjectDetails />} />
        <Route path="/admin" element={<AdminLogin />} />
        <Route path="/admin/dashboard" element={<ProtectedRoute><AdminDashboard /></ProtectedRoute>} />
        <Route path="/admin/inquiries" element={<ProtectedRoute><AdminInquiries /></ProtectedRoute>} />
        <Route path="/admin/settings" element={<ProtectedRoute><AdminSettings /></ProtectedRoute>} />
        <Route path="/admin/media" element={<ProtectedRoute><AdminMediaLibrary /></ProtectedRoute>} />
        <Route path="/admin/documents" element={<ProtectedRoute><AdminDocuments /></ProtectedRoute>} />
        <Route path="/admin/site-visits" element={<ProtectedRoute><AdminSiteVisits /></ProtectedRoute>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
