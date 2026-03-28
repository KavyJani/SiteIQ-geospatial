import React, { useState, useEffect } from "react";
import "@/App.css";
import "leaflet/dist/leaflet.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import MapDashboard from "@/components/MapDashboard";

export const ThemeContext = React.createContext({ isDark: false, toggle: () => {} });

function App() {
  const [isDark, setIsDark] = useState(() => {
    const saved = localStorage.getItem("siteiq-theme");
    if (saved) return saved === "dark";
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  });

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDark);
    localStorage.setItem("siteiq-theme", isDark ? "dark" : "light");
  }, [isDark]);

  const toggle = () => setIsDark(p => !p);

  return (
    <ThemeContext.Provider value={{ isDark, toggle }}>
      <div className={isDark ? "dark" : ""} style={{ width: "100vw", height: "100vh", overflow: "hidden" }}>
        <BrowserRouter>
          <Routes>
            <Route path="/*" element={<MapDashboard />} />
          </Routes>
        </BrowserRouter>
      </div>
    </ThemeContext.Provider>
  );
}

export default App;
