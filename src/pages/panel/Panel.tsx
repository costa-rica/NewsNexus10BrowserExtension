import React, { useState, useEffect } from "react";
import Login from "@/components/Login";
import AddArticle from "@/components/AddArticle";
import browser from "webextension-polyfill";
import "@pages/panel/Panel.css";

interface UserData {
  token: string;
  username: string;
  email: string;
  id: number;
  isAdmin: boolean;
}

// Get default API URL from environment variable
const getDefaultApiUrl = (): string => {
  try {
    const urlListEnv = import.meta.env.VITE_API_BASE_URL_LIST;
    if (urlListEnv) {
      const urlList = JSON.parse(urlListEnv);
      if (urlList && urlList.length > 0) {
        return urlList[0];
      }
    }
  } catch (error) {
    console.error("Error parsing VITE_API_BASE_URL_LIST:", error);
  }
  return "http://localhost:3000"; // Fallback default
};

export default function Panel() {
  const [user, setUser] = useState<UserData | null>(null);
  const [apiUrl, setApiUrl] = useState<string>("");
  const [isLoading, setIsLoading] = useState(true);

  const fetchAndStoreStates = async (apiUrlToUse: string) => {
    try {
      console.log("[Panel] Fetching states from:", `${apiUrlToUse}/states`);
      const response = await fetch(`${apiUrlToUse}/states`);
      console.log("[Panel] States response status:", response.status);
      if (response.ok) {
        const data = await response.json();
        console.log("[Panel] States data received:", data);
        if (data.statesArray) {
          await browser.storage.local.set({ states: data.statesArray });
          console.log(
            "[Panel] States saved to storage:",
            data.statesArray.length,
            "states"
          );
        }
      }
    } catch (error) {
      console.error("[Panel] Error fetching states:", error);
    }
  };

  // Load user data and API URL from browser.storage.local on mount
  useEffect(() => {
    const loadData = async () => {
      try {
        const result = await browser.storage.local.get([
          "userData",
          "apiUrl",
          "states",
        ]);
        console.log("[Panel] Loaded from storage:", {
          hasUserData: !!result.userData,
          apiUrl: result.apiUrl,
          hasStates: !!result.states,
          statesCount: result.states?.length,
        });

        if (result.userData) {
          setUser(result.userData);
        }

        // Use stored apiUrl or set default
        let urlToUse = result.apiUrl;
        if (!urlToUse) {
          urlToUse = getDefaultApiUrl();
          console.log(
            "[Panel] No API URL in storage, using default:",
            urlToUse
          );
          await browser.storage.local.set({ apiUrl: urlToUse });
        }
        setApiUrl(urlToUse);

        // Fetch states if not already in storage
        if (!result.states && urlToUse) {
          console.log("[Panel] No states in storage, fetching from API...");
          await fetchAndStoreStates(urlToUse);
        } else if (result.states) {
          console.log("[Panel] States already in storage, skipping fetch");
        }
      } catch (error) {
        console.error("Error loading data:", error);
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Detect and follow system/browser theme preference
  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");

    const updateTheme = (e: MediaQueryList | MediaQueryListEvent) => {
      if (e.matches) {
        document.documentElement.classList.add("dark");
      } else {
        document.documentElement.classList.remove("dark");
      }
    };

    // Set initial theme
    updateTheme(mediaQuery);

    // Listen for theme changes
    mediaQuery.addEventListener("change", updateTheme);

    return () => {
      mediaQuery.removeEventListener("change", updateTheme);
    };
  }, []);

  const handleLoginSuccess = async (
    token: string,
    userData: Omit<UserData, "token">
  ) => {
    const newUserData: UserData = {
      token,
      ...userData,
    };

    // Save to browser.storage.local
    try {
      await browser.storage.local.set({ userData: newUserData });
      setUser(newUserData);

      // Fetch states after login if not already fetched
      const result = await browser.storage.local.get(["states", "apiUrl"]);
      if (!result.states && result.apiUrl) {
        console.log("[Panel] Fetching states after login...");
        await fetchAndStoreStates(result.apiUrl);
      }
    } catch (error) {
      console.error("Error saving user data:", error);
    }
  };

  const handleLogout = async () => {
    try {
      await browser.storage.local.remove("userData");
      setUser(null);
      // Keep apiUrl in storage so user doesn't have to reselect it
    } catch (error) {
      console.error("Error logging out:", error);
    }
  };

  const handleApiUrlChange = async (newApiUrl: string) => {
    setApiUrl(newApiUrl);
    try {
      await browser.storage.local.set({ apiUrl: newApiUrl });

      // Clear old states and fetch new ones when API URL changes
      console.log("[Panel] API URL changed to:", newApiUrl);
      console.log("[Panel] Clearing old states and fetching new ones...");
      await browser.storage.local.remove("states");
      await fetchAndStoreStates(newApiUrl);
    } catch (error) {
      console.error("Error saving API URL:", error);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center w-full h-screen bg-white dark:bg-gray-900">
        <p className="text-gray-600 dark:text-gray-400">Loading...</p>
      </div>
    );
  }

  return (
    <div className="w-full h-screen">
      {user ? (
        <AddArticle
          token={user.token}
          username={user.username}
          apiUrl={apiUrl}
          onLogout={handleLogout}
        />
      ) : (
        <Login
          onLoginSuccess={handleLoginSuccess}
          initialApiUrl={apiUrl}
          onApiUrlChange={handleApiUrlChange}
        />
      )}
    </div>
  );
}
