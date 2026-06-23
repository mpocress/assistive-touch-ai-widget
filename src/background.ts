chrome.runtime.onMessage.addListener((message: { type: string }) => {
  if (message.type === "openOptions") {
    chrome.runtime.openOptionsPage();
  }
});
