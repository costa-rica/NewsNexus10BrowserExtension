import React, { useState, useEffect } from 'react';
import Login from '@/components/Login';
import AddArticle from '@/components/AddArticle';
import browser from 'webextension-polyfill';
import '@pages/panel/Panel.css';

interface UserData {
  token: string;
  username: string;
  email: string;
  id: number;
  isAdmin: boolean;
}

export default function Panel() {
  const [user, setUser] = useState<UserData | null>(null);
  const [apiUrl, setApiUrl] = useState<string>("");
  const [isLoading, setIsLoading] = useState(true);

  // Load user data and API URL from browser.storage.local on mount
  useEffect(() => {
    const loadData = async () => {
      try {
        const result = await browser.storage.local.get(['userData', 'apiUrl']);
        if (result.userData) {
          setUser(result.userData);
        }
        if (result.apiUrl) {
          setApiUrl(result.apiUrl);
        }
      } catch (error) {
        console.error('Error loading data:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
  }, []);

  const handleLoginSuccess = async (token: string, userData: Omit<UserData, 'token'>) => {
    const newUserData: UserData = {
      token,
      ...userData,
    };

    // Save to browser.storage.local
    try {
      await browser.storage.local.set({ userData: newUserData });
      setUser(newUserData);
    } catch (error) {
      console.error('Error saving user data:', error);
    }
  };

  const handleLogout = async () => {
    try {
      await browser.storage.local.remove('userData');
      setUser(null);
      // Keep apiUrl in storage so user doesn't have to reselect it
    } catch (error) {
      console.error('Error logging out:', error);
    }
  };

  const handleApiUrlChange = async (newApiUrl: string) => {
    setApiUrl(newApiUrl);
    try {
      await browser.storage.local.set({ apiUrl: newApiUrl });
    } catch (error) {
      console.error('Error saving API URL:', error);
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
