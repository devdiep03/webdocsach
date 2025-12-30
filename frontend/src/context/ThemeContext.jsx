import React, { createContext, useContext, useState, useEffect } from "react";

const ThemeContext = createContext();

export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem("theme") || "light";
  });

  const [fontSize, setFontSize] = useState(() => {
    return localStorage.getItem("fontSize") || "medium";
  });

  const [lineHeight, setLineHeight] = useState(() => {
    return localStorage.getItem("lineHeight") || "normal";
  });

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    document.documentElement.setAttribute("data-font-size", fontSize);
    document.documentElement.setAttribute("data-line-height", lineHeight);

    localStorage.setItem("theme", theme);
    localStorage.setItem("fontSize", fontSize);
    localStorage.setItem("lineHeight", lineHeight);
  }, [theme, fontSize, lineHeight]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === "light" ? "dark" : "light"));
  };

  const changeFontSize = (size) => {
    setFontSize(size);
  };

  const changeLineHeight = (height) => {
    setLineHeight(height);
  };

  const resetSettings = () => {
    setTheme("light");
    setFontSize("medium");
    setLineHeight("normal");
  };

  return (
    <ThemeContext.Provider
      value={{
        theme,
        fontSize,
        lineHeight,
        toggleTheme,
        changeFontSize,
        changeLineHeight,
        resetSettings,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
};

export default ThemeContext;
