/**
 * AddArticle Component Example for Browser Extension
 *
 * Main screen for adding articles from browser
 * Includes auto-population of current tab URL
 * Conditionally renders RecentlyApprovedByUser component
 *
 * References:
 * - NewsNexus10Portal: src/app/(dashboard)/articles/add-delete/page.tsx
 */

import React, { useEffect, useState, useCallback } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { updateStateArray, toggleShowRecentlyApprovedByUser } from "@/store/slices/userSlice";
import { RecentlyApprovedByUser } from "./RecentlyApprovedByUser";
import { ModalInformationOk } from "./modals/ModalInformationOk";
import { getCurrentTabUrl } from "@/utils/browserUtils";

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

export default function AddArticle() {
  const dispatch = useAppDispatch();
  const { token, stateArray = [], showRecentlyApprovedByUser } = useAppSelector(
    (state) => state.user
  );

  const [newArticle, setNewArticle] = useState<NewArticle>({
    publicationName: "",
    title: "",
    url: "",
    publishedDate: "",
    content: "",
  });

  const [inputErrors, setInputErrors] = useState({
    publicationName: false,
    title: false,
    publishedDate: false,
    content: false,
  });

  const [alertModal, setAlertModal] = useState<{
    show: boolean;
    variant: "success" | "error" | "warning";
    title: string;
    message: string;
  }>({
    show: false,
    variant: "success",
    title: "",
    message: "",
  });

  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch states array on mount if not already loaded
  const fetchStatesArray = useCallback(async () => {
    if (!token) return;

    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_BASE_URL}/states`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (!response.ok) {
        throw new Error(`Server Error: ${response.status}`);
      }

      const result = await response.json();

      if (result.statesArray && Array.isArray(result.statesArray)) {
        const tempStatesArray = result.statesArray.map(
          (stateObj: { id: number; name: string }) => ({
            ...stateObj,
            selected: false,
          })
        );
        dispatch(updateStateArray(tempStatesArray));
      }
    } catch (error) {
      console.error("Error fetching states:", error);
    }
  }, [token, dispatch]);

  // Auto-populate current tab URL on mount
  useEffect(() => {
    const populateUrlFromTab = async () => {
      const url = await getCurrentTabUrl();
      setNewArticle((prev) => ({ ...prev, url }));
    };

    populateUrlFromTab();

    // Fetch states if not already loaded
    if (!stateArray || stateArray.length === 0) {
      fetchStatesArray();
    }
  }, [stateArray, fetchStatesArray]);

  const handleSubmit = async () => {
    if (!token) return;

    const selectedStateObjs = stateArray.filter((st) => st.selected);

    // Validate required fields
    const errors = {
      publicationName: !newArticle.publicationName,
      title: !newArticle.title,
      publishedDate: !newArticle.publishedDate,
      content: !newArticle.content,
    };
    setInputErrors(errors);

    if (Object.values(errors).some((error) => error)) {
      setAlertModal({
        show: true,
        variant: "warning",
        title: "Missing Required Fields",
        message:
          "Please fill in all required fields: publication name, title, published date, and content.",
      });
      return;
    }

    if (selectedStateObjs.length === 0) {
      setAlertModal({
        show: true,
        variant: "warning",
        title: "State Required",
        message: "Please select at least one state.",
      });
      return;
    }

    setIsSubmitting(true);

    const requestBody = {
      ...newArticle,
      stateObjArray: selectedStateObjs,
      isApproved: true,
      kmNotes: "added via browser extension",
    };

    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_BASE_URL}/articles/add-article`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(requestBody),
        }
      );

      const resJson = await response.json();

      if (response.status === 400) {
        setAlertModal({
          show: true,
          variant: "error",
          title: "Error",
          message: resJson.message || "Failed to add article.",
        });
      } else if (response.ok) {
        setAlertModal({
          show: true,
          variant: "success",
          title: "Success",
          message: "Successfully added article!",
        });

        // Clear form except URL
        const currentUrl = newArticle.url;
        setNewArticle({
          publicationName: "",
          title: "",
          url: currentUrl,
          publishedDate: "",
          content: "",
        });

        // Reset state selections
        const clearedStates = stateArray.map((st) => ({ ...st, selected: false }));
        dispatch(updateStateArray(clearedStates));

        // Reset input errors
        setInputErrors({
          publicationName: false,
          title: false,
          publishedDate: false,
          content: false,
        });

        // If RecentlyApprovedByUser is shown, it will refresh on next render
        // Best practice: component handles its own refresh via useEffect
      }
    } catch (error) {
      console.error("Error adding article:", error);
      setAlertModal({
        show: true,
        variant: "error",
        title: "Error",
        message: "Failed to add article. Please try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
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

    const clearedStates = stateArray.map((st) => ({ ...st, selected: false }));
    dispatch(updateStateArray(clearedStates));

    setInputErrors({
      publicationName: false,
      title: false,
      publishedDate: false,
      content: false,
    });
  };

  const handleStateSelection = (stateId: number) => {
    const updated = stateArray.map((state) =>
      state.id === stateId ? { ...state, selected: !state.selected } : state
    );
    dispatch(updateStateArray(updated));
  };

  return (
    <div className="flex flex-col gap-4 p-4 bg-white dark:bg-gray-900 min-h-[500px] overflow-y-auto">
      <h1 className="text-lg font-semibold text-gray-800 dark:text-gray-200">
        Add Article
      </h1>

      {/* Show Recently Approved Button - only when table is hidden */}
      {!showRecentlyApprovedByUser && (
        <button
          onClick={() => dispatch(toggleShowRecentlyApprovedByUser())}
          className="self-start rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-600 dark:bg-brand-600 dark:hover:bg-brand-700"
        >
          Show Recently Approved by Me
        </button>
      )}

      {/* Recently Approved Component - conditionally rendered */}
      {showRecentlyApprovedByUser && <RecentlyApprovedByUser />}

      {/* Form Section */}
      <div className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-800">
        <div className="space-y-4">
          {/* Publication Name */}
          <div>
            <label
              htmlFor="publicationName"
              className="block mb-1 text-sm font-medium text-gray-700 dark:text-gray-300"
            >
              Publication Name <span className="text-error-500">*</span>
            </label>
            <input
              id="publicationName"
              type="text"
              value={newArticle.publicationName}
              onChange={(e) =>
                setNewArticle({ ...newArticle, publicationName: e.target.value })
              }
              className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500 dark:bg-gray-700 dark:text-white ${
                inputErrors.publicationName
                  ? "border-error-500"
                  : "border-gray-300 dark:border-gray-600"
              }`}
            />
          </div>

          {/* Title */}
          <div>
            <label
              htmlFor="title"
              className="block mb-1 text-sm font-medium text-gray-700 dark:text-gray-300"
            >
              Title <span className="text-error-500">*</span>
            </label>
            <input
              id="title"
              type="text"
              value={newArticle.title}
              onChange={(e) => setNewArticle({ ...newArticle, title: e.target.value })}
              className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500 dark:bg-gray-700 dark:text-white ${
                inputErrors.title
                  ? "border-error-500"
                  : "border-gray-300 dark:border-gray-600"
              }`}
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
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
            />
          </div>

          {/* Published Date */}
          <div>
            <label
              htmlFor="publishedDate"
              className="block mb-1 text-sm font-medium text-gray-700 dark:text-gray-300"
            >
              Published Date <span className="text-error-500">*</span>
            </label>
            <input
              id="publishedDate"
              type="date"
              value={newArticle.publishedDate}
              onChange={(e) =>
                setNewArticle({ ...newArticle, publishedDate: e.target.value })
              }
              className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500 dark:bg-gray-700 dark:text-white ${
                inputErrors.publishedDate
                  ? "border-error-500"
                  : "border-gray-300 dark:border-gray-600"
              }`}
            />
          </div>

          {/* States Multi-Select */}
          <div>
            <label className="block mb-1 text-sm font-medium text-gray-700 dark:text-gray-300">
              States <span className="text-error-500">*</span>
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
                    className="w-4 h-4 text-brand-500 focus:ring-brand-500"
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
              Content <span className="text-error-500">*</span>
            </label>
            <textarea
              id="content"
              value={newArticle.content}
              onChange={(e) => setNewArticle({ ...newArticle, content: e.target.value })}
              className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500 dark:bg-gray-700 dark:text-white min-h-[120px] ${
                inputErrors.content
                  ? "border-error-500"
                  : "border-gray-300 dark:border-gray-600"
              }`}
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
              className="px-4 py-2 text-sm font-medium text-white bg-brand-500 rounded-lg hover:bg-brand-600 disabled:opacity-50 disabled:cursor-not-allowed dark:bg-brand-600 dark:hover:bg-brand-700"
            >
              {isSubmitting ? "Submitting..." : "Submit"}
            </button>
          </div>
        </div>
      </div>

      {/* Alert Modal */}
      {alertModal.show && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full mx-4">
            <ModalInformationOk
              title={alertModal.title}
              message={alertModal.message}
              variant={alertModal.variant}
              onClose={() => setAlertModal({ ...alertModal, show: false })}
            />
          </div>
        </div>
      )}
    </div>
  );
}
