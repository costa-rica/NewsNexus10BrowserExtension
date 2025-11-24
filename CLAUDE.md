# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a browser extension boilerplate template for Chrome and Firefox using Vite, React 19, TypeScript, and Tailwind CSS 4. It uses Manifest V3 and includes all possible extension pages (popup, options, newtab, devtools, content scripts, background, side panel).

## Development Commands

### Build and Development
- `npm run dev` or `npm run dev:chrome` - Start development mode for Chrome with file watching (uses nodemon)
- `npm run dev:firefox` - Start development mode for Firefox with file watching
- `npm run build` or `npm run build:chrome` - Create production build for Chrome (outputs to `dist_chrome/`)
- `npm run build:firefox` - Create production build for Firefox (outputs to `dist_firefox/`)

### Testing Extension Locally
**Chrome:** Load unpacked extension from `dist_chrome/` folder at chrome://extensions (enable Developer mode)
**Firefox:** Load temporary add-on from `dist_firefox/` folder at about:debugging#/runtime/this-firefox

Note: There are no test scripts in this template - it's a boilerplate for extension development.

## Architecture

### Dual Browser Build System
The project uses **separate Vite configurations** for Chrome and Firefox due to manifest differences:

- `vite.config.base.ts` - Shared configuration with plugins (React, Tailwind, tsconfigPaths, custom plugins)
- `vite.config.chrome.ts` - Chrome-specific config (uses `service_worker` for background script)
- `vite.config.firefox.ts` - Firefox-specific config (uses `scripts` array for background script)

Both configs merge the base config and use `@crxjs/vite-plugin` to handle extension-specific builds.

### Custom Vite Plugins
The `custom-vite-plugins.ts` file contains two plugins:

1. **stripDevIcons** - Removes dev icons from production builds (dev icons are only shown in development)
2. **crxI18n** - Handles internationalization by copying locale files from `src/locales/` to `_locales/` in the build output (controlled by `localize` flag in `vite.config.base.ts`)

### Extension Pages Architecture
All extension pages follow a consistent pattern in `src/pages/`:
```
pages/
├── background/    - Background service worker/scripts
├── content/       - Content scripts injected into web pages
├── devtools/      - DevTools panel
├── newtab/        - New tab override page
├── options/       - Extension options page
├── panel/         - Side panel (not included by default)
└── popup/         - Extension popup
```

Each page directory typically contains:
- `index.tsx` or `index.ts` - Entry point
- `<PageName>.tsx` - React component
- `index.css` - Optional CSS (can be deleted if using only Tailwind)

### Manifest Configuration
- `manifest.json` - Base manifest with all page declarations
- `manifest.dev.json` - Development-only overrides (dev icons)
- Version is auto-injected from `package.json` during build

The manifest includes ALL possible extension pages by default. **You will likely need to remove unused pages:**
1. Delete the page directory from `src/pages/`
2. Remove corresponding entry from `manifest.json`

### Content Scripts
Content scripts are configured in `manifest.json` and injected via `@crxjs/vite-plugin` with CSS injection enabled (`contentScripts.injectCss: true`).

### Side Panel
The side panel source exists in `src/pages/panel/` but is NOT included in builds by default (to avoid cross-browser warnings). To enable for Chrome, add to `manifest.json`:
```json
{
  "permissions": ["activeTab", "sidePanel"],
  "side_panel": {
    "default_path": "src/pages/panel/index.html"
  }
}
```

### Internationalization (i18n)
i18n is **disabled by default**. To enable:
1. Set `localize: true` in `vite.config.base.ts`
2. Add translation files to `src/locales/` following Chrome i18n structure
3. Update manifest to use `__MSG_extName__` format

When enabled, the `crxI18n` plugin copies locale files to `_locales/` in the build output.

## Key Dependencies
- **@crxjs/vite-plugin** - Vite plugin for building Chrome/Firefox extensions
- **webextension-polyfill** - Cross-browser API support
- **@tailwindcss/vite** - Tailwind CSS v4 integration
- **nodemon** - File watching for development mode (triggers rebuilds)

## Development Features

### Component Timestamps
Some components include development timestamps to help verify you're viewing the latest version during active development. These timestamps:
- Are **only visible when `VITE_ENVIRONMENT=dev`** in your `.env` file
- Show the last update date and time in PST format (e.g., "Nov 24, 2025 2:46 PM PST")
- Are automatically hidden in production builds
- Should be manually updated with each significant component change

**Usage:**
```typescript
{import.meta.env.VITE_ENVIRONMENT === "dev" && (
  <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">
    Last updated: Nov 24, 2025 2:46 PM PST
  </p>
)}
```

To enable development timestamps, add to your `.env` file:
```
VITE_ENVIRONMENT=dev
```

## Important Notes
- Default build target is Chrome when running `npm run dev` or `npm run build`
- Development mode uses `__DEV__` environment variable to conditionally include dev icons
- The template uses `vite-tsconfig-paths` for TypeScript path mapping
- Public assets go in `public/` and are copied to the build output
- Background scripts differ between browsers: Chrome uses service_worker, Firefox uses scripts array
