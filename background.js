// background.js

chrome.commands.onCommand.addListener((command) => {
  if (command === "open_wallpaper_tab") {
    chrome.tabs.create({ url: chrome.runtime.getURL("index.html") });
  }
});