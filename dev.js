/* Local-only Developer Panel (loaded via ../dev.js in src/dev.html, never included in production index.html) */
(function () {
  const DEV_SETTINGS_KEY = "portland_activity_guide_dev_v6";

  const PRESETS = {
    sf: { label: "SF", lat: 37.7749, lng: -122.4194 },
    ny: { label: "NY", lat: 40.7128, lng: -74.0060 },
    portland: { label: "Portland", lat: 45.5152, lng: -122.6784 },
    hoodRiver: { label: "Hood River", lat: 45.7054, lng: -121.5215 }
  };

  // Curated color grid matching the octavia-sand & Pacific Northwest palette
  const COLOR_GRID = [
    // Row 1: Warm terracotta / reds / pinks
    "#8C3B4A", "#9E3B33", "#B55239", "#C45B4D", "#C26D82", "#B86B77", "#D48C8C", "#7A2E3A",
    // Row 2: Ochre / amber / browns
    "#6F4E37", "#7B5B3A", "#9E6B4F", "#B87A4B", "#C88A2B", "#D19E42", "#A87C4F", "#5C4033",
    // Row 3: Greens / sage / forest
    "#2F5D62", "#3A6B54", "#4F7B6C", "#5E8B6E", "#6E7F3A", "#7A8C55", "#4B6B4F", "#2D4F3E",
    // Row 4: Blues / slate / purples / neutrals
    "#3B6E8C", "#4A7C9B", "#5B5288", "#7D5BA6", "#5A6570", "#4A4A42", "#2F353B", "#1F1F1F"
  ];

  const DEFAULT_BRIGHTNESS = 85;

  const defaults = {
    pinShape: "teardrop-med",
    scaleSize: "lg",
    locColor: "#007AFF",
    pulseScale: 1.7,
    fitDuration: 800,
    fitLinear: true,
    cacheEnabled: true,
    simLat: "",
    simLng: "",
    pickedColor: "#B55239"
  };

  let settings = { ...defaults };
  try {
    const saved = JSON.parse(localStorage.getItem(DEV_SETTINGS_KEY) || "{}");
    settings = { ...defaults, ...saved };
  } catch (e) {
    // Ignore storage errors
  }

  function saveSettings() {
    try {
      localStorage.setItem(DEV_SETTINGS_KEY, JSON.stringify(settings));
    } catch (e) {
      // Ignore storage errors
    }
  }

  const SCALE_SIZES = {
    xs: { font: "10px", border: "1.5px", ls: "0.4px", pad: "0 5px 2px", maxWidth: 120 },
    sm: { font: "11.5px", border: "1.5px", ls: "0.45px", pad: "1px 6px 2px", maxWidth: 140 },
    md: { font: "12.5px", border: "1.75px", ls: "0.5px", pad: "1px 6px 2px", maxWidth: 150 },
    lg: { font: "13.5px", border: "2.5px", ls: "0.55px", pad: "2px 7px 3px", maxWidth: 165 },
    xl: { font: "15px", border: "2px", ls: "0.6px", pad: "2px 8px 3px", maxWidth: 180 }
  };

  function hexToRgbStr(hex) {
    const clean = String(hex || "").replace("#", "");
    if (clean.length !== 6) return "0, 122, 255";
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return `${r}, ${g}, ${b}`;
  }

  function normalizeHex(val) {
    let s = String(val || "").trim();
    if (!s.startsWith("#")) s = "#" + s;
    if (/^#[0-9a-fA-F]{6}$/.test(s)) return s.toUpperCase();
    return null;
  }

  function rgbToHex(r, g, b) {
    return (
      "#" +
      [r, g, b]
        .map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0"))
        .join("")
        .toUpperCase()
    );
  }

  // Inject dev CSS overrides & panel styling
  const styleEl = document.createElement("style");
  styleEl.textContent = `
    .maplibregl-ctrl-scale {
      border-width: var(--dev-scale-border, 2.5px) !important;
      border-top: none !important;
      font-size: var(--dev-scale-font, 13.5px) !important;
      letter-spacing: var(--dev-scale-ls, 0.55px) !important;
      padding: var(--dev-scale-pad, 2px 7px 3px) !important;
    }

    .user-location-marker {
      background: var(--dev-loc-color, #007AFF) !important;
      box-shadow: 0 0 0 3px rgba(var(--dev-loc-rgb, 0, 122, 255), 0.25), 0 1px 4px rgba(0, 0, 0, 0.3) !important;
    }

    .user-location-marker::after {
      border-color: rgba(var(--dev-loc-rgb, 0, 122, 255), 0.5) !important;
      animation-name: dev-pulse-ring !important;
    }

    @keyframes dev-pulse-ring {
      0% { transform: scale(0.7); opacity: 0.9; }
      100% { transform: scale(var(--dev-pulse-scale, 1.7)); opacity: 0; }
    }

    .dev-pick-active .maplibregl-canvas-container,
    .dev-pick-active .maplibregl-canvas {
      cursor: crosshair !important;
    }

    .dev-panel {
      max-width: 1120px;
      margin: 0 auto 28px;
      padding: 0 20px;
    }

    .dev-card {
      background: var(--surface);
      border: 1px dashed var(--border-strong);
      border-radius: var(--radius);
      padding: 16px;
      font-size: 13px;
    }

    .dev-header {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      margin-bottom: 12px;
    }

    .dev-title {
      font-family: 'Quattrocento', Georgia, serif;
      font-size: 12.5px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 2px;
      margin: 0;
    }

    .dev-subtitle {
      font-family: 'Quattrocento', Georgia, serif;
      font-size: 11.5px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 1.5px;
      margin: 0;
      color: var(--ink);
    }

    .dev-section {
      margin-top: 16px;
      padding-top: 14px;
      border-top: 1px dashed var(--border-strong);
    }

    .dev-details > summary {
      list-style: none;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: space-between;
      user-select: none;
      padding: 2px 0;
    }

    .dev-details > summary::-webkit-details-marker {
      display: none;
    }

    .dev-details > summary::after {
      content: "▸";
      font-size: 12px;
      color: var(--muted);
      transition: transform 0.15s ease;
    }

    .dev-details[open] > summary::after {
      transform: rotate(90deg);
    }

    .dev-details[open] > summary {
      margin-bottom: 12px;
    }

    .dev-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
      gap: 12px;
    }

    .dev-field {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .dev-field label {
      font-size: 11.5px;
      color: var(--muted);
    }

    .dev-input {
      font-family: 'Libre Baskerville', Georgia, serif;
      font-size: 13px;
      background: var(--bg);
      color: var(--ink);
      border: 1px solid var(--border-strong);
      border-radius: var(--radius);
      padding: 7px 10px;
    }

    .dev-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
    }

    .dev-btn {
      font-family: 'Libre Baskerville', Georgia, serif;
      font-size: 12px;
      background: var(--bg);
      color: var(--ink);
      border: 1px solid var(--border-strong);
      border-radius: var(--radius);
      padding: 6px 10px;
      cursor: pointer;
    }

    .dev-btn:hover {
      border-color: var(--ink);
    }

    .dev-btn.active {
      background: var(--ink);
      color: var(--surface);
      border-color: var(--ink);
    }

    /* Color Tools Layout */
    .dev-color-layout {
      display: grid;
      grid-template-columns: minmax(260px, 1.1fr) minmax(260px, 1fr);
      gap: 18px;
      align-items: start;
    }

    @media (max-width: 720px) {
      .dev-color-layout {
        grid-template-columns: 1fr;
      }
    }

    .dev-cat-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 12.5px;
    }

    .dev-cat-table th {
      text-align: left;
      font-family: 'Quattrocento', Georgia, serif;
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 1px;
      color: var(--muted);
      padding: 4px 6px 8px;
      border-bottom: 1px solid var(--border);
    }

    .dev-cat-table td {
      padding: 5px 6px;
      border-bottom: 1px solid var(--border);
      vertical-align: middle;
    }

    .dev-hex-input {
      width: 92px;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 12px;
      background: var(--bg);
      color: var(--ink);
      border: 1px solid var(--border-strong);
      border-radius: var(--radius);
      padding: 4px 7px;
    }

    .dev-swatch {
      display: inline-block;
      width: 24px;
      height: 24px;
      border-radius: 3px;
      border: 1px solid rgba(0, 0, 0, 0.25);
      vertical-align: middle;
    }

    .dev-picker-box {
      background: var(--bg);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: 12px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .dev-picker-top {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 14px;
    }

    .dev-wheel-wrap {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 6px;
    }

    #dev-color-wheel {
      border-radius: 50%;
      cursor: crosshair;
      box-shadow: 0 1px 4px rgba(0, 0, 0, 0.18);
      touch-action: none;
    }

    .dev-wheel-bright {
      width: 140px;
      cursor: pointer;
    }

    .dev-grid-swatches {
      display: grid;
      grid-template-columns: repeat(8, 1fr);
      gap: 5px;
      flex: 1 1 180px;
    }

    .dev-grid-swatch {
      aspect-ratio: 1 / 1;
      border-radius: 3px;
      border: 1px solid rgba(0, 0, 0, 0.22);
      cursor: pointer;
      padding: 0;
      transition: transform 0.1s ease;
    }

    .dev-grid-swatch:hover {
      transform: scale(1.1);
      border-color: var(--ink);
    }

    .dev-picked-bar {
      display: flex;
      align-items: center;
      gap: 10px;
      padding-top: 8px;
      border-top: 1px solid var(--border);
    }

    .dev-picked-preview {
      width: 34px;
      height: 34px;
      border-radius: var(--radius);
      border: 1px solid rgba(0, 0, 0, 0.28);
      flex-shrink: 0;
    }

    .dev-picked-code {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 14px;
      font-weight: 700;
      letter-spacing: 0.5px;
    }
  `;
  document.head.appendChild(styleEl);

  function applyVisualVars() {
    const root = document.documentElement;
    const sc = SCALE_SIZES[settings.scaleSize] || SCALE_SIZES.lg;
    root.style.setProperty("--dev-scale-font", sc.font);
    root.style.setProperty("--dev-scale-border", sc.border);
    root.style.setProperty("--dev-scale-ls", sc.ls);
    root.style.setProperty("--dev-scale-pad", sc.pad);
    root.style.setProperty("--dev-loc-color", settings.locColor);
    root.style.setProperty("--dev-loc-rgb", hexToRgbStr(settings.locColor));
    root.style.setProperty("--dev-pulse-scale", String(settings.pulseScale));

    if (typeof map !== "undefined" && map) {
      map._controls
        .filter((c) => c instanceof maplibregl.ScaleControl)
        .forEach((c) => map.removeControl(c));
      map.addControl(
        new maplibregl.ScaleControl({ maxWidth: sc.maxWidth, unit: "imperial" }),
        "bottom-right"
      );
    }
  }

  function applyPinShapeToMarkers() {
    if (typeof makeColoredMarker === "undefined") return;
    const shape = settings.pinShape || "teardrop-med";
    const orig = window.__origMakeColoredMarker || makeColoredMarker;
    window.__origMakeColoredMarker = orig;

    window.makeColoredMarker = function (item) {
      const marker = orig(item);
      const el = marker.getElement();
      const color = typeof colorFor === "function" ? colorFor(item.primaryCategory) : "#5A6570";
      const c = typeof escapeHtml === "function" ? escapeHtml(color) : color;

      if (shape === "circle" || shape === "square" || shape === "diamond") {
        el.innerHTML = "";
        el.style.width = shape === "diamond" ? "14px" : "15px";
        el.style.height = shape === "diamond" ? "14px" : "15px";
        el.style.background = color;
        el.style.border = "2px solid #fff";
        el.style.borderRadius = shape === "circle" ? "50%" : "4px";
        el.style.transform = shape === "diamond" ? "rotate(45deg)" : "";
        el.style.filter = "drop-shadow(0 1px 3px rgba(0,0,0,0.3))";
      } else {
        el.style.width = "24px";
        el.style.height = "30px";
        el.style.background = "transparent";
        el.style.border = "none";
        el.style.borderRadius = "0";
        el.style.transform = "";
        let svgBody = "";
        if (shape === "teardrop") {
          svgBody = `<path d="M12 1.25C6.06 1.25 1.25 6.06 1.25 12C1.25 19.8 12 28.5 12 28.5C12 28.5 22.75 19.8 22.75 12C22.75 6.06 17.94 1.25 12 1.25Z" fill="${c}" stroke="#FFFFFF" stroke-width="2"/><circle cx="12" cy="11.5" r="3.6" fill="#FFFFFF" fill-opacity="0.92"/>`;
        } else if (shape === "teardrop-solid") {
          svgBody = `<path d="M12 1.25C6.06 1.25 1.25 6.06 1.25 12C1.25 19.8 12 28.5 12 28.5C12 28.5 22.75 19.8 22.75 12C22.75 6.06 17.94 1.25 12 1.25Z" fill="${c}" stroke="#FFFFFF" stroke-width="2"/>`;
        } else if (shape === "teardrop-slim") {
          svgBody = `<path d="M12 1.5C7.6 1.5 4.2 4.8 4.2 9.1C4.2 14.8 10.6 22.8 12 28.5C13.4 22.8 19.8 14.8 19.8 9.1C19.8 4.8 16.4 1.5 12 1.5Z" fill="${c}" stroke="#FFFFFF" stroke-width="1.9"/><circle cx="12" cy="9.2" r="2.8" fill="#FFFFFF" fill-opacity="0.92"/>`;
        } else if (shape === "lollipop") {
          svgBody = `<line x1="12" y1="17" x2="12" y2="28.5" stroke="#FFFFFF" stroke-width="4.2" stroke-linecap="round"/><line x1="12" y1="17" x2="12" y2="28.5" stroke="${c}" stroke-width="2.4" stroke-linecap="round"/><circle cx="12" cy="10" r="7.5" fill="${c}" stroke="#FFFFFF" stroke-width="2"/>`;
        } else if (shape === "bookmark") {
          svgBody = `<path d="M5 2H19C20.66 2 22 3.34 22 5V17C22 18.66 20.66 20 19 20H15.2L12 28L8.8 20H5C3.34 20 2 18.66 2 17V5C2 3.34 3.34 2 5 2Z" fill="${c}" stroke="#FFFFFF" stroke-width="2" stroke-linejoin="round"/><circle cx="12" cy="11" r="2.9" fill="#FFFFFF" fill-opacity="0.9"/>`;
        } else {
          svgBody = `<path d="M12 1.4C6.85 1.4 2.75 5.45 2.75 10.6C2.75 17.3 11.1 26 12 28.5C12.9 26 21.25 17.3 21.25 10.6C21.25 5.45 17.15 1.4 12 1.4Z" fill="${c}" stroke="#FFFFFF" stroke-width="1.95"/><circle cx="12" cy="10.4" r="3.2" fill="#FFFFFF" fill-opacity="0.92"/>`;
        }
        el.innerHTML = `<svg width="24" height="30" viewBox="0 0 24 30" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${svgBody}</svg>`;
      }
      return marker;
    };

    if (typeof syncMapMarkers === "function") {
      syncMapMarkers(false);
    }
  }

  function applySimulatedLocation(lat, lng) {
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
    settings.simLat = String(lat);
    settings.simLng = String(lng);
    saveSettings();
    if (typeof setUserMarker === "function") {
      setUserMarker(lng, lat);
      if (typeof fitToActiveMarkers === "function") fitToActiveMarkers();
    }
  }

  function clearUserLocationOverride() {
    settings.simLat = "";
    settings.simLng = "";
    saveSettings();
    if (typeof userMarker !== "undefined" && userMarker && typeof userMarker.remove === "function") {
      userMarker.remove();
      try { userMarker = null; } catch (e) {}
    }
    document.querySelectorAll(".user-location-marker").forEach((el) => {
      const wrapper = el.closest(".maplibregl-marker");
      if (wrapper) wrapper.remove();
    });
    if (typeof fitToActiveMarkers === "function") {
      fitToActiveMarkers();
    }
  }

  function useActualUserLocation() {
    clearUserLocationOverride();
    if (!navigator.geolocation) {
      updateSimStatus("Geolocation unavailable");
      return;
    }
    updateSimStatus("Locating…");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        if (typeof setUserMarker === "function") {
          setUserMarker(longitude, latitude);
          if (typeof fitToActiveMarkers === "function") fitToActiveMarkers();
        }
        updateSimStatus("Using actual location");
      },
      () => {
        updateSimStatus("Actual location unavailable");
      },
      { enableHighAccuracy: false, timeout: 8000 }
    );
  }

  // Build panel DOM before <footer>
  const panel = document.createElement("section");
  panel.className = "dev-panel";
  panel.setAttribute("aria-label", "Developer settings");
  panel.innerHTML = `
    <div class="dev-card">
      <div class="dev-header">
        <h2 class="dev-title">Developer Panel (Local Only)</h2>
        <div class="dev-row">
          <button type="button" class="dev-btn" id="dev-reset-btn">Reset defaults</button>
          <button type="button" class="dev-btn" id="dev-clear-cache-btn">Clear sheet cache</button>
        </div>
      </div>

      <div class="dev-grid">
        <div class="dev-field">
          <label for="dev-pin-shape">Pin shape</label>
          <select id="dev-pin-shape" class="dev-input">
            <option value="teardrop-med">Teardrop (med)</option>
            <option value="teardrop">Teardrop</option>
            <option value="teardrop-solid">Teardrop (solid)</option>
            <option value="teardrop-slim">Teardrop (slim)</option>
            <option value="lollipop">Lollipop</option>
            <option value="bookmark">Bookmark</option>
            <option value="circle">Circle</option>
            <option value="square">Square</option>
            <option value="diamond">Diamond</option>
          </select>
        </div>
        <div class="dev-field">
          <label for="dev-scale-size">Scale bar size</label>
          <select id="dev-scale-size" class="dev-input">
            <option value="xs">XS</option>
            <option value="sm">SM</option>
            <option value="md">MD</option>
            <option value="lg">LG (default)</option>
            <option value="xl">XL</option>
          </select>
        </div>
        <div class="dev-field">
          <label for="dev-loc-color">Location dot color</label>
          <input id="dev-loc-color" type="color" class="dev-input" style="padding:3px 6px;height:34px;" />
        </div>
        <div class="dev-field">
          <label for="dev-pulse-scale">Pulse scale (<span id="dev-pulse-val"></span>×)</label>
          <input id="dev-pulse-scale" type="range" min="1.2" max="2.5" step="0.1" />
        </div>
        <div class="dev-field" style="grid-column: 1 / -1;">
          <label>Simulate user location</label>
          <div class="dev-row">
            <button type="button" class="dev-btn" id="dev-pick-map-btn">Pick on map</button>
            <button type="button" class="dev-btn" id="dev-actual-loc-btn">Actual</button>
            <button type="button" class="dev-btn" data-preset="sf">SF</button>
            <button type="button" class="dev-btn" data-preset="ny">NY</button>
            <button type="button" class="dev-btn" data-preset="portland">Portland</button>
            <button type="button" class="dev-btn" data-preset="hoodRiver">Hood River</button>
            <span id="dev-sim-status" style="font-size:11.5px;color:var(--muted);margin-left:4px;"></span>
          </div>
        </div>
      </div>

      <details class="dev-section dev-details" id="dev-color-details">
        <summary class="dev-subtitle">Category Color Helper</summary>
        <div class="dev-color-layout">
          <div>
            <table class="dev-cat-table" aria-label="Category colors">
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Hex Code</th>
                  <th>Live</th>
                </tr>
              </thead>
              <tbody id="dev-cat-tbody"></tbody>
            </table>
          </div>
          <div class="dev-picker-box">
            <div class="dev-picker-top">
              <div class="dev-wheel-wrap">
                <canvas id="dev-color-wheel" width="140" height="140" aria-label="Color wheel"></canvas>
                <input id="dev-wheel-bright" class="dev-wheel-bright" type="range" min="15" max="100" value="85" aria-label="Brightness" title="Brightness" />
              </div>
              <div class="dev-grid-swatches" id="dev-grid-swatches" aria-label="Color grid"></div>
            </div>
            <div class="dev-picked-bar">
              <span class="dev-picked-preview" id="dev-picked-preview"></span>
              <span class="dev-picked-code" id="dev-picked-code"></span>
              <button type="button" class="dev-btn" id="dev-copy-hex-btn" style="margin-left:auto;">Copy to clipboard</button>
            </div>
          </div>
        </div>
      </details>
    </div>
  `;

  const footer = document.querySelector("footer");
  if (footer && footer.parentNode) {
    footer.parentNode.insertBefore(panel, footer);
  } else {
    document.body.appendChild(panel);
  }

  // --- Wire core controls ---
  const pinEl = document.getElementById("dev-pin-shape");
  const scaleEl = document.getElementById("dev-scale-size");
  const locColorEl = document.getElementById("dev-loc-color");
  const pulseEl = document.getElementById("dev-pulse-scale");
  const pulseValEl = document.getElementById("dev-pulse-val");
  const pickMapBtn = document.getElementById("dev-pick-map-btn");
  const actualLocBtn = document.getElementById("dev-actual-loc-btn");
  const simStatusEl = document.getElementById("dev-sim-status");

  let isPickingOnMap = false;

  function setPickMode(active) {
    isPickingOnMap = active;
    pickMapBtn.classList.toggle("active", active);
    pickMapBtn.textContent = active ? "Click on map…" : "Pick on map";
    const mapEl = document.getElementById("map");
    if (mapEl) mapEl.classList.toggle("dev-pick-active", active);
  }

  function updateSimStatus(label) {
    if (typeof label === "string") {
      simStatusEl.textContent = label;
    } else if (settings.simLat && settings.simLng) {
      simStatusEl.textContent = `Active: ${Number(settings.simLat).toFixed(4)}, ${Number(settings.simLng).toFixed(4)}`;
    } else {
      simStatusEl.textContent = "";
    }
  }

  function syncInputs() {
    pinEl.value = settings.pinShape;
    scaleEl.value = settings.scaleSize;
    locColorEl.value = settings.locColor;
    pulseEl.value = String(settings.pulseScale);
    pulseValEl.textContent = String(settings.pulseScale);
    updateSimStatus();
  }

  pinEl.addEventListener("change", () => {
    settings.pinShape = pinEl.value;
    saveSettings();
    applyPinShapeToMarkers();
  });

  scaleEl.addEventListener("change", () => {
    settings.scaleSize = scaleEl.value;
    saveSettings();
    applyVisualVars();
  });

  locColorEl.addEventListener("input", () => {
    settings.locColor = locColorEl.value;
    saveSettings();
    applyVisualVars();
  });

  pulseEl.addEventListener("input", () => {
    settings.pulseScale = parseFloat(pulseEl.value);
    pulseValEl.textContent = String(settings.pulseScale);
    saveSettings();
    applyVisualVars();
  });

  pickMapBtn.addEventListener("click", () => {
    const next = !isPickingOnMap;
    setPickMode(next);
    if (next) {
      const mapTab = document.querySelector('.tab-btn[data-tab="map-view"]');
      if (mapTab && !mapTab.classList.contains("active")) mapTab.click();
      simStatusEl.textContent = "Click any spot on the map";
    } else {
      updateSimStatus();
    }
  });

  actualLocBtn.addEventListener("click", () => {
    setPickMode(false);
    useActualUserLocation();
  });

  if (typeof map !== "undefined" && map) {
    map.on("click", (e) => {
      if (!isPickingOnMap) return;
      applySimulatedLocation(e.lngLat.lat, e.lngLat.lng);
      setPickMode(false);
      updateSimStatus(`Picked: ${e.lngLat.lat.toFixed(4)}, ${e.lngLat.lng.toFixed(4)}`);
    });
  }

  panel.querySelectorAll("[data-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const p = PRESETS[btn.dataset.preset];
      if (!p) return;
      setPickMode(false);
      applySimulatedLocation(p.lat, p.lng);
      updateSimStatus(`Preset: ${p.label}`);
    });
  });

  document.getElementById("dev-clear-cache-btn").addEventListener("click", () => {
    if (typeof CACHE_KEY !== "undefined") {
      localStorage.removeItem(CACHE_KEY);
      location.reload();
    }
  });

  // --- Color Helper: Category Table ---
  const catTbody = document.getElementById("dev-cat-tbody");
  let originalLayerColors = null;

  function renderCategoryColorTable() {
    if (typeof layerColors === "undefined") return;
    if (!originalLayerColors && Object.keys(layerColors).length) {
      originalLayerColors = { ...layerColors };
    }
    const catList =
      typeof categories !== "undefined" && Array.isArray(categories) && categories.length
        ? categories
        : Object.keys(layerColors);

    catTbody.innerHTML = "";
    catList.forEach((cat) => {
      const currentHex = (typeof colorFor === "function" ? colorFor(cat) : layerColors[cat] || "#5A6570").toUpperCase();
      const tr = document.createElement("tr");

      const nameTd = document.createElement("td");
      nameTd.textContent = cat;

      const inputTd = document.createElement("td");
      const input = document.createElement("input");
      input.type = "text";
      input.className = "dev-hex-input";
      input.value = currentHex;
      input.maxLength = 7;
      input.setAttribute("aria-label", `${cat} hex color`);
      inputTd.appendChild(input);

      const swatchTd = document.createElement("td");
      const swatch = document.createElement("span");
      swatch.className = "dev-swatch";
      swatch.style.backgroundColor = currentHex;
      swatchTd.appendChild(swatch);

      input.addEventListener("input", () => {
        const valid = normalizeHex(input.value);
        if (!valid) return;
        swatch.style.backgroundColor = valid;
        layerColors[cat] = valid;
        if (typeof syncFilters === "function") {
          syncFilters();
        } else {
          if (typeof syncMapMarkers === "function") syncMapMarkers(false);
          if (typeof renderListView === "function") renderListView();
        }
      });

      tr.appendChild(nameTd);
      tr.appendChild(inputTd);
      tr.appendChild(swatchTd);
      catTbody.appendChild(tr);
    });
  }

  // Keep category table synced once async sheet CSV finishes loading
  if (typeof loadDataIntoApp === "function" && !window.__devWrappedLoadData) {
    window.__devWrappedLoadData = true;
    const origLoadData = loadDataIntoApp;
    window.loadDataIntoApp = function (items) {
      origLoadData(items);
      originalLayerColors = typeof layerColors !== "undefined" ? { ...layerColors } : null;
      renderCategoryColorTable();
    };
  }

  // --- Color Helper: Grid & Wheel Picker ---
  const pickedPreviewEl = document.getElementById("dev-picked-preview");
  const pickedCodeEl = document.getElementById("dev-picked-code");
  const copyBtn = document.getElementById("dev-copy-hex-btn");
  const gridContainer = document.getElementById("dev-grid-swatches");
  const wheelCanvas = document.getElementById("dev-color-wheel");
  const brightSlider = document.getElementById("dev-wheel-bright");

  function setPickedColor(hex) {
    const valid = normalizeHex(hex) || "#B55239";
    settings.pickedColor = valid;
    saveSettings();
    pickedPreviewEl.style.backgroundColor = valid;
    pickedCodeEl.textContent = valid;
  }

  COLOR_GRID.forEach((hex) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "dev-grid-swatch";
    btn.style.backgroundColor = hex;
    btn.title = hex;
    btn.setAttribute("aria-label", `Pick color ${hex}`);
    btn.addEventListener("click", () => setPickedColor(hex));
    gridContainer.appendChild(btn);
  });

  // Draw HSL color wheel on canvas
  const wheelCtx = wheelCanvas.getContext("2d");
  const wheelRadius = wheelCanvas.width / 2;

  function drawColorWheel(brightnessPct) {
    const img = wheelCtx.createImageData(wheelCanvas.width, wheelCanvas.height);
    const data = img.data;
    const v = brightnessPct / 100;

    for (let y = 0; y < wheelCanvas.height; y++) {
      for (let x = 0; x < wheelCanvas.width; x++) {
        const dx = x - wheelRadius;
        const dy = y - wheelRadius;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist > wheelRadius) continue;

        const hue = (Math.atan2(dy, dx) * 180) / Math.PI + 180;
        const sat = dist / wheelRadius;

        const c = v * sat;
        const hPrime = hue / 60;
        const xVal = c * (1 - Math.abs((hPrime % 2) - 1));
        let r = 0, g = 0, b = 0;
        if (hPrime < 1) { r = c; g = xVal; }
        else if (hPrime < 2) { r = xVal; g = c; }
        else if (hPrime < 3) { g = c; b = xVal; }
        else if (hPrime < 4) { g = xVal; b = c; }
        else if (hPrime < 5) { r = xVal; b = c; }
        else { r = c; b = xVal; }
        const m = v - c;

        const idx = (y * wheelCanvas.width + x) * 4;
        data[idx] = Math.round((r + m) * 255);
        data[idx + 1] = Math.round((g + m) * 255);
        data[idx + 2] = Math.round((b + m) * 255);
        data[idx + 3] = 255;
      }
    }
    wheelCtx.putImageData(img, 0, 0);
  }

  function pickFromWheelEvent(e) {
    const rect = wheelCanvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    const x = Math.floor(((clientX - rect.left) / rect.width) * wheelCanvas.width);
    const y = Math.floor(((clientY - rect.top) / rect.height) * wheelCanvas.height);
    const dx = x - wheelRadius;
    const dy = y - wheelRadius;
    if (Math.sqrt(dx * dx + dy * dy) > wheelRadius) return;
    const px = wheelCtx.getImageData(x, y, 1, 1).data;
    if (px[3] === 0) return;
    setPickedColor(rgbToHex(px[0], px[1], px[2]));
  }

  let isDraggingWheel = false;
  wheelCanvas.addEventListener("pointerdown", (e) => {
    isDraggingWheel = true;
    wheelCanvas.setPointerCapture(e.pointerId);
    pickFromWheelEvent(e);
  });
  wheelCanvas.addEventListener("pointermove", (e) => {
    if (isDraggingWheel) pickFromWheelEvent(e);
  });
  wheelCanvas.addEventListener("pointerup", () => { isDraggingWheel = false; });
  wheelCanvas.addEventListener("pointercancel", () => { isDraggingWheel = false; });

  brightSlider.addEventListener("input", () => {
    drawColorWheel(parseInt(brightSlider.value, 10));
  });

  copyBtn.addEventListener("click", async () => {
    const code = pickedCodeEl.textContent;
    try {
      await navigator.clipboard.writeText(code);
    } catch (e) {
      const ta = document.createElement("textarea");
      ta.value = code;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    const prev = copyBtn.textContent;
    copyBtn.textContent = "Copied!";
    setTimeout(() => { copyBtn.textContent = prev; }, 1200);
  });

  document.getElementById("dev-reset-btn").addEventListener("click", () => {
    settings = { ...defaults };
    saveSettings();
    setPickMode(false);
    syncInputs();
    applyVisualVars();
    applyPinShapeToMarkers();
    brightSlider.value = String(DEFAULT_BRIGHTNESS);
    drawColorWheel(DEFAULT_BRIGHTNESS);
    setPickedColor(defaults.pickedColor);
    if (originalLayerColors && typeof layerColors !== "undefined") {
      Object.keys(layerColors).forEach((k) => delete layerColors[k]);
      Object.assign(layerColors, originalLayerColors);
      renderCategoryColorTable();
      if (typeof syncFilters === "function") {
        syncFilters();
      } else {
        if (typeof syncMapMarkers === "function") syncMapMarkers(false);
        if (typeof renderListView === "function") renderListView();
      }
    }
    useActualUserLocation();
  });

  drawColorWheel(DEFAULT_BRIGHTNESS);
  setPickedColor(settings.pickedColor);
  renderCategoryColorTable();
  syncInputs();
  applyVisualVars();
  applyPinShapeToMarkers();

  if (settings.simLat && settings.simLng && typeof setUserMarker === "function") {
    const lat = parseFloat(settings.simLat);
    const lng = parseFloat(settings.simLng);
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      setUserMarker(lng, lat);
    }
  }
})();
