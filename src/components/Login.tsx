/**
 * Login Component for Browser Extension
 *
 * Simplified version adapted for browser extension popup
 * Uses simple React state management (Redux will be added later)
 */

import React, { useState, useEffect } from "react";

interface LoginProps {
  onLoginSuccess: (token: string, user: { username: string; email: string; id: number; isAdmin: boolean }) => void;
  initialApiUrl?: string;
  onApiUrlChange: (apiUrl: string) => void;
}

// Parse API URL list from environment variable
const getApiUrlList = (): string[] => {
  try {
    const urlListEnv = import.meta.env.VITE_API_BASE_URL_LIST;
    if (urlListEnv) {
      return JSON.parse(urlListEnv);
    }
  } catch (error) {
    console.error("Error parsing VITE_API_BASE_URL_LIST:", error);
  }
  // Fallback to localhost if parsing fails
  return ["http://localhost:3000"];
};

const CUSTOM_OPTION = "CUSTOM";

export default function Login({ onLoginSuccess, initialApiUrl, onApiUrlChange }: LoginProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const apiUrlList = getApiUrlList();
  const [selectedApiOption, setSelectedApiOption] = useState<string>("");
  const [customApiUrl, setCustomApiUrl] = useState("");

  // Initialize API URL selection
  useEffect(() => {
    if (initialApiUrl) {
      // Check if the initial URL is in the predefined list
      if (apiUrlList.includes(initialApiUrl)) {
        setSelectedApiOption(initialApiUrl);
      } else {
        // It's a custom URL
        setSelectedApiOption(CUSTOM_OPTION);
        setCustomApiUrl(initialApiUrl);
      }
    } else {
      // Default to first option
      setSelectedApiOption(apiUrlList[0] || "");
    }
  }, [initialApiUrl]);

  // Get the actual API URL to use
  const getActiveApiUrl = (): string => {
    if (selectedApiOption === CUSTOM_OPTION) {
      return customApiUrl;
    }
    return selectedApiOption;
  };

  // Handle API URL selection change
  const handleApiUrlChange = (value: string) => {
    setSelectedApiOption(value);
    if (value !== CUSTOM_OPTION) {
      onApiUrlChange(value);
    }
  };

  // Handle custom URL change
  const handleCustomUrlChange = (value: string) => {
    setCustomApiUrl(value);
    onApiUrlChange(value);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    const apiUrl = getActiveApiUrl();
    if (!apiUrl) {
      setError("Please select or enter an API URL");
      setIsLoading(false);
      return;
    }

    try {
      const response = await fetch(
        `${apiUrl}/users/login`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        }
      );

      const contentType = response.headers.get("Content-Type");
      let resJson = null;

      if (contentType?.includes("application/json")) {
        resJson = await response.json();
      }

      if (response.ok && resJson) {
        // Call parent callback to handle successful login
        onLoginSuccess(resJson.token, {
          username: resJson.user.username,
          email: resJson.user.email || email,
          id: resJson.user.id,
          isAdmin: resJson.user.isAdmin || false,
        });
      } else {
        const errorMessage =
          resJson?.error || `Server error: ${response.status}`;
        setError(errorMessage);
      }
    } catch (err) {
      console.error("Login error:", err);
      setError("Failed to connect to server. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col w-full h-full p-6 bg-white dark:bg-gray-900 overflow-y-auto">
      <div className="mb-6">
        <h1 className="mb-2 font-semibold text-gray-800 text-xl dark:text-white/90">
          Sign In to NewsNexus
        </h1>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Add articles from any webpage
        </p>
      </div>

      <form onSubmit={handleLogin} className="space-y-5">
        {/* Error Message */}
        {error && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-500 dark:bg-red-900/20">
            <p className="text-sm text-red-700 dark:text-red-400">{error}</p>
          </div>
        )}

        {/* API URL Selector */}
        <div>
          <label
            htmlFor="apiUrl"
            className="block mb-2 text-sm font-medium text-gray-700 dark:text-gray-300"
          >
            API Server <span className="text-red-500">*</span>
          </label>
          <select
            id="apiUrl"
            value={selectedApiOption}
            onChange={(e) => handleApiUrlChange(e.target.value)}
            required
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-800 dark:border-gray-700 dark:text-white"
          >
            {apiUrlList.map((url) => (
              <option key={url} value={url}>
                {url}
              </option>
            ))}
            <option value={CUSTOM_OPTION}>Custom</option>
          </select>
        </div>

        {/* Custom API URL Input - shown when Custom is selected */}
        {selectedApiOption === CUSTOM_OPTION && (
          <div>
            <label
              htmlFor="customApiUrl"
              className="block mb-2 text-sm font-medium text-gray-700 dark:text-gray-300"
            >
              Custom API URL <span className="text-red-500">*</span>
            </label>
            <input
              id="customApiUrl"
              type="url"
              placeholder="https://api.example.com"
              value={customApiUrl}
              onChange={(e) => handleCustomUrlChange(e.target.value)}
              required
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-800 dark:border-gray-700 dark:text-white"
            />
          </div>
        )}

        {/* Email Field */}
        <div>
          <label
            htmlFor="email"
            className="block mb-2 text-sm font-medium text-gray-700 dark:text-gray-300"
          >
            Email <span className="text-red-500">*</span>
          </label>
          <input
            id="email"
            type="email"
            placeholder="info@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-800 dark:border-gray-700 dark:text-white"
          />
        </div>

        {/* Password Field */}
        <div>
          <label
            htmlFor="password"
            className="block mb-2 text-sm font-medium text-gray-700 dark:text-gray-300"
          >
            Password <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              required
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-800 dark:border-gray-700 dark:text-white"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
            >
              {showPassword ? (
                <EyeIcon className="w-5 h-5" />
              ) : (
                <EyeCloseIcon className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={isLoading}
          className="w-full px-6 py-2 bg-blue-500 hover:bg-blue-600 dark:bg-blue-600 dark:hover:bg-blue-700 text-white rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isLoading ? "Signing in..." : "Sign in"}
        </button>
      </form>
    </div>
  );
}

// Eye icon components (simplified SVG icons)
const EyeIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg
    className={className}
    fill="currentColor"
    viewBox="0 0 20 20"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path d="M10 12a2 2 0 100-4 2 2 0 000 4z" />
    <path
      fillRule="evenodd"
      d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z"
      clipRule="evenodd"
    />
  </svg>
);

const EyeCloseIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg
    className={className}
    fill="currentColor"
    viewBox="0 0 20 20"
    xmlns="http://www.w3.org/2000/svg"
  >
    <path
      fillRule="evenodd"
      d="M3.707 2.293a1 1 0 00-1.414 1.414l14 14a1 1 0 001.414-1.414l-1.473-1.473A10.014 10.014 0 0019.542 10C18.268 5.943 14.478 3 10 3a9.958 9.958 0 00-4.512 1.074l-1.78-1.781zm4.261 4.26l1.514 1.515a2.003 2.003 0 012.45 2.45l1.514 1.514a4 4 0 00-5.478-5.478z"
      clipRule="evenodd"
    />
    <path d="M12.454 16.697L9.75 13.992a4 4 0 01-3.742-3.741L2.335 6.578A9.98 9.98 0 00.458 10c1.274 4.057 5.065 7 9.542 7 .847 0 1.669-.105 2.454-.303z" />
  </svg>
);
