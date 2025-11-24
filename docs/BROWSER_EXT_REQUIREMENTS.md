# Browser Extension Requirements

## Project Overview

This document outlines the requirements for building a cross-browser extension (Firefox and Chrome) for NewsNexus. The extension will allow users to quickly add articles from any webpage they're browsing, maintaining visual consistency with the NewsNexus10Portal web application.

## Technology Stack

### Core Technologies
- **Framework**: WXT (Modern cross-browser extension framework with Vite)
- **UI Library**: React 18+
- **Language**: TypeScript
- **Styling**: TailwindCSS
- **State Management**: Redux Toolkit with browser.storage.local persistence
- **Build Tool**: Vite (via WXT)
- **Manifest Version**: V3 (required for Chrome Web Store)

### Why WXT?
WXT provides:
- Unified development for Chrome and Firefox
- Built-in Vite support for fast development
- Hot Module Replacement (HMR) for extension development
- Automatic manifest generation for both browsers
- TypeScript support out of the box

## Extension Type & UI

### Display Format
- **Type**: Browser popup (opened via extension icon click)
- **Appearance**: Styled to look like a sidebar
- **Dimensions**: Popup window with fixed width (approximately 400px) and variable height

### Theme Support
- Light mode and dark mode support
- Theme preference stored in Redux state and persisted via browser.storage.local
- Matches NewsNexus10Portal color scheme and styling

## Architecture & State Management

### Redux Toolkit Configuration
- **Store setup**: Using Redux Toolkit with custom middleware for browser.storage.local persistence
- **Persistence**: All Redux state persisted to `browser.storage.local` (persists across sessions)
- **Hydration**: State automatically rehydrated on extension popup open

### User Slice (Redux)
The user slice will manage:
- **Authentication**:
  - `token` (string | null) - JWT token stored in browser.storage.local
  - `username` (string | null)
  - `email` (string | null)
  - `userId` (number | null)
  - `isAdmin` (boolean)
- **Application State**:
  - `stateArray` (StateItem[]) - US states for article association
  - `theme` ('light' | 'dark') - Theme preference
  - `showRecentlyApprovedByUser` (boolean) - Toggle for Recently Approved table visibility

### Navigation & Routing

#### Navigation Flow
1. **Initial Load**:
   - If `token` exists in Redux state → Show AddArticle screen
   - If `token` is null → Show Login screen

2. **Post-Login**:
   - On successful login, dispatch `loginUser(payload)` action
   - Automatically navigate to AddArticle screen

3. **Within AddArticle Screen**:
   - Form at top (always visible)
   - "Show Recently Approved by Me" button (conditionally rendered when table is hidden)
   - RecentlyApprovedByUser table (conditionally rendered when toggle is active)

#### Navigation Implementation
- Use React conditional rendering (no need for react-router in a popup)
- Single-page component that switches views based on Redux state

## Components & Screens

### 1. Login Component

**File**: `src/components/Login.tsx`

**Reference**: See `docs/browser-extension-components-examples/Login.example.tsx`

**Purpose**: Authenticate users with NewsNexus API

**UI Elements**:
- Email input field (required)
- Password input field with show/hide toggle (required)
- "Sign in" button
- Error message display area

**Functionality**:
- POST to `${VITE_API_BASE_URL}/users/login`
- Request body: `{ email, password }`
- On success:
  - Dispatch `loginUser({ token, user: { username, email, id, isAdmin } })`
  - Navigate to AddArticle screen
- On error:
  - Display error message from API response
- On mount: If user already has token, redirect to AddArticle

**Styling**:
- Simplified version of NewsNexus10Portal LoginForm
- No dual-column layout (no KM logo)
- Compact design for popup window
- TailwindCSS classes matching portal theme

### 2. AddArticle Component

**File**: `src/components/AddArticle.tsx`

**Reference**: See `docs/browser-extension-components-examples/AddArticle.example.tsx`

**Purpose**: Main screen for adding new articles to NewsNexus

**UI Elements**:
- **Form Section** (always visible):
  - Publication Name (text input, required)
  - Title (text input, required)
  - URL (text input, auto-populated with current tab URL)
  - Published Date (date input, required)
  - States (multi-select dropdown, required)
  - Content (textarea, required)
  - Submit button
  - Clear button

- **Toggle Button** (conditionally rendered):
  - "Show Recently Approved by Me" button
  - Only visible when `showRecentlyApprovedByUser === false`

- **RecentlyApprovedByUser Component** (conditionally rendered):
  - Only visible when `showRecentlyApprovedByUser === true`

