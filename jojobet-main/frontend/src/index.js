import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import "@/index.css";
import App from "@/App";
import AdminPanel from "@/components/AdminPanel";
import RegisterPage from "@/components/RegisterPage";
import ProfilePage from "@/components/ProfilePage";
import WalletPage from "@/components/WalletPage";
import AccountSummary from "@/components/AccountSummary";
import GameHistory from "@/components/GameHistory";
import SportsHistory from "@/components/SportsHistory";
import SubAdminPanel from "@/components/SubAdminPanel";
import { AuthProvider } from "@/components/AuthContext";

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(
  <React.StrictMode>
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/admin/*" element={<AdminPanel />} />
          <Route path="/panel/*" element={<SubAdminPanel />} />
          <Route path="/kayit-ol" element={<RegisterPage />} />
          <Route path="/profil" element={<ProfilePage />} />
          <Route path="/cuzdan" element={<WalletPage />} />
          <Route path="/hesap-ozeti" element={<AccountSummary />} />
          <Route path="/oyun-gecmisi" element={<GameHistory />} />
          <Route path="/spor-gecmisi" element={<SportsHistory />} />
          <Route path="/*" element={<App />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  </React.StrictMode>,
);
