/**
 * AddArticle Component
 *
 * Allows users to manually add articles to the News Nexus system.
 * Includes form validation and API integration for article submission.
 */

import React, { useState, useEffect } from "react";
import browser from "webextension-polyfill";

interface AddArticleProps {
  token: string;
  username: string;
  apiUrl: string;
  onLogout?: () => void;
}

interface StateItem {
  id: number;
  name: string;
  abbreviation: string;
}

interface NewArticle {
  publicationName: string;
  title: string;
  url: string;
  publishedDate: string;
  content: string;
  stateIds: number[];
}

export default function AddArticle({
  token,
  username,
  apiUrl,
  onLogout,
}: AddArticleProps) {
  const [newArticle, setNewArticle] = useState<NewArticle>({
    publicationName: "",
    title: "",
    url: "",
    publishedDate: "",
    content: "",
    stateIds: [],
  });

  const [stateArray, setStateArray] = useState<StateItem[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<{
    id: number;
    title: string;
  } | null>(null);
  const [notificationExpanded, setNotificationExpanded] = useState(true);

  // Load states from browser storage on mount and listen for changes
  useEffect(() => {
    const loadStates = async () => {
      try {
        const result = await browser.storage.local.get(["states"]);
        console.log("[AddArticle] Loaded states from storage:", {
          hasStates: !!result.states,
          isArray: Array.isArray(result.states),
          count: result.states?.length,
        });
        if (result.states && Array.isArray(result.states)) {
          setStateArray(result.states);
          console.log(
            "[AddArticle] States loaded:",
            result.states.length,
            "states"
          );
        } else {
          console.warn("[AddArticle] No states found in storage");
        }
      } catch (error) {
        console.error("[AddArticle] Error loading states:", error);
      }
    };

    // Load states initially
    loadStates();

    // Listen for storage changes (when states are fetched)
    const handleStorageChange = (
      changes: { [key: string]: browser.Storage.StorageChange },
      areaName: string
    ) => {
      if (areaName === "local" && changes.states) {
        console.log("[AddArticle] States updated in storage, reloading...");
        loadStates();
      }
    };

    browser.storage.onChanged.addListener(handleStorageChange);

    return () => {
      browser.storage.onChanged.removeListener(handleStorageChange);
    };
  }, []);

  const handleGetCurrentUrl = async () => {
    try {
      // Try browser API (Firefox)
      if (typeof browser !== "undefined" && browser.tabs) {
        const tabs = await browser.tabs.query({
          active: true,
          currentWindow: true,
        });
        if (tabs[0]?.url) {
          setNewArticle((prev) => ({ ...prev, url: tabs[0].url || "" }));
        }
      }
      // Try chrome API (Chrome)
      else if (typeof chrome !== "undefined" && chrome.tabs) {
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
          if (tabs[0]?.url) {
            setNewArticle((prev) => ({ ...prev, url: tabs[0].url || "" }));
          }
        });
      }
    } catch (error) {
      console.error("Error getting current tab URL:", error);
    }
  };

  const handleSubmit = async () => {
    // Clear previous messages
    setSubmitError(null);
    setSubmitSuccess(null);

    // Validation
    const errors: string[] = [];
    if (!newArticle.publicationName.trim()) {
      errors.push("Publication Name is required");
    }
    if (!newArticle.title.trim()) {
      errors.push("Title is required");
    }
    if (!newArticle.url.trim()) {
      errors.push("URL is required");
    }
    if (!newArticle.publishedDate) {
      errors.push("Published Date is required");
    }
    if (!newArticle.content.trim()) {
      errors.push("Content is required");
    }
    if (newArticle.stateIds.length === 0) {
      errors.push("At least one State must be selected");
    }

    if (errors.length > 0) {
      setSubmitError(errors.join(", "));
      return;
    }

    // Convert stateIds to stateObjArray
    const stateObjArray = newArticle.stateIds
      .map((stateId) => stateArray.find((state) => state.id === stateId))
      .filter((state): state is StateItem => state !== undefined);

    // Prepare request body
    const requestBody = {
      publicationName: newArticle.publicationName,
      title: newArticle.title,
      description: newArticle.content,
      content: newArticle.content,
      url: newArticle.url,
      publishedDate: newArticle.publishedDate,
      stateObjArray: stateObjArray,
      isApproved: true, // Auto-approve manually added articles
    };

    setIsSubmitting(true);

    try {
      const response = await fetch(`${apiUrl}/articles/add-article`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(requestBody),
      });

      const contentType = response.headers.get("Content-Type");
      let resJson = null;

      if (contentType?.includes("application/json")) {
        resJson = await response.json();
      }

      if (response.ok && resJson?.result) {
        // Clear form first, then show success message
        const articleId = resJson.newArticle?.id || 0;
        const articleTitle = resJson.newArticle?.title || newArticle.title;
        handleClear();
        setSubmitSuccess({
          id: articleId,
          title: articleTitle,
        });
        setNotificationExpanded(true);
      } else {
        const errorMessage =
          resJson?.error ||
          resJson?.message ||
          `Server error: ${response.status}`;
        setSubmitError(`Failed to add article: ${errorMessage}`);
        setNotificationExpanded(true);
      }
    } catch (err) {
      console.error("Submit error:", err);
      setSubmitError("Failed to connect to server. Please try again.");
      setNotificationExpanded(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClear = () => {
    setNewArticle({
      publicationName: "",
      title: "",
      url: "",
      publishedDate: "",
      content: "",
      stateIds: [],
    });
    setSubmitError(null);
    // Don't clear success message - let user see it
  };

  const handleStateSelection = (stateId: number) => {
    setNewArticle((prev) => {
      const isSelected = prev.stateIds.includes(stateId);
      return {
        ...prev,
        stateIds: isSelected
          ? prev.stateIds.filter((id) => id !== stateId)
          : [...prev.stateIds, stateId],
      };
    });
  };

  return (
    <div className="flex flex-col gap-4 p-6 bg-white dark:bg-gray-900 h-full overflow-y-auto">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          {import.meta.env.VITE_ENVIRONMENT === "dev" && (
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">
              Last updated: Nov 24, 2025 9:48 AM PST
            </p>
          )}
          <h1 className="text-lg font-semibold text-gray-800 dark:text-gray-200">
            Add Article
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-gray-600 dark:text-gray-400">
            {username}
          </span>
          {onLogout && (
            <button
              onClick={onLogout}
              className="text-sm text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
            >
              Logout
            </button>
          )}
        </div>
      </div>

      {/* Notification Area */}
      {(submitSuccess || submitError) && (
        <>
          {notificationExpanded ? (
            <>
              {/* Success Message - Expanded */}
              {submitSuccess && (
                <div className="relative p-4 rounded-lg bg-green-50 border border-green-500 dark:bg-green-900/20 dark:border-green-700">
                  <button
                    onClick={() => setNotificationExpanded(false)}
                    className="absolute top-2 right-2 text-green-700 dark:text-green-400 hover:text-green-900 dark:hover:text-green-200 text-xl leading-none"
                    aria-label="Minimize notification"
                  >
                    ×
                  </button>
                  <p className="text-base font-semibold text-green-700 dark:text-green-400 mb-2">
                    Success!
                  </p>
                  <p className="text-sm text-green-700 dark:text-green-400 mb-1">
                    This article is{" "}
                    <span className="font-bold underline">
                      Article ID: {submitSuccess.id}
                    </span>
                  </p>
                  <p className="text-sm text-green-700 dark:text-green-400">
                    {submitSuccess.title}
                  </p>
                </div>
              )}

              {/* Error Message - Expanded */}
              {submitError && (
                <div className="relative p-3 rounded-lg bg-red-50 border border-red-500 dark:bg-red-900/20 dark:border-red-700">
                  <button
                    onClick={() => setNotificationExpanded(false)}
                    className="absolute top-2 right-2 text-red-700 dark:text-red-400 hover:text-red-900 dark:hover:text-red-200 text-xl leading-none"
                    aria-label="Minimize notification"
                  >
                    ×
                  </button>
                  <p className="text-sm text-red-700 dark:text-red-400">
                    {submitError}
                  </p>
                </div>
              )}
            </>
          ) : (
            /* Collapsed Notification Bar */
            <button
              onClick={() => setNotificationExpanded(true)}
              className="w-full p-2 rounded-lg border bg-gray-50 border-gray-300 text-gray-700 dark:bg-gray-800 dark:border-gray-600 dark:text-gray-300 text-sm font-medium text-left hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
            >
              View last notification
            </button>
          )}
        </>
      )}

      {/* Form Section */}
      <div className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-800">
        <div className="space-y-4">
          {/* Publication Name */}
          <div>
            <label
              htmlFor="publicationName"
              className="block mb-1 text-sm font-medium text-gray-700 dark:text-gray-300"
            >
              Publication Name <span className="text-red-500">*</span>
            </label>
            <input
              id="publicationName"
              type="text"
              value={newArticle.publicationName}
              onChange={(e) =>
                setNewArticle({
                  ...newArticle,
                  publicationName: e.target.value,
                })
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
              placeholder="Enter publication name"
            />
          </div>

          {/* Title */}
          <div>
            <label
              htmlFor="title"
              className="block mb-1 text-sm font-medium text-gray-700 dark:text-gray-300"
            >
              Title <span className="text-red-500">*</span>
            </label>
            <input
              id="title"
              type="text"
              value={newArticle.title}
              onChange={(e) =>
                setNewArticle({ ...newArticle, title: e.target.value })
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
              placeholder="Enter article title"
            />
          </div>

          {/* URL */}
          <div>
            <button
              type="button"
              onClick={handleGetCurrentUrl}
              className="mb-1 text-sm font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 hover:underline"
            >
              URL
            </button>
            <input
              id="url"
              type="text"
              value={newArticle.url}
              onChange={(e) =>
                setNewArticle({ ...newArticle, url: e.target.value })
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
              placeholder="Click label above or enter URL manually"
            />
          </div>

          {/* Published Date */}
          <div>
            <label
              htmlFor="publishedDate"
              className="block mb-1 text-sm font-medium text-gray-700 dark:text-gray-300"
            >
              Published Date <span className="text-red-500">*</span>
            </label>
            <input
              id="publishedDate"
              type="date"
              value={newArticle.publishedDate}
              onChange={(e) =>
                setNewArticle({ ...newArticle, publishedDate: e.target.value })
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
            />
          </div>

          {/* States Multi-Select */}
          <div>
            <label className="block mb-1 text-sm font-medium text-gray-700 dark:text-gray-300">
              States <span className="text-red-500">*</span>
            </label>
            <div className="border border-gray-300 dark:border-gray-600 rounded-lg p-3 max-h-32 overflow-y-auto dark:bg-gray-700">
              {stateArray.map((state) => (
                <label
                  key={state.id}
                  className="flex items-center gap-2 py-1 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-600 rounded px-2"
                >
                  <input
                    type="checkbox"
                    checked={newArticle.stateIds.includes(state.id)}
                    onChange={() => handleStateSelection(state.id)}
                    className="w-4 h-4 text-blue-500 focus:ring-blue-500"
                  />
                  <span className="text-sm text-gray-700 dark:text-gray-300">
                    {state.name}
                  </span>
                </label>
              ))}
            </div>
          </div>

          {/* Content */}
          <div>
            <label
              htmlFor="content"
              className="block mb-1 text-sm font-medium text-gray-700 dark:text-gray-300"
            >
              Content <span className="text-red-500">*</span>
            </label>
            <textarea
              id="content"
              value={newArticle.content}
              onChange={(e) =>
                setNewArticle({ ...newArticle, content: e.target.value })
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white min-h-[120px]"
              placeholder="Enter article content"
            />
          </div>

          {/* Buttons */}
          <div className="flex gap-3 pt-2">
            <button
              onClick={handleClear}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-200 rounded-lg hover:bg-gray-300 dark:bg-gray-600 dark:text-gray-300 dark:hover:bg-gray-500"
            >
              Clear
            </button>
            <button
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-500 rounded-lg hover:bg-blue-600 dark:bg-blue-600 dark:hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? "Submitting..." : "Submit"}
            </button>
          </div>

          {/* API URL Display */}
          <div className="pt-2">
            <p className="text-xs text-gray-500 dark:text-gray-400">
              API: {apiUrl}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
