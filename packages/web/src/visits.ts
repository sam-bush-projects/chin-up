/** Loads Cloudflare's counter. The token is not a secret: every visitor's browser gets it. */
export function countVisit(): void {
  const script = document.createElement("script");
  script.type = "module";
  script.src = "https://static.cloudflareinsights.com/beacon.min.js";
  // `spa` false: a later address can hold a shared deck or a saved deck's code.
  script.dataset.cfBeacon = JSON.stringify({
    token: "986eb7ee16224a3f870da460027de24c",
    spa: false,
  });
  document.head.append(script);
}