**Functionality**:
- **On Mount**:
  - Fetch current active tab URL using `chrome.tabs.query()` / `browser.tabs.query()`
  - Auto-populate URL field with current tab URL
  - Fetch states array from API if not in Redux state

- **Form Validation**:
  - Validate all required fields before submission
  - Show red border on invalid fields
  - Display error modal for validation failures

- **Submit Article**:
  - Endpoint: POST `${VITE_API_BASE_URL}/articles/add-article`
  - Headers: `Authorization: Bearer ${token}`, `Content-Type: application/json`
  - Request body:
    ```typescript
    {
      publicationName: string,
      title: string,
      url: string,
      publishedDate: string, // YYYY-MM-DD format
      content: string,
      stateObjArray: StateItem[], // filtered from stateArray where selected === true
      isApproved: true,
      kmNotes: "added via browser extension"
    }
    ```
  - On success (200):
    - Show success modal: "Successfully added article"
    - Clear all form fields EXCEPT URL (keep URL populated)
    - Reset stateArray selections in Redux
    - If RecentlyApprovedByUser is visible, refresh its data
  - On error (400):
    - Show error modal with API error message

- **Clear Form**:
  - Clear all fields EXCEPT URL
  - Reset state selections

- **Toggle Recently Approved**:
  - Dispatch `toggleShowRecentlyApprovedByUser()` action
  - Expands/collapses the table below the form

**Auto-Population of Current Tab URL**:
```typescript
// Use browser extension API to get current tab URL
const getCurrentTabUrl = async () => {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  return tabs[0]?.url || '';
};
```

**Styling**:
- Compact form layout suitable for popup
- Same color scheme and input styling as NewsNexus10Portal
- Responsive to popup width constraints

### 3. RecentlyApprovedByUser Component

**File**: `src/components/RecentlyApprovedByUser.tsx`

**Reference**: See `docs/browser-extension-components-examples/RecentlyApprovedByUser.example.tsx`

**Purpose**: Display recently approved articles by the logged-in user

**UI Elements**:
- Header with title: "Recently Approved by {username}"
- Close button (X) in top-left corner
- Refresh button in top-right
- Data table with columns:
  - **Article ID** (number)
  - **Title** (string, truncated with expand option)
  - **Created At** (timestamp, formatted as date/time)
- Pagination controls (5 rows per page)
- Search/filter input

**Functionality**:
- **On Mount / On Refresh**:
  - Endpoint: GET `${VITE_API_BASE_URL}/articles-approveds/for-component`
  - Headers: `Authorization: Bearer ${token}`
  - Response: `{ articlesArray: ApprovedArticleForComponent[] }`
  - Update local state with fetched data

- **Close Button**:
  - Dispatch `toggleShowRecentlyApprovedByUser()` to hide component

- **Refresh Button**:
  - Re-fetch data from API
  - Show loading state during fetch

- **Data Display**:
  - Use @tanstack/react-table for table functionality
  - Sortable columns
  - Pagination (5 items per page)
  - Global search across all columns

**Data Type**:
```typescript
interface ApprovedArticleForComponent {
  articleId: number;
  title: string;
  createdAt: string; // ISO timestamp
}
```

**Styling**:
- Compact table design for popup
- Only 3 columns (vs full table in web portal)
- Matches NewsNexus10Portal table styling
- Responsive to popup width

### 4. Modal Components

#### ModalInformationOk

**File**: `src/components/modals/ModalInformationOk.tsx`

**Reference**: See `docs/browser-extension-components-examples/ModalInformationOk.example.tsx`

**Purpose**: Display informational messages with single "OK" button

**Props**:
```typescript
interface ModalInformationOkProps {
  title: string;
  message: string;
  onOk?: () => void;
  onClose: () => void;
  okButtonText?: string; // default: "OK"
  variant?: "info" | "success" | "error" | "warning"; // default: "info"
}
```

**Usage**:
- Success messages after article submission
- Error messages for API failures
- Validation error messages

#### ModalInformationYesOrNo

**File**: `src/components/modals/ModalInformationYesOrNo.tsx`

**Reference**: See `docs/browser-extension-components-examples/ModalInformationYesOrNo.example.tsx`

**Purpose**: Display confirmation dialogs with Yes/No options

**Props**:
```typescript
interface ModalInformationYesOrNoProps {
  title: string;
  message: string;
  onYes?: () => void;
  onNo?: () => void;
  onClose: () => void;
  yesButtonText?: string; // default: "Yes"
  noButtonText?: string; // default: "No"
  yesButtonStyle?: "danger" | "primary"; // default: "danger"
}
```

