import React from "react";
import Header from "../Header";
import Footer from "../Footer";
import MobileNavigation from "../MobileNavigation";
import "../../styles/mobile.css";

const Layout = ({ children }) => {
  return (
    <div className="app-layout theme-surface">
      <Header />
      <main className="main-content mobile-container theme-surface">
        {children}
      </main>
      <Footer />
      <MobileNavigation />
    </div>
  );
};

export default Layout;
