# NewsNexus 10 Browser Extension

A Chrome and Firefox sidebar web browser extension that allows News Nexus 10 users to login and add / approve articles.

- This was adapted from the JohnBra/vite-web-extension template: https://github.com/JohnBra/vite-web-extension
- Big thank you to [JohnBra](https://github.com/JohnBra) 🙏 !
- See [docs/README_CLONED_PROJECT.md](docs/README_CLONED_PROJECT.md) for detailed setup and development information.

## Load your extension

For Chrome

1. Open - Chrome browser
2. Access - [chrome://extensions](chrome://extensions)
3. Tick - Developer mode
4. Find - Load unpacked extension
5. Select - `dist_chrome` folder in this project (after dev or build)

For Firefox

1. Open - Firefox browser
2. Access - [about:debugging#/runtime/this-firefox](about:debugging#/runtime/this-firefox)
3. Click - Load temporary Add-on
4. Select - any file in `dist_firefox` folder (i.e. `manifest.json`) in this project (after dev or build)
