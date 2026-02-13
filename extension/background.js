chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === "SYNC_DATA") {
    console.log(
      "📦 [Upwork Tracker] Background worker received data, pushing to Local DB...",
    );

    fetch("http://localhost:3001/api/ingest", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ payload: message.payload, source: "extension" }),
    })
      .then((response) => response.json())
      .then((data) =>
        console.log("✅ [Upwork Tracker] Synced to Database:", data),
      )
      .catch((err) =>
        console.error("❌ [Upwork Tracker] Local DB Sync Failed:", err),
      );

    return true;
  }
});
