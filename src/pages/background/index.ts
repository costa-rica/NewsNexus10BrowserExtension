console.log('background script loaded');

// Handle extension icon click to open sidebar/panel
// @ts-ignore - browser global exists via webextension-polyfill
if (typeof chrome !== 'undefined' && chrome.action) {
  // Chrome/Chromium browsers
  chrome.action.onClicked.addListener(async (tab) => {
    // Check if sidePanel API exists (Chrome 114+)
    if (chrome.sidePanel && chrome.sidePanel.open) {
      try {
        await chrome.sidePanel.open({ windowId: tab.windowId });
      } catch (error) {
        console.error('Error opening side panel:', error);
      }
    }
  });
}

// @ts-ignore - browser global exists via webextension-polyfill
if (typeof browser !== 'undefined' && browser.browserAction) {
  // Firefox
  browser.browserAction.onClicked.addListener(() => {
    // @ts-ignore - sidebarAction exists in Firefox
    if (browser.sidebarAction && browser.sidebarAction.open) {
      // @ts-ignore
      browser.sidebarAction.open();
    }
  });
}