**Usage**:
- Confirmation before clearing form
- Logout confirmation

**Styling**:
- Match NewsNexus10Portal modal styling exactly
- Overlay backdrop with centered modal
- Variant-based color schemes (success, error, warning, info)

## API Integration

### Environment Variables

**File**: `.env`

```
VITE_API_BASE_URL=https://api.newsnexus.com
```

- Use Vite's `import.meta.env.VITE_API_BASE_URL` to access in code
- Different `.env.development` and `.env.production` files for different environments

### API Endpoints

#### 1. User Login
- **Endpoint**: `POST /users/login`
- **Request Body**: `{ email: string, password: string }`
- **Response**: `{ token: string, user: { username: string, email: string, id: number, isAdmin: boolean } }`
- **Used By**: Login component

#### 2. Get States Array
- **Endpoint**: `GET /states`
- **Headers**: `Authorization: Bearer ${token}`
- **Response**: `{ statesArray: { id: number, name: string }[] }`
- **Used By**: AddArticle component (on mount)

#### 3. Add Article
- **Endpoint**: `POST /articles/add-article`
- **Headers**: `Authorization: Bearer ${token}`, `Content-Type: application/json`
- **Request Body**:
  ```json
  {
    "publicationName": "string",
    "title": "string",
    "url": "string",
    "publishedDate": "YYYY-MM-DD",
    "content": "string",
    "stateObjArray": [{ "id": 1, "name": "California", "selected": true }],
    "isApproved": true,
    "kmNotes": "added via browser extension"
  }
  ```
- **Response (200)**: `{ message: "Article added successfully", articleId: number }`
- **Response (400)**: `{ message: "Error message" }`
- **Used By**: AddArticle component

#### 4. Get Recently Approved Articles
- **Endpoint**: `GET /articles-approveds/for-component`
- **Headers**: `Authorization: Bearer ${token}`
- **Response**: `{ articlesArray: ApprovedArticleForComponent[] }`
- **Used By**: RecentlyApprovedByUser component

## Browser Extension Specific Features

### 1. Current Tab URL Auto-Population

Use the browser extension API to get the current active tab's URL:

```typescript
// src/utils/browserUtils.ts
export const getCurrentTabUrl = async (): Promise<string> => {
  try {
    // Chrome/Firefox compatibility
    const browserAPI = typeof chrome !== 'undefined' ? chrome : browser;
    const tabs = await browserAPI.tabs.query({ active: true, currentWindow: true });
    return tabs[0]?.url || '';
  } catch (error) {
    console.error('Error getting current tab URL:', error);
    return '';
  }
};
```

### 2. Permissions Required

**manifest.json** (generated by WXT):
```json
{
  "permissions": [
    "activeTab",
    "tabs",
    "storage"
  ]
}
```

- `activeTab`: Access current tab URL
- `tabs`: Query tab information
- `storage`: Use browser.storage.local for state persistence

## State Persistence with browser.storage

### Redux Middleware for Persistence

Unlike the web portal which uses `redux-persist` with localStorage, the extension should use browser.storage.local directly:

```typescript
// src/store/middleware/storageMiddleware.ts
import { Middleware } from '@reduxjs/toolkit';

export const storageMiddleware: Middleware = (store) => (next) => (action) => {
  const result = next(action);

  // Save state to browser.storage.local after each action
  const state = store.getState();
  browser.storage.local.set({ reduxState: state });

  return result;
};
```

### State Hydration on Popup Open

```typescript
// src/store/index.ts
import { configureStore } from '@reduxjs/toolkit';
import userReducer from './slices/userSlice';
import { storageMiddleware } from './middleware/storageMiddleware';

// Load initial state from browser.storage.local
const loadState = async () => {
  const result = await browser.storage.local.get('reduxState');
  return result.reduxState || undefined;
};

export const initializeStore = async () => {
  const preloadedState = await loadState();

  return configureStore({
    reducer: {
      user: userReducer,
    },
    preloadedState,
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware().concat(storageMiddleware),
  });
};
```

## Project Structure

