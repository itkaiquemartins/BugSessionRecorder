// Dev-only. Imported FIRST by main.tsx: ES imports run before a module body, so installing the chrome.* mock
// from main.tsx itself came too late for modules (like the i18n one) that read chrome.storage while loading.
import { installChromeMock, startFakeLiveFeed } from "./chrome-mock";

installChromeMock();
if (new URLSearchParams(window.location.search).has("livefeed")) {
  startFakeLiveFeed();
}
