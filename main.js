let playlists = [];
let currentIndex = -1;
let currentObjectUrls = [];

let currentSpeedIndex = 2;
let isSwitching = false;
let currentCategoryFilter = "ALL";
let idleTimer = null;

let lastMouseX = -1;
let lastMouseY = -1;

let selectedWallpapers = new Set();
let activeFilterView = "all"; // "all" | "custom" | playlist name
let selectedTags = new Set();
let searchQuery = "";

// IndexedDB Storage Helper
const dbName = "WallpaperExtensionDB";
function openDB() {
  return new Promise((resolve) => {
    try {
      const request = indexedDB.open(dbName, 1);
      request.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains("wallpapers")) {
          db.createObjectStore("wallpapers", { keyPath: "id" });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch (e) {
      resolve(null);
    }
  });
}

async function saveCustomWallpaper(item) {
  const db = await openDB();
  if (!db) return;
  return new Promise((resolve) => {
    const tx = db.transaction("wallpapers", "readwrite");
    tx.objectStore("wallpapers").put(item);
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });
}

async function loadCustomWallpapers() {
  const db = await openDB();
  if (!db) return [];
  return new Promise((resolve) => {
    const tx = db.transaction("wallpapers", "readonly");
    const req = tx.objectStore("wallpapers").getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => resolve([]);
  });
}

async function deleteCustomWallpaper(id) {
  const db = await openDB();
  if (!db) return;
  return new Promise((resolve) => {
    const tx = db.transaction(["wallpapers"], "readwrite");
    tx.objectStore("wallpapers").delete(String(id));
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });
}

// DOM Elements
const videoElement = document.getElementById("wallpaper-video");
const videoElement2 = document.getElementById("wallpaper-video-2");
const videoElement3 = document.getElementById("wallpaper-video-3");
const videoElement4 = document.getElementById("wallpaper-video-4");
const videoElement5 = document.getElementById("wallpaper-video-5");
const syncBtn = document.getElementById("sync-btn");
const playPauseBtn = document.getElementById("playpause-btn");
const muteBtn = document.getElementById("mute-btn");
const volumeSlider = document.getElementById("volume-slider");
const speedBtn = document.getElementById("speed-btn");
const menuBtn = document.getElementById("menu-btn");
const nextBtn = document.getElementById("next-btn");
const selectorMenu = document.getElementById("selector-menu");
const galleryList = document.getElementById("gallery-list");
const addCustomBtn = document.getElementById("add-custom-btn");
const uploadModal = document.getElementById("upload-modal");
const dropZone = document.getElementById("drop-zone");
const triggerFilesBtn = document.getElementById("trigger-files-btn");
const videoFileInput = document.getElementById("video-file-input");
const uploadStatus = document.getElementById("upload-status");
const restartBtn = document.getElementById('restart-btn');
const hideBtn = document.getElementById("hide-btn");
const hideBtnIcon = document.getElementById("hide-btn-icon");
const loopBtn = document.getElementById("loop-btn");
const mangaBtn = document.getElementById("manga-btn");
const iwaraBtn = document.getElementById("iwara-btn");
const gamebananaBtn = document.getElementById("gamebanana-btn");
const f95Btn = document.getElementById("f95-btn");
const pawchiveBtn = document.getElementById("pawchive-btn");
const MANGA_URL = "https://nhentai.net/";
const IWARA_URL = "https://www.iwara.tv";
const GAMEBANANA_URL = "https://gamebanana.com/games/19567";
const F95ZONE_URL = "https://f95zone.to/sam/latest_alpha/#/cat=games/page=1/tags=783/notags=2265";
const PAWCHIVE_URL = "https://pawchive.pw/favorites";
const batchActions = document.getElementById("batch-actions");
const batchCount = document.getElementById("batch-count");
const batchTagBtn = document.getElementById("batch-tag-btn");
const batchClearBtn = document.getElementById("batch-clear-btn");
const IDLE_TIMEOUT = 1500;
const speeds = [0.5, 0.75, 1.0, 1.25, 1.5, 2.0];

const managerModal = document.getElementById("manager-modal");
const managerBtn = document.getElementById("manager-btn");
const closeManagerBtn = document.getElementById("close-manager-btn");
const managerGrid = document.getElementById("manager-grid");
const managerSearchInput = document.getElementById("manager-search-input");
const managerTagList = document.getElementById("manager-tag-list");
const managerPlaylistList = document.getElementById("manager-playlist-list");
const createPlaylistBtn = document.getElementById("create-playlist-btn");
const activeTagPills = document.getElementById("active-tag-pills");
const clearFiltersBtn = document.getElementById("clear-filters-btn");
const managerItemCount = document.getElementById("manager-item-count");

// SVGs
const dualBeat4SVG = `
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <rect x="2" y="4" width="7" height="16" rx="1"></rect>
    <rect x="11" y="4" width="7" height="16" rx="1"></rect>
    <text x="19" y="8" font-size="7" font-weight="bold" fill="currentColor" stroke="none">4</text>
  </svg>
`;

const dualBeat2SVG = `
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <rect x="2" y="4" width="7" height="16" rx="1"></rect>
    <rect x="11" y="4" width="7" height="16" rx="1"></rect>
    <text x="19" y="8" font-size="7" font-weight="bold" fill="currentColor" stroke="none">2</text>
  </svg>
`;

const syncSVG = `
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <rect x="2" y="4" width="8" height="16" rx="1.5"></rect>
    <rect x="14" y="4" width="8" height="16" rx="1.5"></rect>
  </svg>
`;

const mangaBookSVG = `
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"></path>
    <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"></path>
  </svg>
`;

const iwaraFilmSVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
  <rect x="2" y="2" width="20" height="20" rx="4" />
  <line x1="7" y1="2" x2="7" y2="22" />
  <line x1="17" y1="2" x2="17" y2="22" />
  <line x1="2" y1="12" x2="22" y2="12" />
  <line x1="2" y1="7" x2="7" y2="7" />
  <line x1="2" y1="17" x2="7" y2="17" />
  <line x1="17" y1="17" x2="22" y2="17" />
  <line x1="17" y1="7" x2="22" y2="7" />
</svg>`;

// GameBanana (Banana Icon)
const bananaSVG = `
  <svg viewBox="25 20 130 145" width="22" height="22" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">
    <path d="M 60 150 C 40 140, 35 100, 55 70 C 70 45, 100 30, 130 35 C 135 36, 138 40, 135 45 C 110 50, 85 65, 72 90 C 60 112, 62 135, 78 145 C 80 147, 78 152, 75 151 C 70 150, 64 152, 60 150 Z" stroke-width="12"/>
    <path d="M 130 35 C 135 32, 140 30, 143 33 C 145 36, 141 40, 135 45" stroke-width="10"/>
  </svg>
`;

// F95zone (Game Controller Icon)
const gameControllerSVG = `
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <rect x="2" y="6" width="20" height="12" rx="4"/>
    <path d="M6 12h4m-2-2v4"/>
    <circle cx="15" cy="11" r="1" fill="currentColor"/>
    <circle cx="18" cy="13" r="1" fill="currentColor"/>
  </svg>
`;

// Pawchive (Paw Icon)
const pawSVG = `
  <svg viewBox="3 2 18 19" width="22" height="22" fill="currentColor">
    <ellipse cx="6.5" cy="8.5" rx="1.8" ry="2.5" transform="rotate(-20 6.5 8.5)"/>
    <ellipse cx="10.5" cy="5.5" rx="1.8" ry="2.5" transform="rotate(-5 10.5 5.5)"/>
    <ellipse cx="15" cy="6" rx="1.8" ry="2.5" transform="rotate(10 15 6)"/>
    <ellipse cx="18.5" cy="9.5" rx="1.8" ry="2.5" transform="rotate(25 18.5 9.5)"/>
    <path d="M12 11.5c-3.2 0-5.8 2.1-5.8 4.2 0 2.8 2.2 4.3 5.8 4.3s5.8-1.5 5.8-4.3c0-2.1-2.6-4.2-5.8-4.2z"/>
  </svg>
`;

const muteSVG = `
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
    <line x1="23" y1="9" x2="17" y2="15"></line>
    <line x1="17" y1="9" x2="23" y2="15"></line>
  </svg>
`;

const unmuteSVG = `
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
    <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"></path>
  </svg>
`;

const eyeOpenSVG = `
  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
  <circle cx="12" cy="12" r="3"></circle>
`;

const eyeSlashSVG = `
  <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
  <line x1="1" y1="1" x2="23" y2="23"></line>
`;

const loopDisabledSVG = `
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="opacity: 0.5;">
    <polyline points="17 1 21 5 17 9"></polyline>
    <path d="M3 11V9a4 4 0 0 1 4-4h14"></path>
    <polyline points="7 23 3 19 7 15"></polyline>
    <path d="M21 13v2a4 4 0 0 1-4 4H3"></path>
  </svg>
`;

const loopEnabledSVG = `
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <polyline points="17 1 21 5 17 9"></polyline>
    <path d="M3 11V9a4 4 0 0 1 4-4h14"></path>
    <polyline points="7 23 3 19 7 15"></polyline>
    <path d="M21 13v2a4 4 0 0 1-4 4H3"></path>
    <path d="M11 9h2v6"></path> /* "1" badge indicating single-track loop */
  </svg>
`;

const beat4SVG = `
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M2 12h3l2-7 4 14 3-9 2 2h3"></path>
    <text x="17" y="8" font-size="8" font-weight="bold" fill="currentColor" stroke="none">4</text>
  </svg>
`;

const beat2SVG = `
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M2 12h3l2-7 4 14 3-9 2 2h3"></path>
    <text x="17" y="8" font-size="8" font-weight="bold" fill="currentColor" stroke="none">2</text>
  </svg>
`;

const webPane = document.getElementById("web-pane");
const closeWebBtn = document.getElementById("close-web-btn");
const webIframe = document.getElementById("web-iframe");
const webPaneTitle = document.getElementById("web-pane-title");

let currentActiveApp = null; 

function toggleWebPane(appUrl, appTitle) {
  if (document.body.classList.contains("web-active") && currentActiveApp !== appUrl) {
    webIframe.src = appUrl;
    webPaneTitle.textContent = appTitle;
    currentActiveApp = appUrl;
    return;
  }

  const isActive = document.body.classList.toggle("web-active");
  updateAllVideoFits();

  if (isActive) {
    webPane.classList.add("active");
    getOverlayVideos().forEach((el) => el.pause());
    if (webIframe.src !== appUrl) {
      webIframe.src = appUrl;
      webPaneTitle.textContent = appTitle;
    }
    currentActiveApp = appUrl;
  } else {
    webPane.classList.remove("active");
    currentActiveApp = null;
    getOverlayVideos().forEach((el) => {
      if (el.currentSrc && isSyncActive() && !videoElement.paused) {
        el.currentTime = videoElement.currentTime;
        el.play().catch(() => {});
      }
    });
  }
}

const paneResizer = document.getElementById("pane-resizer");

// Load saved width/height from localStorage on startup
const savedPaneWidth = localStorage.getItem("wallpaper_pane_width");
if (savedPaneWidth) {
document.documentElement.style.setProperty("--pane-width", `${savedPaneWidth}px`);
}
const savedPaneHeight = localStorage.getItem("wallpaper_pane_height");
if (savedPaneHeight) {
document.documentElement.style.setProperty("--pane-height", `${savedPaneHeight}px`);
}

if (paneResizer) {
let isResizing = false;

paneResizer.addEventListener("mousedown", (e) => {
e.preventDefault();
isResizing = true;
document.body.classList.add("is-resizing"); 
});

window.addEventListener("mousemove", (e) => {
if (!isResizing) return;

// Check the current browser orientation
const isPortrait = window.innerHeight > window.innerWidth;

if (isPortrait) {
  // Up/Down dragging for bottom panel
  const minHeight = 250;
  const maxHeight = window.innerHeight * 0.8;
  let newHeight = window.innerHeight - e.clientY;
  newHeight = Math.max(minHeight, Math.min(newHeight, maxHeight));
  document.documentElement.style.setProperty("--pane-height", `${newHeight}px`);
} else {
  // Left/Right dragging for side panel
  const minWidth = 250;
  const maxWidth = window.innerWidth * 0.8;
  let newWidth = window.innerWidth - e.clientX;
  newWidth = Math.max(minWidth, Math.min(newWidth, maxWidth));
  document.documentElement.style.setProperty("--pane-width", `${newWidth}px`);
}
});

window.addEventListener("mouseup", () => {
if (isResizing) {
  isResizing = false;
  document.body.classList.remove("is-resizing");
  
  // Save the specific dimension based on the orientation you just dragged in
  const isPortrait = window.innerHeight > window.innerWidth;
  if (isPortrait) {
    const finalHeight = getComputedStyle(document.documentElement).getPropertyValue("--pane-height").trim();
    localStorage.setItem("wallpaper_pane_height", parseInt(finalHeight, 10));
  } else {
    const finalWidth = getComputedStyle(document.documentElement).getPropertyValue("--pane-width").trim();
    localStorage.setItem("wallpaper_pane_width", parseInt(finalWidth, 10));
  }
}
});
}

if (closeWebBtn) {
  closeWebBtn.addEventListener("click", () => {
    document.body.classList.remove("web-active");
    updateAllVideoFits()
    webPane.classList.remove("active");
    currentActiveApp = null;
    getOverlayVideos().forEach((el) => {
      if (el.currentSrc && isSyncActive() && !videoElement.paused) {
        el.currentTime = videoElement.currentTime;
        el.play().catch(() => {});
      }
    });
  });
}

// Map the dock buttons to the Web Pane
if (mangaBtn) {
mangaBtn.innerHTML = mangaBookSVG;
mangaBtn.addEventListener("click", () => toggleWebPane(MANGA_URL, "Nhentai"));
}

if (iwaraBtn) {
iwaraBtn.innerHTML = iwaraFilmSVG;
iwaraBtn.addEventListener("click", () => toggleWebPane(IWARA_URL, "Iwara"));
}

if (gamebananaBtn) {
gamebananaBtn.innerHTML = bananaSVG;
gamebananaBtn.addEventListener("click", () => toggleWebPane(GAMEBANANA_URL, "GameBanana"));
}

if (f95Btn) {
f95Btn.innerHTML = gameControllerSVG;
f95Btn.addEventListener("click", () => toggleWebPane(F95ZONE_URL, "F95zone"));
}

if (pawchiveBtn) {
pawchiveBtn.innerHTML = pawSVG;
pawchiveBtn.addEventListener("click", () => toggleWebPane(PAWCHIVE_URL, "Pawchive"));
}

function getOverlayVideos() {
  return [videoElement2, videoElement3, videoElement4, videoElement5].filter(Boolean);
}

function updateVideoFit(el) {
  if (!el || !el.videoWidth || !el.videoHeight) return;
  const isSideBySide = (document.body.classList.contains("dual-active") || document.body.classList.contains("dual-beat-active"))
    && !document.body.classList.contains("web-active");

  if (!isSideBySide && el.videoHeight > el.videoWidth) {
    el.style.objectFit = "contain";
  } else {
    el.style.objectFit = "cover";
  }
}

function updateAllVideoFits() {
  updateVideoFit(videoElement);
  getOverlayVideos().forEach(updateVideoFit);
}

// Metadata Storage parity (for default wallpapers tags/playlists)
function getSavedMetadata() {
  try {
    const data = localStorage.getItem("wallpaper_metadata");
    return data ? JSON.parse(data) : {};
  } catch (e) {
    return {};
  }
}

function saveDefaultMetadata(id, meta) {
  const allMeta = getSavedMetadata();
  allMeta[id] = { ...allMeta[id], ...meta };
  localStorage.setItem("wallpaper_metadata", JSON.stringify(allMeta));
}

function getCustomPlaylists() {
  try {
    const data = localStorage.getItem("wallpaper_custom_playlists");
    return data ? JSON.parse(data) : [];
  } catch (e) {
    return [];
  }
}

function saveCustomPlaylists(list) {
  localStorage.setItem("wallpaper_custom_playlists", JSON.stringify(list));
}

async function updateItemMetadata(item, newTags, newPlaylists) {
  item.tags = newTags !== undefined ? newTags : (item.tags || []);
  item.playlists = newPlaylists !== undefined ? newPlaylists : (item.playlists || []);

  if (item.isCustom) {
    await saveCustomWallpaper(item); // IndexedDB for custom uploads
    } else {
    saveDefaultMetadata(item.id, { tags: item.tags, playlists: item.playlists }); // localStorage
  }

  await buildSelectorMenu();
  updatePlaylistDropdown();
}

// Persistent Storage Helpers
function getStoredState() {
  try {
    const saved = localStorage.getItem("wallpaper_state");
    return saved ? JSON.parse(saved) : null;
  } catch (e) {
    return null;
  }
}

function saveState(index, time) {
  try {
    localStorage.setItem("wallpaper_state", JSON.stringify({ index, time, completed: false }));
  } catch (e) {}
}

function markCompleted() {
  try {
    localStorage.setItem("wallpaper_state", JSON.stringify({ index: -1, time: 0, completed: true }));
  } catch (e) {}
}

function saveSetting(key, val) {
  localStorage.setItem(`wallpaper_${key}`, val);
}

function getSetting(key, defaultVal) {
  const saved = localStorage.getItem(`wallpaper_${key}`);
  if (saved === null) return defaultVal;
  if (saved === "true") return true;
  if (saved === "false") return false;
  return isNaN(Number(saved)) ? saved : Number(saved);
}

function applyPlaybackSpeed(speed) {
  if (videoElement) videoElement.playbackRate = speed;
  getOverlayVideos().forEach((el) => { el.playbackRate = speed; });
  if (speedBtn) speedBtn.textContent = `${speed}x`;
}

function updatePlayPauseUI(isPlaying) {
  if (playPauseBtn) playPauseBtn.textContent = isPlaying ? "⏸" : "▶";
}

function updateMuteButtonUI() {
  if (!muteBtn || !videoElement) return;
  muteBtn.innerHTML = videoElement.muted || videoElement.volume === 0 ? muteSVG : unmuteSVG;
}

function updateHideUI(isHidden) {
  if (!videoElement || !hideBtn || !hideBtnIcon) return;
  if (isHidden) {
    videoElement.classList.add("wallpaper-hidden");
    getOverlayVideos().forEach((el) => el.classList.add("wallpaper-hidden"));
    hideBtn.classList.add("hidden-active");
    hideBtnIcon.innerHTML = eyeSlashSVG;
  } else {
    videoElement.classList.remove("wallpaper-hidden");
    getOverlayVideos().forEach((el) => el.classList.remove("wallpaper-hidden"));
    hideBtn.classList.remove("hidden-active");
    hideBtnIcon.innerHTML = eyeOpenSVG;
  }
}

async function initWallpaper() {
  const savedVolume = getSetting("volume", 1);
  const isMuted = getSetting("isMuted", false); // Unmuted by default unless saved as muted
  const isPaused = getSetting("isPaused", false);
  const isHidden = getSetting("isHidden", false);
  const syncMode = getSetting("syncMode", "off");
  updateSyncUI(syncMode);

  if (videoElement) {
    videoElement.volume = savedVolume;
    videoElement.muted = isMuted;
  }
  if (volumeSlider) volumeSlider.value = savedVolume;
  updateMuteButtonUI();
  updateHideUI(isHidden);

  const savedSpeed = getSetting("speed", 1.0);
  const foundIdx = speeds.indexOf(savedSpeed);
  currentSpeedIndex = foundIdx !== -1 ? foundIdx : 2;

const defaults = (typeof defaultPlaylists !== "undefined") ? defaultPlaylists : [];
  const metaMap = getSavedMetadata();

  // Merge tags & playlists into defaults
  defaults.forEach(d => {
    d.tags = metaMap[d.id]?.tags || [];
    const savedPls = metaMap[d.id]?.playlists || [];
    
    // NEW: Auto-inject the folder category as a playlist
    const originPl = d.category || "General";
    d.playlists = Array.from(new Set([...savedPls, originPl]));
  });

  let customItems = [];
  try {
    customItems = await loadCustomWallpapers();
    customItems.forEach(c => {
      c.tags = c.tags || [];
      const savedPls = c.playlists || [];
      const originPl = c.category || "My Uploads";
      c.playlists = Array.from(new Set([...savedPls, originPl]));
    });
  } catch(e) {}

  playlists = [...defaults, ...customItems];
  if (playlists.length === 0) return;

  await buildSelectorMenu();
  updatePlaylistDropdown();

  const state = getStoredState();
  const targetIndex = (state && !state.completed && state.index >= 0 && state.index < playlists.length) 
    ? state.index 
    : Math.floor(Math.random() * playlists.length);
  
  const startTime = (state && !state.completed) ? state.time : 0;

  loadAndPlay(targetIndex, startTime, isPaused, isHidden);

  const isLooped = getSetting("isLooped", false);
  updateLoopUI(isLooped);
}

function revokeObjectUrls() {
  currentObjectUrls.forEach((url) => URL.revokeObjectURL(url));
  currentObjectUrls = [];
}

function getAssetUrl(path) {
  if (!path) return "";
  if (path.startsWith("blob:") || path.startsWith("data:") || path.startsWith("http")) return path;
  const cleanPath = path.replace(/^\/+/, "");
  if (typeof chrome !== "undefined" && chrome.runtime && chrome.runtime.getURL) {
    return chrome.runtime.getURL(cleanPath);
  }
  return cleanPath;
}

let beatRafId = null;
let syncPool = [];
const loadedPoolMap = new Map();

function getDualBeatPair(rawStep, totalCount) {
  if (totalCount <= 2) {
    return [0, 1];
  }
  return [(rawStep * 2) % totalCount, (rawStep * 2 + 1) % totalCount];
}

function loadBufferVideo(el, poolIndex, isPaused, isHidden) {
  const partner = syncPool[poolIndex];
  if (!el || !partner) return;

  loadedPoolMap.set(el, poolIndex);

  const partnerSrc = partner.isCustom
    ? URL.createObjectURL(partner.videoBlob)
    : getAssetUrl(partner.video);
  if (partner.isCustom) currentObjectUrls.push(partnerSrc);

  el.src = partnerSrc;
  el.muted = true;
  el.loop = videoElement.loop;
  el.playbackRate = speeds[currentSpeedIndex];
  el.classList.toggle("wallpaper-hidden", isHidden);

  el.addEventListener("loadedmetadata", () => {
    if (loadedPoolMap.get(el) !== poolIndex) return;

    const liveTime = videoElement ? videoElement.currentTime : 0;
    if (liveTime > 0 && el.duration) {
      el.currentTime = Math.min(liveTime, Math.max(0, el.duration - 0.15));
    }

    const isWebOpen = document.body.classList.contains("web-active");
    const currentlyPaused = videoElement ? videoElement.paused : isPaused;
    if (currentlyPaused || isHidden || isWebOpen) {
      el.pause();
    } else {
      el.play().catch(() => {});
    }
  }, { once: true });
}

function clearBufferElement(el) {
  if (!el) return;
  loadedPoolMap.delete(el);
  el.classList.remove("active-buffer", "slot-left", "slot-right");
  el.pause();
  el.removeAttribute("src");
  el.load();
}

function startBeatLoop(barsPerCut = 4) {
  stopBeatLoop();

  function tick() {
    const isFullBeat = document.body.classList.contains("beat-active");
    const isDualBeat = document.body.classList.contains("dual-beat-active");
    if ((!isFullBeat && !isDualBeat) || syncPool.length < 2) return;

    if (videoElement && videoElement2 && videoElement3 && !document.body.classList.contains("web-active")) {
      const track = syncPool[0];
      const bpm = (track && track.bpm) ? track.bpm : 120;
      const switchInterval = (240 / bpm) * barsPerCut;
      const rawStep = Math.floor(videoElement.currentTime / switchInterval);
      const isPaused = videoElement.paused;
      const isHidden = getSetting("isHidden", false);

      if (isDualBeat) {
        const [leftIdx, rightIdx] = getDualBeatPair(rawStep, syncPool.length);
        const [nextLeftIdx, nextRightIdx] = getDualBeatPair(rawStep + 1, syncPool.length);

        // Position master audio video (#wallpaper-video) if index 0 is on Left or Right
        document.body.classList.toggle("master-on-left", leftIdx === 0);
        document.body.classList.toggle("master-on-right", rightIdx === 0);

        const isEvenStep = rawStep % 2 === 0;
        const currLeftEl = isEvenStep ? videoElement2 : videoElement4;
        const currRightEl = isEvenStep ? videoElement3 : videoElement5;
        const nextLeftEl = isEvenStep ? videoElement4 : videoElement2;
        const nextRightEl = isEvenStep ? videoElement5 : videoElement3;

        // 1. Display current pair
        if (leftIdx !== 0 && currLeftEl) {
          if (loadedPoolMap.get(currLeftEl) !== leftIdx) {
            loadBufferVideo(currLeftEl, leftIdx, isPaused, isHidden);
          }
          currLeftEl.classList.add("slot-left", "active-buffer");
          currLeftEl.classList.remove("slot-right");
        } else if (currLeftEl) {
          currLeftEl.classList.remove("active-buffer");
        }

        if (rightIdx !== 0 && currRightEl) {
          if (loadedPoolMap.get(currRightEl) !== rightIdx) {
            loadBufferVideo(currRightEl, rightIdx, isPaused, isHidden);
          }
          currRightEl.classList.add("slot-right", "active-buffer");
          currRightEl.classList.remove("slot-left");
        } else if (currRightEl) {
          currRightEl.classList.remove("active-buffer");
        }

        // 2. Preload next pair into inactive buffers
        if (nextLeftEl) {
          nextLeftEl.classList.remove("active-buffer");
          if (nextLeftIdx !== 0) {
            nextLeftEl.classList.add("slot-left");
            nextLeftEl.classList.remove("slot-right");
            if (loadedPoolMap.get(nextLeftEl) !== nextLeftIdx) {
              loadBufferVideo(nextLeftEl, nextLeftIdx, isPaused, isHidden);
            }
          }
        }

        if (nextRightEl) {
          nextRightEl.classList.remove("active-buffer");
          if (nextRightIdx !== 0) {
            nextRightEl.classList.add("slot-right");
            nextRightEl.classList.remove("slot-left");
            if (loadedPoolMap.get(nextRightEl) !== nextRightIdx) {
              loadBufferVideo(nextRightEl, nextRightIdx, isPaused, isHidden);
            }
          }
        }
      } else {
        // Fullscreen Beat-Switch mode
        document.body.classList.remove("master-on-left", "master-on-right");
        const step = rawStep % syncPool.length;
        const nextStep = (step + 1) % syncPool.length;

        if (step === 0) {
          videoElement2.classList.remove("active-buffer");
          videoElement3.classList.remove("active-buffer");

          if (loadedPoolMap.get(videoElement2) !== 1) {
            loadBufferVideo(videoElement2, 1, isPaused, isHidden);
          }
        } else if (step % 2 === 1) {
          if (loadedPoolMap.get(videoElement2) !== step) {
            loadBufferVideo(videoElement2, step, isPaused, isHidden);
          }
          videoElement2.classList.add("active-buffer");
          videoElement3.classList.remove("active-buffer");

          if (nextStep !== 0 && loadedPoolMap.get(videoElement3) !== nextStep) {
            loadBufferVideo(videoElement3, nextStep, isPaused, isHidden);
          }
        } else {
          if (loadedPoolMap.get(videoElement3) !== step) {
            loadBufferVideo(videoElement3, step, isPaused, isHidden);
          }
          videoElement3.classList.add("active-buffer");
          videoElement2.classList.remove("active-buffer");

          if (nextStep !== 0 && loadedPoolMap.get(videoElement2) !== nextStep) {
            loadBufferVideo(videoElement2, nextStep, isPaused, isHidden);
          }
        }
      }
    }

    beatRafId = requestAnimationFrame(tick);
  }

  beatRafId = requestAnimationFrame(tick);
}

function stopBeatLoop() {
  if (beatRafId) {
    cancelAnimationFrame(beatRafId);
    beatRafId = null;
  }
  document.body.classList.remove("master-on-left", "master-on-right");
  getOverlayVideos().forEach((el) => el.classList.remove("active-buffer", "slot-left", "slot-right"));
}

function isSyncActive() {
  return document.body.classList.contains("dual-active") ||
         document.body.classList.contains("beat-active") ||
         document.body.classList.contains("dual-beat-active");
}

function buildSyncPool(track) {
  if (!track || track.duration == null) return [];
  const partners = playlists.filter((p) =>
    p.id !== track.id &&
    p.category === track.category &&
    p.duration != null &&
    Math.round(Math.abs(p.duration - track.duration) * 100) <= 1
  );
  if (partners.length === 0) return [];

  for (let i = partners.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [partners[i], partners[j]] = [partners[j], partners[i]];
  }

  return [track, ...partners];
}

function updateSyncUI(mode) {
  if (!syncBtn) return;
  if (mode === "beat") mode = "beat4";

  const icons = {
    off: syncSVG,
    split: syncSVG,
    beat4: beat4SVG,
    beat2: beat2SVG,
    dualBeat4: dualBeat4SVG,
    dualBeat2: dualBeat2SVG
  };

  const titles = {
    off: "Sync: Off",
    split: "Sync: Split 50/50",
    beat4: "Sync: Beat Switch (4 Bars)",
    beat2: "Sync: Beat Switch (2 Bars)",
    dualBeat4: "Sync: Split Beat Switch (4 Bars)",
    dualBeat2: "Sync: Split Beat Switch (2 Bars)"
  };

  syncBtn.innerHTML = icons[mode] || syncSVG;
  syncBtn.classList.toggle("active-control", mode !== "off");
  syncBtn.title = titles[mode] || "Sync: Off";
}

function stopSecondVideo() {
  stopBeatLoop();
  syncPool = [];
  loadedPoolMap.clear();
  document.body.classList.remove("dual-active", "beat-active", "dual-beat-active", "master-on-left", "master-on-right");
  getOverlayVideos().forEach(clearBufferElement);
  updateAllVideoFits();
}

function applySyncModeClasses(mode) {
  const isFullBeat = mode === "beat4" || mode === "beat2";
  const isDualBeat = mode === "dualBeat4" || mode === "dualBeat2";

  document.body.classList.toggle("dual-active", mode === "split");
  document.body.classList.toggle("beat-active", isFullBeat);
  document.body.classList.toggle("dual-beat-active", isDualBeat);

  if (isFullBeat || isDualBeat) {
    // Clear buffers 3-5 if switching from Split Beat to Fullscreen Beat
    if (isFullBeat) {
      [videoElement3, videoElement4, videoElement5].forEach(clearBufferElement);
    }
    const bars = (mode === "beat2" || mode === "dualBeat2") ? 2 : 4;
    startBeatLoop(bars);
  } else {
    stopBeatLoop();
    [videoElement3, videoElement4, videoElement5].forEach(clearBufferElement);
    if (mode === "split" && syncPool.length > 1 && loadedPoolMap.get(videoElement2) !== 1) {
      loadBufferVideo(videoElement2, 1, videoElement.paused, getSetting("isHidden", false));
    }
  }
  updateAllVideoFits();
}

function loadSecondVideo(track, startTime, isPaused, isHidden) {
  let mode = getSetting("syncMode", "off");
  if (mode === "beat") mode = "beat4";

  if (!videoElement2 || mode === "off") {
    stopSecondVideo();
    return;
  }

  syncPool = buildSyncPool(track);
  if (syncPool.length < 2) {
    stopSecondVideo();
    return;
  }

  loadedPoolMap.clear();
  applySyncModeClasses(mode);
  loadBufferVideo(videoElement2, 1, isPaused, isHidden);
}

async function loadAndPlay(index, startTime, isPaused = false, isHidden = false) {
  revokeObjectUrls();
  currentIndex = index;

  const track = playlists[index];
  if (!track) return;

  let videoSrc = track.isCustom ? URL.createObjectURL(track.videoBlob) : getAssetUrl(track.video);
  if (track.isCustom) currentObjectUrls.push(videoSrc);

  videoElement.src = videoSrc;
  applyPlaybackSpeed(speeds[currentSpeedIndex]);

  if (startTime > 0) {
    videoElement.currentTime = startTime;
  }

  if (isPaused || isHidden) {
    videoElement.pause();
    updatePlayPauseUI(false);
  } else {
    videoElement.play().then(() => {
      updatePlayPauseUI(true);
    }).catch(() => {
      // Browser autoplay restriction fallback
      videoElement.muted = true;
      saveSetting("isMuted", true);
      updateMuteButtonUI();
      videoElement.play();
      updatePlayPauseUI(true);
    });
  }
  loadSecondVideo(track, startTime, isPaused, isHidden);
}

// Media Controls & State Syncing
// Track if auto-fullscreen has triggered this session
let hasAutoFullscreened = false;

if (playPauseBtn && videoElement) {
  playPauseBtn.addEventListener("click", () => {
    if (!hasAutoFullscreened && !document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(err => console.warn(err));
      hasAutoFullscreened = true;
    }

    if (videoElement.paused) {
      videoElement.play();
      saveSetting("isPaused", false);
      updatePlayPauseUI(true);
      getOverlayVideos().forEach((el) => {
        if (el.currentSrc && isSyncActive() && !document.body.classList.contains("web-active")) {
          el.currentTime = videoElement.currentTime;
          el.play().catch(() => {});
        }
      });
    } else {
      videoElement.pause();
      saveSetting("isPaused", true);
      updatePlayPauseUI(false);
      getOverlayVideos().forEach((el) => el.pause());
    }
  });
}

if (restartBtn && videoElement) {
  restartBtn.addEventListener("click", () => {
    videoElement.currentTime = 0;
    videoElement.play().catch(() => {});
    saveSetting("isPaused", false);
    updatePlayPauseUI(true);

    getOverlayVideos().forEach((el) => {
      if (el.currentSrc) {
        el.currentTime = 0;
        if (!document.body.classList.contains("web-active")) {
          el.play().catch(() => {});
        }
      }
    });
  });
}

if (muteBtn && videoElement) {
  muteBtn.addEventListener('click', () => {
    videoElement.muted = !videoElement.muted;
    saveSetting("isMuted", videoElement.muted);
    updateMuteButtonUI();
  });
}

if (volumeSlider && videoElement) {
  volumeSlider.addEventListener('input', (e) => {
    const vol = parseFloat(e.target.value);
    videoElement.volume = vol;
    saveSetting("volume", vol);
    videoElement.muted = (vol === 0);
    saveSetting("isMuted", videoElement.muted);
    updateMuteButtonUI();
  });
}

if (hideBtn && videoElement) {
  hideBtn.addEventListener("click", () => {
    const isHidden = !videoElement.classList.contains("wallpaper-hidden");
    saveSetting("isHidden", isHidden);
    updateHideUI(isHidden);
    if (isHidden) {
      videoElement.pause();
      getOverlayVideos().forEach((el) => el.pause());
      updatePlayPauseUI(false);
    } else if (!getSetting("isPaused", false)) {
      videoElement.play();
      getOverlayVideos().forEach((el) => {
        if (el.currentSrc && isSyncActive() && !document.body.classList.contains("web-active")) {
          el.currentTime = videoElement.currentTime;
          el.play().catch(() => {});
        }
      });
      updatePlayPauseUI(true);
    }
  });
}

if (speedBtn) {
  speedBtn.addEventListener('click', () => {
    currentSpeedIndex = (currentSpeedIndex + 1) % speeds.length;
    const newSpeed = speeds[currentSpeedIndex];
    applyPlaybackSpeed(newSpeed);
    saveSetting("speed", newSpeed);
  });
}

async function buildSelectorMenu() {
  if (!galleryList) return;
  galleryList.innerHTML = "";

  const currentFilter = localStorage.getItem("wallpaper_category_filter") || "ALL";

  // 1. Filter wallpapers based on the active dropdown selection
  const itemsToRender = playlists
    .map((track, originalIndex) => ({ track, index: originalIndex }))
    .filter(({ track }) => {
      if (currentFilter === "ALL") return true;
      return track.playlists && track.playlists.includes(currentFilter);
    });

  // 2. Sort the filtered list alphabetically
  itemsToRender.sort((a, b) => 
    a.track.name.localeCompare(b.track.name, undefined, { 
      sensitivity: 'base', 
      numeric: true 
    })
  );

  // 3. Handle empty state
  if (itemsToRender.length === 0) {
    galleryList.innerHTML = '<div style="padding: 16px; text-align: center; color: rgba(255,255,255,0.4); font-size: 12px;">No wallpapers found in this playlist.</div>';
    return;
  }

  // 4. Render the flat list
  for (const { track, index } of itemsToRender) {
    let thumbSrc = "";

    if (track.isCustom) {
      thumbSrc = track.thumbData || (track.thumbBlob ? URL.createObjectURL(track.thumbBlob) : "");
    } else if (track.thumb) {
      thumbSrc = getAssetUrl(track.thumb);
    }

    const item = document.createElement("div");
    item.className = `thumb-item ${index === currentIndex ? "active-track" : ""}`;
    
    item.innerHTML = `
      <img class="thumb-img" src="${thumbSrc}" alt="${track.name}" onerror="this.onerror=null; this.src='data:image/svg+xml;utf8,<svg xmlns=\\'http://www.w3.org/2000/svg\\' width=\\'320\\' height=\\'180\\' viewBox=\\'0 0 320 180\\'><rect width=\\'320\\' height=\\'180\\' fill=\\'%23333\\'/><text x=\\'50%\\' y=\\'50%\\' dominant-baseline=\\'middle\\' text-anchor=\\'middle\\' fill=\\'%23fff\\' font-family=\\'sans-serif\\' font-size=\\'12\\'>No Image</text></svg>';" />
      <span class="thumb-title">${track.name}</span>
      ${track.isCustom ? `<button type="button" class="delete-btn" data-id="${track.id}">🗑</button>` : ""}
    `;

    item.addEventListener("click", async (e) => {
      if (e.target.closest(".delete-btn")) {
        const deleteBtn = e.target.closest(".delete-btn");
        const idToDelete = deleteBtn.getAttribute("data-id");
        await deleteCustomWallpaper(idToDelete);
        playlists = playlists.filter(p => String(p.id) !== String(idToDelete));
        await buildSelectorMenu();
        updatePlaylistDropdown();
        if (currentIndex === index) playNextRandom();
        return;
      }
      selectWallpaper(index);
      if (selectorMenu) selectorMenu.classList.remove("active");
    });

    galleryList.appendChild(item);
  }
}

function selectWallpaper(index) {
  if (isSwitching) return;
  isSwitching = true;
  
  currentIndex = index;
  saveState(currentIndex, 0);
  loadAndPlay(currentIndex, 0, getSetting("isPaused", false), getSetting("isHidden", false)).finally(() => {
    isSwitching = false;
  });
  buildSelectorMenu();
}

function updatePlaylistDropdown() {
  const filterSelect = document.getElementById("category-filter");
  if (!filterSelect) return;

  const currentSaved = localStorage.getItem("wallpaper_category_filter") || "ALL";
  currentCategoryFilter = currentSaved;

  const allPlaylists = new Set();

  // Scrape all playlists from all tracks
  playlists.forEach((p) => {
  if (p.playlists) {
    p.playlists.forEach(pl => allPlaylists.add(pl));
  }
  });

  // FIX: Also include empty custom playlists so they appear in the main UI dropdown
  const customPlaylists = getCustomPlaylists();
  customPlaylists.forEach(pl => allPlaylists.add(pl));

  filterSelect.innerHTML = '<option value="ALL">All Wallpapers</option>';

  // Sort alphabetically
  Array.from(allPlaylists).sort().forEach((pl) => {
  const opt = document.createElement("option");
  opt.value = pl;
  opt.textContent = pl;
  if (pl === currentCategoryFilter) opt.selected = true;
  filterSelect.appendChild(opt);
  });

  filterSelect.onchange = (e) => {
  currentCategoryFilter = e.target.value;
  localStorage.setItem("wallpaper_category_filter", currentCategoryFilter);
  // Instantly rebuild the drawer to only show the selected playlist's wallpapers
  buildSelectorMenu(); 
  };
}

function playNextRandom() {
  const filter = localStorage.getItem("wallpaper_category_filter") || "ALL";
  
  const eligibleIndexes = playlists
    .map((track, idx) => ({ track, idx }))
    .filter(({ track }) => {
      if (filter === "ALL") return true;
      // NEW: Check if the track's playlist array includes the active filter
      return track.playlists && track.playlists.includes(filter);
    })
    .map((item) => item.idx);

  if (eligibleIndexes.length === 0) {
    if (playlists.length > 0) selectWallpaper(Math.floor(Math.random() * playlists.length));
    return;
  }

  let nextIndex;
  do {
    const randPoolIdx = Math.floor(Math.random() * eligibleIndexes.length);
    nextIndex = eligibleIndexes[randPoolIdx];
  } while (nextIndex === currentIndex && eligibleIndexes.length > 1);

  selectWallpaper(nextIndex);
}

if (nextBtn) {
  nextBtn.addEventListener("click", () => {
    markCompleted();
    playNextRandom();
  });
}

if (menuBtn) {
  menuBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    if (selectorMenu) selectorMenu.classList.toggle("active");
  });
}

document.body.addEventListener("click", (e) => {
  if (!e.target.closest("#selector-menu") && !e.target.closest("#menu-btn")) {
    if (selectorMenu) selectorMenu.classList.remove("active");
  }
});

if (addCustomBtn) {
  addCustomBtn.addEventListener("click", () => {
    if (uploadModal) uploadModal.classList.toggle("hidden");
    if (uploadStatus) uploadStatus.textContent = "";
  });
}

if (triggerFilesBtn && videoFileInput) {
  triggerFilesBtn.addEventListener("click", () => videoFileInput.click());
  videoFileInput.addEventListener("change", async (e) => {
    if (e.target.files.length > 0) {
      await handleBatchUpload(Array.from(e.target.files));
      videoFileInput.value = ""; 
    }
  });
}

if (dropZone) {
  dropZone.addEventListener("dragover", (e) => e.preventDefault());
  dropZone.addEventListener("drop", async (e) => {
    e.preventDefault();
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      await handleBatchUpload(files);
    }
  });
}

function generateThumbnailFromVideo(videoFile) {
  return new Promise((resolve, reject) => {
    const video = document.createElement("video");
    video.preload = "metadata";
    video.src = URL.createObjectURL(videoFile);
    video.muted = true;
    video.playsInline = true;

    video.onloadeddata = () => {
      const targetTime = Math.max(0, video.duration - 5);
      video.currentTime = targetTime;
    };

    video.onseeked = () => {
      const canvas = document.createElement("canvas");
      canvas.width = 320;
      canvas.height = 180;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(video.src);
      resolve(canvas.toDataURL("image/jpeg", 0.8));
    };

    video.onerror = (e) => {
      URL.revokeObjectURL(video.src);
      reject(e);
    };

    video.load();
  });
}

async function handleBatchUpload(files) {
const videoFiles = files.filter((f) => f.type.includes("video"));
const categoryInput = document.getElementById("custom-category-input");

const chosenCategory = categoryInput && categoryInput.value.trim() !== "" 
? categoryInput.value.trim() 
: "My Uploads";

if (videoFiles.length === 0) {
if (uploadStatus) uploadStatus.textContent = "No MP4 video file found!";
return;
}

for (let i = 0; i < videoFiles.length; i++) {
const vFile = videoFiles[i];
try {
  if (uploadStatus) uploadStatus.textContent = "Generating thumbnail...";
  const thumbDataUrl = await generateThumbnailFromVideo(vFile);

  const newItem = {
    id: "custom_" + Date.now() + "_" + i,
    name: vFile.name.replace(/\.[^/.]+$/, ""),
    videoBlob: vFile,
    thumbData: thumbDataUrl,
    category: chosenCategory,
    playlists: [chosenCategory], // FIX: Initialize the playlist array instantly
    isCustom: true
  };

  await saveCustomWallpaper(newItem);
  playlists.push(newItem);
} catch (err) {
  console.error(err);
}
}

if (uploadStatus) uploadStatus.textContent = "Saved!";
if (categoryInput) categoryInput.value = "";

await buildSelectorMenu();
updatePlaylistDropdown();
updateStorageDisplay();

// FIX: Also refresh the Manager Grid if it happens to be open
if (managerModal && !managerModal.classList.contains("hidden")) {
renderManager();
}

setTimeout(() => {
if (uploadModal) uploadModal.classList.add("hidden");
if (uploadStatus) uploadStatus.textContent = "";
}, 1000);
}

// Media Event Handlers
if (videoElement) {
  videoElement.addEventListener("timeupdate", () => {
      if (currentIndex >= 0 && !videoElement.paused) {
        saveState(currentIndex, videoElement.currentTime);
      }
      getOverlayVideos().forEach((el) => {
        if (!el.currentSrc || !isSyncActive()) return;

        // Drift guard
        if (!el.paused && Math.abs(videoElement.currentTime - el.currentTime) > 0.25) {
          el.currentTime = videoElement.currentTime;
        }

        // Loop wrap guard
        if (videoElement.loop && videoElement.currentTime < 0.2 && el.currentTime > 1.0) {
          el.currentTime = videoElement.currentTime;
        }
      });
    });

    videoElement.addEventListener("ended", () => {
      if (!videoElement.loop) {
        markCompleted();
        playNextRandom();
      }
    }); 

    videoElement.addEventListener("seeked", () => {
      getOverlayVideos().forEach((el) => {
        if (el.currentSrc && isSyncActive()) {
          if (Math.abs(el.currentTime - videoElement.currentTime) > 0.05) {
            el.currentTime = videoElement.currentTime;
          }
          if (!videoElement.paused && !document.body.classList.contains("web-active")) {
            el.play().catch(() => {});
          }
        }
      });
    });

  videoElement.addEventListener("loadedmetadata", () => updateVideoFit(videoElement));
  getOverlayVideos().forEach((el) => {
    el.addEventListener("loadedmetadata", () => updateVideoFit(el));
  });
}

const phoneLaunchBtn = document.getElementById('phone-launch-btn');
if (phoneLaunchBtn) {
  phoneLaunchBtn.addEventListener('click', (e) => {
    e.preventDefault();
    window.open('scrcpy://open', '_blank');
  });
}

async function updateStorageDisplay() {
  const storageInfo = document.getElementById("storage-info");
  if (!storageInfo) return;

  if (navigator.storage && navigator.storage.estimate) {
    try {
      const { usage } = await navigator.storage.estimate();
      const usedMB = (usage / (1024 * 1024)).toFixed(1);
      storageInfo.innerHTML = `<span>Storage Used: <strong>${usedMB} MB</strong></span>`;
    } catch (e) {
      storageInfo.innerHTML = `<span>Storage: <strong>Local</strong></span>`;
    }
  } else {
    storageInfo.innerHTML = `<span>Storage: <strong>Available</strong></span>`;
  }
}

function handleFocusChange() {
  if (document.hidden) {
    if (videoElement) videoElement.pause();
    getOverlayVideos().forEach((el) => el.pause());
  } else {
    if (!getSetting("isPaused", false) && videoElement && !getSetting("isHidden", false)) {
      videoElement.play().catch(() => {});
      updatePlayPauseUI(true);
      getOverlayVideos().forEach((el) => {
        if (el.currentSrc && isSyncActive() && !document.body.classList.contains("web-active")) {
          el.currentTime = videoElement.currentTime;
          el.play().catch(() => {});
        }
      });
    }
  }
}

document.addEventListener("visibilitychange", handleFocusChange);

window.addEventListener("DOMContentLoaded", async () => {
  await initWallpaper();
  updateStorageDisplay();
});

// Single-Instance Auto-Hiding UI Manager
function hideUI() {
  const isMenuOpen = document.getElementById("selector-menu")?.classList.contains("active");

  if (!isMenuOpen) {
    document.body.classList.add("user-idle");
  }
}

function wakeUI(e) {
  if (e && e.type === "mousemove") {
    if (e.clientX === lastMouseX && e.clientY === lastMouseY) return;
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
  }

  document.body.classList.remove("user-idle");
  clearTimeout(idleTimer);
  idleTimer = setTimeout(hideUI, IDLE_TIMEOUT);
}

window.addEventListener("mousemove", wakeUI, { passive: true });
window.addEventListener("mousedown", wakeUI, { passive: true });
window.addEventListener("keydown", wakeUI, { passive: true });

idleTimer = setTimeout(hideUI, IDLE_TIMEOUT);

// Interactive Progress Bar Manager
const progressContainer = document.getElementById("progress-bar-container");
const progressFill = document.getElementById("progress-bar-fill");
const currentTimeLabel = document.getElementById("current-time");
const durationTimeLabel = document.getElementById("duration-time");

function formatTime(seconds) {
  if (isNaN(seconds)) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
}

if (videoElement && progressContainer) {
  videoElement.addEventListener("timeupdate", () => {
    if (!videoElement.duration) return;
    const percentage = (videoElement.currentTime / videoElement.duration) * 100;
    if (progressFill) progressFill.style.width = `${percentage}%`;
    if (currentTimeLabel) currentTimeLabel.textContent = formatTime(videoElement.currentTime);
    if (durationTimeLabel) durationTimeLabel.textContent = formatTime(videoElement.duration);
  });

  progressContainer.addEventListener("click", (e) => {
    const rect = progressContainer.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const newPercentage = clickX / rect.width;
    videoElement.currentTime = newPercentage * videoElement.duration;
    getOverlayVideos().forEach((el) => {
      if (el.currentSrc && isSyncActive()) {
        el.currentTime = videoElement.currentTime;
      }
    });
  });
}

// UI Update Function
function updateLoopUI(isLooped) {
  if (!videoElement || !loopBtn) return;
  videoElement.loop = isLooped;
  getOverlayVideos().forEach((el) => { el.loop = isLooped; });
  loopBtn.innerHTML = isLooped ? loopEnabledSVG : loopDisabledSVG;
  
  if (isLooped) {
    loopBtn.classList.add("active-control");
  } else {
    loopBtn.classList.remove("active-control");
  }
}

// Event Listener
if (loopBtn && videoElement) {
  loopBtn.addEventListener("click", () => {
    const nextLoopState = !videoElement.loop;
    saveSetting("isLooped", nextLoopState);
    updateLoopUI(nextLoopState);
  });
}

function isSyncActive() {
  return document.body.classList.contains("dual-active") ||
         document.body.classList.contains("beat-active") ||
         document.body.classList.contains("dual-beat-active");
}

function buildSyncPool(track) {
  if (!track || track.duration == null) return [];
  const partners = playlists.filter((p) =>
    p.id !== track.id &&
    p.category === track.category &&
    p.duration != null &&
    Math.abs(p.duration - track.duration) <= 0.1
  );
  if (partners.length === 0) return [];

  for (let i = partners.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [partners[i], partners[j]] = [partners[j], partners[i]];
  }

  return [track, ...partners];
}

const syncModes = ["off", "split", "beat4", "beat2", "dualBeat4", "dualBeat2"];

if (syncBtn && videoElement) {
  syncBtn.addEventListener("click", () => {
    let currentMode = getSetting("syncMode", "off");
    if (currentMode === "beat") currentMode = "beat4";

    const nextMode = syncModes[(syncModes.indexOf(currentMode) + 1) % syncModes.length];
    saveSetting("syncMode", nextMode);
    updateSyncUI(nextMode);

    if (nextMode === "off") {
      stopSecondVideo();
    } else if (videoElement2 && videoElement2.currentSrc && isSyncActive()) {
      // Already paired—switch layout/bar timing seamlessly without picking a new video
      applySyncModeClasses(nextMode);
    } else if (currentIndex >= 0) {
      loadSecondVideo(
        playlists[currentIndex],
        videoElement.currentTime,
        videoElement.paused,
        getSetting("isHidden", false)
      );
    }
  });
}

// Keyboard Shortcuts Manager
document.addEventListener("keydown", (e) => {
  // Ignore shortcuts if the user is typing inside an input field or textarea
  const activeTag = document.activeElement ? document.activeElement.tagName.toLowerCase() : "";
  if (activeTag === "input" || activeTag === "textarea" || document.activeElement.isContentEditable) {
    return;
  }

  // Ignore if modifier keys are pressed (allows browser shortcuts like Ctrl+R, Cmd+W)
  if (e.ctrlKey || e.altKey || e.metaKey) return;

  switch (e.code) {
    case "Space":
      e.preventDefault(); // Prevents page scrolling
      playPauseBtn?.click();
      break;

    case "KeyN":
      e.preventDefault();
      nextBtn?.click();
      break;

    case "KeyM":
      e.preventDefault();
      muteBtn?.click();
      break;

    case "KeyL":
      e.preventDefault();
      loopBtn?.click();
      break;

    case "KeyH":
      e.preventDefault();
      hideBtn?.click();
      break;

    case "KeyR":
      e.preventDefault();
      restartBtn?.click();
      break;

    case "Escape": {
      const isMenuOpen = selectorMenu?.classList.contains("active");
      const isUploadOpen = uploadModal && !uploadModal.classList.contains("hidden");
      const isManagerOpen = managerModal && !managerModal.classList.contains("hidden");

      if (isMenuOpen || isUploadOpen || isManagerOpen) {
        if (isMenuOpen) selectorMenu.classList.remove("active");
        if (isUploadOpen) uploadModal.classList.add("hidden");
        if (isManagerOpen) closeManager();
      } else {
        if (!document.fullscreenElement) {
          document.documentElement.requestFullscreen().catch(err => console.warn(err));
        } else {
          document.exitFullscreen().catch(err => console.warn(err));
        }
      }
      break;
    }

    case "ArrowRight":
      e.preventDefault();
      if (videoElement && videoElement.duration) {
        videoElement.currentTime = Math.min(videoElement.currentTime + 2, videoElement.duration);
        getOverlayVideos().forEach((el) => {
          if (el.currentSrc && isSyncActive()) el.currentTime = videoElement.currentTime;
        });
      }
      break;

    case "ArrowLeft":
      e.preventDefault();
      if (videoElement) {
        videoElement.currentTime = Math.max(videoElement.currentTime - 2, 0);
        getOverlayVideos().forEach((el) => {
          if (el.currentSrc && isSyncActive()) el.currentTime = videoElement.currentTime;
        });
      }
      break;
  }
});

// Wallpaper Manager
function openManager() {
  if (managerModal) {
    managerModal.classList.remove("hidden");
    selectedTags.clear();
    searchQuery = "";
    if (managerSearchInput) managerSearchInput.value = "";
    renderManager();
  }
}

function closeManager() {
  if (managerModal) managerModal.classList.add("hidden");
}

if (managerBtn) managerBtn.addEventListener("click", openManager);
if (closeManagerBtn) closeManagerBtn.addEventListener("click", closeManager);

function getFilteredManagerItems() {
  return playlists.filter((track) => {
    // 1. View / Playlist filter
    if (activeFilterView === "custom" && !track.isCustom) return false;
    if (activeFilterView !== "all" && activeFilterView !== "custom") {
      if (!track.playlists || !track.playlists.includes(activeFilterView)) return false;
    }

    // 2. Search Query filter (name, category, or tags)
    if (searchQuery) {
      const matchName = track.name.toLowerCase().includes(searchQuery);
      const matchCat = (track.category || "").toLowerCase().includes(searchQuery);
      const matchTag = (track.tags || []).some((t) => t.toLowerCase().includes(searchQuery));
      if (!matchName && !matchCat && !matchTag) return false;
    }

    // 3. Tag Multi-filter (AND match)
    if (selectedTags.size > 0) {
      const trackTags = track.tags || [];
      for (const t of selectedTags) {
        if (!trackTags.includes(t)) return false;
      }
    }

    return true;
  });
}

// Tag Prompt Utility with Auto-Suggestions
function requestTagsFromUser(titleText) {
  return new Promise((resolve) => {
    const modal = document.getElementById("tag-input-modal");
    const title = document.getElementById("tag-modal-title");
    const input = document.getElementById("tag-modal-input");
    const submitBtn = document.getElementById("tag-modal-submit");
    const cancelBtn = document.getElementById("tag-modal-cancel");
    const suggestionsContainer = document.getElementById("tag-modal-suggestions");

    title.textContent = titleText;
    input.value = "";
    modal.classList.remove("hidden");
    input.focus();

    // 1. Extract and sort all unique tags from current wallpapers
    const allTags = new Set();
    playlists.forEach(p => {
      if (p.tags) p.tags.forEach(t => allTags.add(t));
    });
    const sortedTags = Array.from(allTags).sort();

    // 2. Render clickable suggestion pills
    suggestionsContainer.innerHTML = "";
    if (sortedTags.length === 0) {
      suggestionsContainer.innerHTML = '<span style="color: rgba(255,255,255,0.3); font-size: 11px;">No existing tags yet.</span>';
    } else {
      sortedTags.forEach(tag => {
        const pill = document.createElement("span");
        pill.className = "tag-badge suggestion-pill";
        pill.textContent = tag;
        
        pill.addEventListener("click", () => {
          const currentVal = input.value.trim();
          // Smart comma appending
          if (currentVal.length === 0) {
            input.value = tag + ", ";
          } else if (currentVal.endsWith(",")) {
            input.value = currentVal + " " + tag + ", ";
          } else {
            input.value = currentVal + ", " + tag + ", ";
          }
          input.focus(); // Keep focus on input so they can hit Enter
        });
        
        suggestionsContainer.appendChild(pill);
      });
    }

    // 3. Cleanup & Resolve Logic
    const cleanup = () => {
      submitBtn.removeEventListener("click", onSubmit);
      cancelBtn.removeEventListener("click", onCancel);
      input.removeEventListener("keydown", onKey);
      modal.classList.add("hidden");
    };

    const onSubmit = () => {
      cleanup();
      resolve(input.value);
    };

    const onCancel = () => {
      cleanup();
      resolve(null);
    };

    const onKey = (e) => {
      if (e.key === "Enter") onSubmit();
      if (e.key === "Escape") onCancel();
    };

    submitBtn.addEventListener("click", onSubmit);
    cancelBtn.addEventListener("click", onCancel);
    input.addEventListener("keydown", onKey);
  });
}

// Playlist Prompt Utility
function requestPlaylistNameFromUser(titleText) {
  return new Promise((resolve) => {
    const modal = document.getElementById("playlist-input-modal");
    const title = document.getElementById("playlist-modal-title");
    const input = document.getElementById("playlist-modal-input");
    const submitBtn = document.getElementById("playlist-modal-submit");
    const cancelBtn = document.getElementById("playlist-modal-cancel");

    title.textContent = titleText;
    input.value = "";
    modal.classList.remove("hidden");
    input.focus();

    const cleanup = () => {
      submitBtn.removeEventListener("click", onSubmit);
      cancelBtn.removeEventListener("click", onCancel);
      input.removeEventListener("keydown", onKey);
      modal.classList.add("hidden");
    };

    const onSubmit = () => {
      cleanup();
      resolve(input.value);
    };

    const onCancel = () => {
      cleanup();
      resolve(null);
    };

    const onKey = (e) => {
      if (e.key === "Enter") onSubmit();
      if (e.key === "Escape") onCancel();
    };

    submitBtn.addEventListener("click", onSubmit);
    cancelBtn.addEventListener("click", onCancel);
    input.addEventListener("keydown", onKey);
  });
}

// Playlist Assignment Utility
function requestPlaylistAssignment() {
  return new Promise((resolve) => {
    const modal = document.getElementById("playlist-assign-modal");
    const listContainer = document.getElementById("playlist-assign-list");
    const cancelBtn = document.getElementById("playlist-assign-cancel");

    listContainer.innerHTML = "";
    
    // 1. Scrape ALL playlists currently attached to wallpapers
    const allPlaylists = new Set();
    playlists.forEach((p) => {
      if (p.playlists) {
        p.playlists.forEach(pl => allPlaylists.add(pl));
      }
    });

    // 2. Pull in empty custom playlists created via the Sidebar
    const customPlaylists = getCustomPlaylists();
    customPlaylists.forEach(pl => allPlaylists.add(pl));
    
    // Convert to alphabetical array
    const currentPlaylists = Array.from(allPlaylists).sort();

    if (currentPlaylists.length === 0) {
      listContainer.innerHTML = '<span style="color: rgba(255,255,255,0.3); font-size: 11px;">No playlists available.</span>';
    } else {
      currentPlaylists.forEach(pl => {
        const pill = document.createElement("span");
        pill.className = "tag-badge suggestion-pill";
        pill.textContent = pl;
        pill.addEventListener("click", () => {
          cleanup();
          resolve(pl);
        });
        listContainer.appendChild(pill);
      });
    }

    modal.classList.remove("hidden");

    const cleanup = () => {
      cancelBtn.removeEventListener("click", onCancel);
      modal.classList.add("hidden");
    };

    const onCancel = () => {
      cleanup();
      resolve(null);
    };

    cancelBtn.addEventListener("click", onCancel);
  });
}

function renderManager() {
  renderSidebarPlaylists();
  renderSidebarTags();
  renderGrid();
}

function renderSidebarPlaylists() {
  if (!managerPlaylistList) return;
  managerPlaylistList.innerHTML = "";
  const playlistsList = getCustomPlaylists();

  playlistsList.forEach((pl) => {
    const btn = document.createElement("button");
    btn.className = `sidebar-item-btn ${activeFilterView === pl ? "active" : ""}`;
    const count = playlists.filter((p) => p.playlists && p.playlists.includes(pl)).length;
    btn.innerHTML = `<span>${pl}</span> <span style="opacity:0.5">${count}</span>`;
    btn.addEventListener("click", () => {
      document.querySelectorAll(".sidebar-nav-btn").forEach((b) => b.classList.remove("active"));
      activeFilterView = pl;
      renderManager();
    });
    managerPlaylistList.appendChild(btn);
  });
}

function renderSidebarTags() {
  if (!managerTagList) return;
  managerTagList.innerHTML = "";

  const tagCounts = {};
  playlists.forEach((p) => {
    (p.tags || []).forEach((t) => {
      tagCounts[t] = (tagCounts[t] || 0) + 1;
    });
  });

  Object.keys(tagCounts).sort().forEach((tag) => {
    const badge = document.createElement("span");
    badge.className = `tag-badge ${selectedTags.has(tag) ? "active" : ""}`;
    badge.textContent = `${tag} (${tagCounts[tag]})`;
    badge.addEventListener("click", () => {
      if (selectedTags.has(tag)) {
        selectedTags.delete(tag);
      } else {
        selectedTags.add(tag);
      }
      renderManager();
    });
    managerTagList.appendChild(badge);
  });

  // Render active pills & clear button
  if (activeTagPills) {
    activeTagPills.innerHTML = "";
    selectedTags.forEach((tag) => {
      const pill = document.createElement("span");
      pill.className = "card-tag";
      pill.innerHTML = `${tag} <span class="card-tag-remove">✕</span>`;
      pill.querySelector(".card-tag-remove").addEventListener("click", () => {
        selectedTags.delete(tag);
        renderManager();
      });
      activeTagPills.appendChild(pill);
    });
  }

  if (clearFiltersBtn) {
    clearFiltersBtn.style.display = (selectedTags.size > 0 || searchQuery) ? "block" : "none";
  }
}

function updateBatchUI() {
  if (!batchActions) return;
  if (selectedWallpapers.size > 0) {
    batchActions.classList.remove("hidden");
    if (batchCount) batchCount.textContent = `${selectedWallpapers.size} selected`;
    // Hide search input to make room on smaller screens if needed
    if (managerSearchInput) managerSearchInput.style.display = "none";
  } else {
    batchActions.classList.add("hidden");
    if (managerSearchInput) managerSearchInput.style.display = "block";
  }
}

function renderGrid() {
  if (!managerGrid) return;
  managerGrid.innerHTML = "";
  const items = getFilteredManagerItems();

  if (managerItemCount) managerItemCount.textContent = `${items.length} items`;

  items.forEach((track) => {
    const card = document.createElement("div");
    const isSelected = selectedWallpapers.has(track.id);
    card.className = `manager-card ${isSelected ? "selected-card" : ""}`;

    let thumbSrc = "";
    if (track.isCustom) {
      thumbSrc = track.thumbData || (track.thumbBlob ? URL.createObjectURL(track.thumbBlob) : "");
    } else if (track.thumb) {
      thumbSrc = getAssetUrl(track.thumb);
    }

    card.innerHTML = `
      <div class="card-thumb-wrap">
        <input type="checkbox" class="card-checkbox" ${isSelected ? "checked" : ""}>
        <img src="${thumbSrc}" onerror="this.onerror=null; this.src='data:image/svg+xml;utf8,<svg xmlns=\\'http://www.w3.org/2000/svg\\' width=\\'320\\' height=\\'180\\'><rect width=\\'320\\' height=\\'180\\' fill=\\'%23333\\'/></svg>';" />
        <div class="card-play-overlay" title="Play Now">▶</div>
      </div>
      <div class="card-meta">
        <span class="card-title" title="${track.name}">${track.name}</span>
        <span class="card-cat">${track.category || (track.isCustom ? "My Uploads" : "General")}</span>
      </div>
      <div class="card-tags"></div>
    `;

    // Handle Selection (Checkbox)
    const checkbox = card.querySelector(".card-checkbox");
    checkbox.addEventListener("change", (e) => {
      if (e.target.checked) {
        selectedWallpapers.add(track.id);
        card.classList.add("selected-card");
      } else {
        selectedWallpapers.delete(track.id);
        card.classList.remove("selected-card");
      }
      updateBatchUI();
    });

    // Prevent clicking the checkbox from triggering the play overlay
    checkbox.addEventListener("click", (e) => e.stopPropagation());

    // Play on click overlay
    card.querySelector(".card-play-overlay").addEventListener("click", (e) => {
      // SMART SELECTION: If we are already in batch mode, toggle the checkbox instead of playing
      if (selectedWallpapers.size > 0) {
        e.stopPropagation();
        checkbox.click(); // Route the click to the checkbox
        return;
      }

      // Default behavior: Play the wallpaper
      const realIndex = playlists.indexOf(track);
      if (realIndex !== -1) {
        selectWallpaper(realIndex);
        closeManager();
      }
    });

// Tag list & Playlist list inside card
    const tagBox = card.querySelector(".card-tags");
    
    // Render Playlists (Blue-ish tint to distinguish from tags)
    (track.playlists || []).forEach((pl) => {
      const plPill = document.createElement("span");
      plPill.className = "card-tag";
      plPill.style.background = "rgba(100, 200, 255, 0.15)";
      plPill.style.color = "#80d0ff";
      plPill.style.borderColor = "rgba(100, 200, 255, 0.3)";
      plPill.innerHTML = `🎵 ${pl} <span class="card-tag-remove">✕</span>`;
      plPill.querySelector(".card-tag-remove").addEventListener("click", async (e) => {
        e.stopPropagation();
        const nextPLs = track.playlists.filter((x) => x !== pl);
        await updateItemMetadata(track, track.tags, nextPLs);
        renderManager();
      });
      tagBox.appendChild(plPill);
    });

    // Render Tags
    (track.tags || []).forEach((t) => {
      const tagPill = document.createElement("span");
      tagPill.className = "card-tag";
      tagPill.innerHTML = `${t} <span class="card-tag-remove">✕</span>`;
      tagPill.querySelector(".card-tag-remove").addEventListener("click", async (e) => {
        e.stopPropagation();
        const nextTags = track.tags.filter((x) => x !== t);
        await updateItemMetadata(track, nextTags, track.playlists);
        renderManager();
      });
      tagBox.appendChild(tagPill);
    });

    // Add Tag Button
    const addTagBtn = document.createElement("button");
    addTagBtn.className = "add-tag-btn";
    addTagBtn.textContent = "+ tag";
    addTagBtn.addEventListener("click", async (e) => {
      e.stopPropagation();
      const entered = await requestTagsFromUser(`Add tags to "${track.name}"`);
      if (entered && entered.trim()) {
        const newTags = entered.split(',').map(t => t.trim()).filter(Boolean);
        const nextTags = Array.from(new Set([...(track.tags || []), ...newTags]));
        await updateItemMetadata(track, nextTags, track.playlists);
        renderManager();
      }
    });
    tagBox.appendChild(addTagBtn);

    // Add Playlist Button
    const addPlaylistBtn = document.createElement("button");
    addPlaylistBtn.className = "add-tag-btn";
    addPlaylistBtn.textContent = "+ playlist";
    addPlaylistBtn.addEventListener("click", async (e) => {
      e.stopPropagation();
      const selectedPL = await requestPlaylistAssignment();
      if (selectedPL) {
        const nextPLs = Array.from(new Set([...(track.playlists || []), selectedPL]));
        await updateItemMetadata(track, track.tags, nextPLs);
        renderManager();
      }
    });
    tagBox.appendChild(addPlaylistBtn);

    managerGrid.appendChild(card);
  });
}

// Search & Filter Listeners
if (managerSearchInput) {
  managerSearchInput.addEventListener("input", (e) => {
    searchQuery = e.target.value.trim().toLowerCase();
    renderGrid();
    renderSidebarTags();
  });
}

if (clearFiltersBtn) {
  clearFiltersBtn.addEventListener("click", () => {
    selectedTags.clear();
    searchQuery = "";
    if (managerSearchInput) managerSearchInput.value = "";
    renderManager();
  });
}

// Nav views
document.querySelectorAll(".sidebar-nav-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".sidebar-nav-btn").forEach((b) => b.classList.remove("active"));
    document.querySelectorAll(".sidebar-item-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    activeFilterView = btn.dataset.view;
    renderManager();
  });
});

// Playlist Creation
if (createPlaylistBtn) {
  createPlaylistBtn.addEventListener("click", async () => {
    // Replaced window.prompt with our custom modal
    const plName = await requestPlaylistNameFromUser("Enter new playlist name:");
    
    if (plName && plName.trim()) {
      const current = getCustomPlaylists();
      if (!current.includes(plName.trim())) {
        current.push(plName.trim());
        saveCustomPlaylists(current);
        renderSidebarPlaylists();
      }
    }
  });
}

// Prevent auto-hiding UI while Manager is open[cite: 5]
const originalHideUI = hideUI; //[cite: 5]
hideUI = function() {
  const isManagerOpen = managerModal && !managerModal.classList.contains("hidden");
  if (isManagerOpen) return;
  originalHideUI(); //[cite: 5]
};

if (batchClearBtn) {
  batchClearBtn.addEventListener("click", () => {
    selectedWallpapers.clear();
    renderGrid();
    updateBatchUI();
  });
}

if (batchTagBtn) {
  batchTagBtn.addEventListener("click", async () => {
    const entered = await requestTagsFromUser(`Add tag(s) to ${selectedWallpapers.size} item(s)`);
    
    if (entered && entered.trim()) {
      const newTags = entered.split(',').map(t => t.trim()).filter(Boolean);
      
      const tracksToUpdate = playlists.filter(p => selectedWallpapers.has(p.id));
      
      for (const track of tracksToUpdate) {
        const nextTags = Array.from(new Set([...(track.tags || []), ...newTags]));
        await updateItemMetadata(track, nextTags, track.playlists);
      }
      
      selectedWallpapers.clear();
      renderManager();
      updateBatchUI();
    }
  });
}

const batchPlaylistBtn = document.getElementById("batch-playlist-btn");

if (batchPlaylistBtn) {
  batchPlaylistBtn.addEventListener("click", async () => {
    const selectedPL = await requestPlaylistAssignment();
    
    if (selectedPL) {
      const tracksToUpdate = playlists.filter(p => selectedWallpapers.has(p.id));
      
      for (const track of tracksToUpdate) {
        const nextPLs = Array.from(new Set([...(track.playlists || []), selectedPL]));
        await updateItemMetadata(track, track.tags, nextPLs);
      }
      
      selectedWallpapers.clear();
      renderManager();
      updateBatchUI();
    }
  });
}

const originalCloseManager = closeManager;
closeManager = function() {
  selectedWallpapers.clear();
  updateBatchUI();
  originalCloseManager();
}