```
browser-extension/
├── src/
│   ├── components/
│   │   ├── Login.tsx
│   │   ├── AddArticle.tsx
│   │   ├── RecentlyApprovedByUser.tsx
│   │   └── modals/
│   │       ├── ModalInformationOk.tsx
│   │       └── ModalInformationYesOrNo.tsx
│   ├── store/
│   │   ├── index.ts
│   │   ├── slices/
│   │   │   └── userSlice.ts
│   │   └── middleware/
│   │       └── storageMiddleware.ts
│   ├── utils/
│   │   └── browserUtils.ts
│   ├── types/
│   │   └── index.ts
│   ├── entrypoints/
│   │   └── popup/
│   │       ├── index.html
│   │       ├── App.tsx
│   │       └── main.tsx
│   └── styles/
│       └── globals.css
├── public/
│   └── icon/
│       ├── icon-16.png
│       ├── icon-48.png
│       └── icon-128.png
├── docs/
│   ├── BROWSER_EXT_REQUIREMENTS.md (this file)
│   └── browser-extension-components-examples/
│       ├── Login.example.tsx
│       ├── AddArticle.example.tsx
│       ├── RecentlyApprovedByUser.example.tsx
│       ├── ModalInformationOk.example.tsx
│       └── ModalInformationYesOrNo.example.tsx
├── .env.development
├── .env.production
├── package.json
├── tsconfig.json
├── tailwind.config.js
├── wxt.config.ts
└── README.md
```

## Design Consistency with NewsNexus10Portal

### Colors & Theming
- Use exact same TailwindCSS color tokens as NewsNexus10Portal:
  - `brand-*` colors for primary actions
  - `error-*` colors for errors and danger actions
  - `success-*` colors for success states
  - `warning-*` colors for warnings
  - `gray-*` colors for text and borders

### Typography
- Same font family and sizes as portal
- Heading styles: `text-title-xl`, `text-lg`
- Body text: `text-sm`, `text-base`

### Component Styling
- Input fields: Rounded corners, focus rings, dark mode support
- Buttons: Same padding, hover states, disabled states
- Modals: Same overlay, backdrop, and animation styles
- Tables: Same row hover effects, borders, and spacing

### Dark Mode
- Implement same dark mode class toggling system
- Use `dark:` prefix in TailwindCSS classes
- Store theme preference in Redux state

## Development Workflow

### Setup
```bash
npm create wxt@latest
cd browser-extension
npm install
npm install react react-dom
npm install @reduxjs/toolkit react-redux
npm install @tanstack/react-table
npm install tailwindcss postcss autoprefixer
npx tailwindcss init -p
```

### Development
```bash
npm run dev        # Start development mode with HMR
npm run dev:firefox # Start development for Firefox
```

### Build
```bash
npm run build          # Build for production (both browsers)
npm run build:firefox  # Build for Firefox only
npm run build:chrome   # Build for Chrome only
```

### Testing
```bash
# Chrome
1. Go to chrome://extensions/
2. Enable "Developer mode"
3. Click "Load unpacked"
4. Select .output/chrome-mv3 directory

# Firefox
1. Go to about:debugging#/runtime/this-firefox
2. Click "Load Temporary Add-on"
3. Select manifest.json from .output/firefox-mv3 directory
```

## Best Practices

### TypeScript
- Use strict TypeScript configuration
- Define interfaces for all props and state
- Use proper typing for Redux actions and state
- No `any` types allowed

### React
- Use functional components with hooks
- Use React.memo() for performance optimization where needed
- Proper error boundaries for error handling
- Clean up effects and subscriptions

### Redux
- Use Redux Toolkit's `createSlice` for reducers
- Use typed hooks (`useAppDispatch`, `useAppSelector`)
- Keep state normalized and minimal
- Use middleware for side effects

### Extension Development
- Always check for browser API availability (Chrome vs Firefox)
- Handle permissions gracefully
- Test on both Chrome and Firefox
- Minimize bundle size for faster load times

### Security
- Never store sensitive data in plain text
- Validate all user inputs
- Sanitize data before API requests
- Use HTTPS for all API calls
- Implement proper CORS handling

## Future Enhancements (Out of Scope for v1)

- Offline mode with local storage queue
- Bulk article import from bookmarks
- Article preview before submission
- Options page for extension settings
- Keyboard shortcuts for quick actions
- Browser context menu integration
- Badge counter for pending articles
- Sync settings across browsers via browser.storage.sync

## Success Criteria

1. Extension installs successfully on Chrome and Firefox
2. User can log in with NewsNexus credentials
3. Current tab URL auto-populates in AddArticle form
4. User can submit articles with all required fields
5. Form validation prevents invalid submissions
6. Success/error modals display appropriate messages
7. Recently Approved table displays user's recent additions
8. State persists across popup close/reopen
9. Light/dark mode works correctly
10. All styling matches NewsNexus10Portal design system
