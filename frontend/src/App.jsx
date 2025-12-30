import React from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import { Toaster } from "react-hot-toast";

// Context Providers
import { ThemeProvider } from "./context/ThemeContext";

// Layout Components
import Layout from "./components/common/Layout";
import ProtectedRoute from "./components/common/ProtectedRoute";
import AIChatBubble from "./components/AIChatBubble";

// Styles
import "./styles/themes.css";

// Pages
import Home from "./pages/Home";
import Login from "./pages/Auth/Login";
import Register from "./pages/Auth/Register";
import ForgotPassword from "./pages/Auth/ForgotPassword";
import ResetPassword from "./pages/Auth/ResetPassword";
import Library from "./pages/Library";
import BookDetail from "./pages/BookDetail";
import Reader from "./pages/Reader";
import Search from "./pages/Search";
import Profile from "./pages/Profile";
import About from "./pages/About";
import Contact from "./pages/Contact";
import Terms from "./pages/Terms";
import Privacy from "./pages/Privacy";
import Chat from "./pages/Chat";
import Statistics from "./pages/Statistics";
import Dashboard from "./pages/Dashboard";
import AdminDashboard from "./pages/AdminDashboard";
import HighlightsManager from "./pages/HighlightsManager";
import GlobalHighlightSearch from "./pages/GlobalHighlightSearch";
// Library Management System Components
import ReadingStatistics from "./pages/ReadingStatistics";
import Notifications from "./pages/Notifications";

// Email Verification Components
import EmailVerification from "./components/auth/EmailVerification";
import EmailVerificationPending from "./components/auth/EmailVerificationPending";

// Hooks
import { useAuthStore, useReadingStore } from "./store";
import { useEffect } from "react";

function App() {
  const { initAuth, user } = useAuthStore();
  const { fetchBookmarks } = useReadingStore();

  // Initialize auth on app start
  useEffect(() => {
    initAuth();
  }, [initAuth]);

  // Fetch bookmarks whenever user changes (login/logout)
  useEffect(() => {
    console.log('🔄 App: User changed, fetching bookmarks. User:', user?.id);
    if (user?.id) {
      fetchBookmarks(user.id);
    }
  }, [user?.id, fetchBookmarks]);

  return (
    <ThemeProvider>
      <Router>
        <div className="min-h-screen theme-surface">
          <Routes>
            {/* Public Routes */}
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            
            {/* Email Verification Routes */}
            <Route path="/verify-email" element={<EmailVerification />} />
            <Route path="/email-verification-pending" element={<EmailVerificationPending />} />

            {/* Admin Routes - With Layout */}
            {/* Public Routes - Can view without login */}
            <Route
              path="/*"
              element={
                <Layout>
                  <Routes>
                    <Route path="/" element={<Home />} />
                    <Route path="/library" element={<Library />} />
                    <Route path="/book/:id" element={<BookDetail />} />
                    <Route path="/reader/:id" element={<Reader />} />
                    <Route path="/highlights/:bookId" element={<HighlightsManager />} />
                    <Route path="/highlights-search" element={<GlobalHighlightSearch />} />
                    <Route path="/search" element={<Search />} />
                    <Route path="/profile" element={<Profile />} />
                    <Route path="/about" element={<About />} />
                    <Route path="/contact" element={<Contact />} />
                    <Route path="/terms" element={<Terms />} />
                    <Route path="/privacy" element={<Privacy />} />
                    <Route path="/chat" element={<Chat />} />
                    <Route path="/notifications" element={<Notifications />} />
                    <Route path="/statistics" element={<Statistics />} />
                    <Route path="/dashboard" element={<Dashboard />} />
                    <Route path="/admin" element={<Dashboard />} />
                    <Route path="/admin/dashboard" element={<Dashboard />} />
                    {/* Library Management System Routes */}
                    <Route path="/reading-statistics" element={<ReadingStatistics />} />
                    <Route path="*" element={<Navigate to="/" replace />} />
                  </Routes>
                </Layout>
              }
            />
          </Routes>

          {/* Toast Notifications */}
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 4000,
              style: {
                background: "var(--bg-tertiary)",
                color: "var(--text-primary)",
              },
              success: {
                duration: 3000,
                style: {
                  background: "var(--color-success)",
                  color: "var(--text-inverse)",
                },
              },
              error: {
                style: {
                  background: "var(--color-danger)",
                  color: "var(--text-inverse)",
                },
              },
            }}
          />

          {/* AI Chat Bubble - Available on all pages */}
          <AIChatBubble />
        </div>
      </Router>
    </ThemeProvider>
  );
}

export default App;
