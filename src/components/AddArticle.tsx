/**
 * AddArticle Component - UI Skeleton (non-functional placeholder)
 *
 * This is a placeholder component showing the UI structure.
 * Full functionality (API integration, validation, etc.) will be added in later steps.
 */

import React, { useState, useEffect } from "react";

interface AddArticleProps {
  token: string;
  username: string;
  apiUrl: string;
  onLogout?: () => void;
}

interface StateItem {
  id: number;
  name: string;
  selected: boolean;
}

interface NewArticle {
  publicationName: string;
  title: string;
  url: string;
  publishedDate: string;
  content: string;
}

// Sample states for UI demonstration
const SAMPLE_STATES: StateItem[] = [
  { id: 1, name: "California", selected: false },
  { id: 2, name: "Texas", selected: false },
  { id: 3, name: "Florida", selected: false },
  { id: 4, name: "New York", selected: false },
  { id: 5, name: "Pennsylvania", selected: false },
];

export default function AddArticle({ token, username, apiUrl, onLogout }: AddArticleProps) {
  const [newArticle, setNewArticle] = useState<NewArticle>({
    publicationName: "",
    title: "",
    url: "",
    publishedDate: "",
    content: "",
  });

  const [stateArray, setStateArray] = useState<StateItem[]>(SAMPLE_STATES);
  const [showRecentlyApproved, setShowRecentlyApproved] = useState(false);

  // Auto-populate current tab URL on mount
  useEffect(() => {
    const getCurrentTabUrl = async () => {
      try {
        // Try browser API (Firefox)
        if (typeof browser !== 'undefined' && browser.tabs) {
          const tabs = await browser.tabs.query({ active: true, currentWindow: true });
          if (tabs[0]?.url) {
            setNewArticle((prev) => ({ ...prev, url: tabs[0].url || "" }));
          }
        }
        // Try chrome API (Chrome)
        else if (typeof chrome !== 'undefined' && chrome.tabs) {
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

    getCurrentTabUrl();
  }, []);

  const handleSubmit = () => {
    // Placeholder - will be implemented later
    alert(`Submit functionality will be implemented in the next step!\n\nAPI URL: ${apiUrl || 'Not set'}\nWould submit to: ${apiUrl}/articles/add-article`);
  };

  const handleClear = () => {
    const currentUrl = newArticle.url;
    setNewArticle({
      publicationName: "",
      title: "",
      url: currentUrl,
      publishedDate: "",
      content: "",
    });

    setStateArray(stateArray.map((st) => ({ ...st, selected: false })));
  };

  const handleStateSelection = (stateId: number) => {
    const updated = stateArray.map((state) =>
      state.id === stateId ? { ...state, selected: !state.selected } : state
    );
    setStateArray(updated);
  };

  return (
    <div className="flex flex-col gap-4 p-6 bg-white dark:bg-gray-900 h-full overflow-y-auto">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h1 className="text-lg font-semibold text-gray-800 dark:text-gray-200">
          Add Article
        </h1>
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

      {/* Show Recently Approved Button - only when table is hidden */}
      {!showRecentlyApproved && (
        <button
          onClick={() => setShowRecentlyApproved(true)}
          className="self-start rounded-lg bg-blue-500 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-600 dark:bg-blue-600 dark:hover:bg-blue-700"
        >
          Show Recently Approved by Me
        </button>
      )}

      {/* Recently Approved Placeholder */}
      {showRecentlyApproved && (
        <div className="rounded-lg border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800">
          <div className="flex justify-between items-center mb-2">
            <h2 className="text-md font-semibold text-gray-700 dark:text-gray-300">
              Recently Approved by {username}
            </h2>
            <button
              onClick={() => setShowRecentlyApproved(false)}
              className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
            >
              ✕
            </button>
          </div>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            (Table component will be implemented in a later step)
          </p>
        </div>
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
                setNewArticle({ ...newArticle, publicationName: e.target.value })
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
              onChange={(e) => setNewArticle({ ...newArticle, title: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
              placeholder="Enter article title"
            />
          </div>

          {/* URL */}
          <div>
            <label
              htmlFor="url"
              className="block mb-1 text-sm font-medium text-gray-700 dark:text-gray-300"
            >
              URL
            </label>
            <input
              id="url"
              type="text"
              value={newArticle.url}
              onChange={(e) => setNewArticle({ ...newArticle, url: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
              placeholder="Auto-populated from current tab"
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
                    checked={state.selected}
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
              onChange={(e) => setNewArticle({ ...newArticle, content: e.target.value })}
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
              className="px-4 py-2 text-sm font-medium text-white bg-blue-500 rounded-lg hover:bg-blue-600 dark:bg-blue-600 dark:hover:bg-blue-700"
            >
              Submit
            </button>
          </div>
        </div>
      </div>

      {/* Placeholder Notice */}
      <div className="text-center p-2 bg-yellow-50 border border-yellow-200 rounded-lg dark:bg-yellow-900/20 dark:border-yellow-700">
        <p className="text-xs text-yellow-800 dark:text-yellow-200">
          Note: This is a UI skeleton. Full functionality will be added in the next step.
        </p>
      </div>
    </div>
  );
}
