// src/app/AppRoutes.jsx
import React from "react";
import { Routes, Route, Navigate, useLocation, useNavigate } from "react-router-dom";

// Correct paths for your tree
import AppShell from "@/components/AppShell.jsx";
import Sales from "@/pages/Sales.jsx";
import Snapshot from "@/pages/SnapShot.jsx";
import ProductSettings from "@/pages/ProductSettings.jsx";
import AddFabric from "@/pages/AddFabric.jsx";

export default function AppRoutes() {
  const location = useLocation();
  const navigate = useNavigate();

  // Which tab should be active based on URL
  const activeTab =
    location.pathname.startsWith("/snapshot") ? "snapshot" :
    location.pathname.startsWith("/add-fabric") ? "add-fabric" :
    location.pathname.startsWith("/product-settings") ? "product-settings" :
    "sales";

  // Map tab clicks to routes
  const onTabChange = (key) => {
    const map = {
      sales: "/sales",
      snapshot: "/snapshot",
      "add-fabric": "/add-fabric",
      "product-settings": "/product-settings",
      event: "/sales", // keep Event tab benign
    };
    navigate(map[key] || "/sales");
  };

  return (
    <AppShell activeTab={activeTab} onTabChange={onTabChange}>
      <Routes>
        {/* Default → Sales */}
        <Route path="/" element={<Navigate to="/sales" replace />} />

        {/* Main pages */}
        <Route path="/sales" element={<Sales />} />
        <Route path="/snapshot" element={<Snapshot />} />
        <Route path="/add-fabric" element={<AddFabric />} />
        <Route path="/product-settings" element={<ProductSettings />} />

        {/* Optional legacy redirects (safe to keep) */}
        <Route path="/quick" element={<Navigate to="/add-fabric" replace />} />
        <Route path="/settings" element={<Navigate to="/product-settings" replace />} />

        {/* 404 */}
        <Route path="*" element={<div style={{ padding: 16 }}>Not found</div>} />
      </Routes>
    </AppShell>
  );
}
