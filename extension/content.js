console.log("🟢 [Upwork Tracker] Isolated Content Script Active!");

window.addEventListener("UPWORK_DATA_INTERCEPT", (event) => {
  const { url, data } = event.detail;

  if (JSON.stringify(data).toLowerCase().includes("proposal")) {
    console.log(
      "⚡️ [Upwork Tracker] Intercepted! Forwarding to Background Worker...",
    );

    // Send to background.js to bypass Brave Shields
    chrome.runtime.sendMessage({
      action: "SYNC_DATA",
      payload: data,
    });
  }
});
