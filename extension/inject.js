(function () {
  console.log("🟢 [Upwork Tracker] Nuxt State Harvester Active!");

  // --- 1. HARVEST SSR DATA (The new approach) ---
  function harvestSSRData() {
    console.log("🕵️ [Upwork Tracker] Scanning for Nuxt/Apollo SSR State...");

    let ssrData = null;
    let sourceType = "";

    // Check for common Vue/Nuxt/Apollo state variables
    if (window.__NUXT__) {
      ssrData = window.__NUXT__;
      sourceType = "NUXT_STATE";
    } else if (window.__APOLLO_STATE__) {
      ssrData = window.__APOLLO_STATE__;
      sourceType = "APOLLO_STATE";
    } else if (window.__INITIAL_STATE__) {
      ssrData = window.__INITIAL_STATE__;
      sourceType = "INITIAL_STATE";
    }

    if (ssrData) {
      console.log(
        `⚡️ [Upwork Tracker] CAUGHT SSR DATA (${sourceType}):`,
        ssrData,
      );

      // We will dispatch this to content.js in the next step,
      // but first we need to see what this object looks like!
      window.dispatchEvent(
        new CustomEvent("UPWORK_DATA_INTERCEPT", {
          detail: { url: `SSR://${sourceType}`, data: ssrData },
        }),
      );
    } else {
      console.log(
        "⚠️ [Upwork Tracker] No SSR state found on the window object.",
      );
    }
  }

  // Run the harvester when the page finishes loading
  if (
    document.readyState === "complete" ||
    document.readyState === "interactive"
  ) {
    setTimeout(harvestSSRData, 1000);
  } else {
    window.addEventListener("load", () => setTimeout(harvestSSRData, 1000));
  }

  // --- 2. KEEP NETWORK INTERCEPTOR (Just in case for pagination) ---
  const originalFetch = window.fetch;
  window.fetch = async function (...args) {
    let reqUrl = "";
    try {
      if (args[0] instanceof Request) reqUrl = args[0].url;
      else if (args[0] instanceof URL) reqUrl = args[0].href;
      else reqUrl = String(args[0]);
    } catch (e) {}

    try {
      const response = await originalFetch.apply(this, args);
      if (response && response.clone) {
        if (
          reqUrl.includes("graphql") ||
          reqUrl.includes("/api/") ||
          reqUrl.includes("proposals")
        ) {
          response
            .clone()
            .json()
            .then((data) => {
              console.log("⚡️ [Upwork Tracker] CAUGHT NETWORK DATA:", reqUrl);
              window.dispatchEvent(
                new CustomEvent("UPWORK_DATA_INTERCEPT", {
                  detail: { url: reqUrl, data: data },
                }),
              );
            })
            .catch(() => {});
        }
      }
      return response;
    } catch (error) {
      throw error;
    }
  };
})();
