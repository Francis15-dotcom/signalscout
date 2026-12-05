
"use strict";

/* =========================================
   SIGNALSCOUT - COMPLETE JAVASCRIPT
========================================= */

/* ---------- HTML ELEMENTS ---------- */

const downloadValue = document.getElementById("downloadValue");
const uploadValue = document.getElementById("uploadValue");
const mobileSignalValue = document.getElementById("mobileSignalValue");
const wifiSignalValue = document.getElementById("wifiSignalValue");

const speedTestButton = document.getElementById("speedTestButton");
const wifiScanButton = document.getElementById("wifiScanButton");
const saveLocationButton = document.getElementById("saveLocationButton");

const historyList = document.getElementById("historyList");
const locationList = document.getElementById("locationList");
const statusIndicator = document.querySelector(".status-indicator");

/* ---------- APP DATA ---------- */

function loadData(key) {
    try {
        const data = JSON.parse(localStorage.getItem(key) || "[]");
        return Array.isArray(data) ? data : [];
    } catch {
        return [];
    }
}

function saveData(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
        return true;
    } catch (error) {
        console.error("Storage error:", error);
        alert("Unable to save data on this device.");
        return false;
    }
}

let testHistory = loadData("signalScoutHistory");
let savedLocations = loadData("signalScoutLocations");
let lastTest = null;

/* ---------- STATUS ---------- */

function setStatus(message, active = false) {
    if (!statusIndicator) return;

    statusIndicator.innerHTML = `
        <span class="status-dot"
            style="background:${active ? "#FFD54A" : "#45D6A0"}">
        </span>
        ${escapeHTML(message)}
    `;
}

/* ---------- HTML SAFETY ---------- */

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

/* ---------- TEST HISTORY ---------- */

function renderHistory() {
    if (!historyList) return;

    if (testHistory.length === 0) {
        historyList.innerHTML = `
            <div class="empty-state">
                <span class="empty-icon">◷</span>
                <h3>No tests recorded</h3>
                <p>Your completed tests will appear here.</p>
            </div>
        `;
        return;
    }

    historyList.innerHTML = testHistory.map(test => `
        <article class="history-entry"
            style="padding:15px;border-bottom:1px solid #233B63">

            <h3 style="font-size:14px;">
                ${escapeHTML(test.type || "Internet Speed Test")}
            </h3>

            <p style="color:#A3B3C9;font-size:11px;margin-top:5px;">
                ${escapeHTML(test.date || "")}
            </p>

            <p style="margin-top:9px;">
                Download:
                <strong>
                    ${test.download != null ? escapeHTML(test.download) + " Mbps" : "--"}
                </strong>
            </p>

            <p>
                Upload:
                <strong>
                    ${test.upload != null ? escapeHTML(test.upload) + " Mbps" : "--"}
                </strong>
            </p>

            <p style="color:#A3B3C9;font-size:12px;">
                Latency:
                ${test.latency != null ? escapeHTML(test.latency) + " ms" : "--"}
            </p>
        </article>
    `).join("");
}

function recordTest(test) {
    testHistory.unshift(test);
    testHistory = testHistory.slice(0, 50);

    saveData("signalScoutHistory", testHistory);
    renderHistory();
}

/* ---------- PROGRESS PANEL ---------- */

const progressPanel = document.createElement("div");

progressPanel.id = "speedTestProgress";

progressPanel.style.cssText = `
    display:none;
    margin-top:20px;
    padding:18px;
    background:#071B36;
    border:1px solid #FFD54A;
    border-radius:12px;
    color:white;
`;

progressPanel.innerHTML = `
    <div style="
        display:flex;
        justify-content:space-between;
        align-items:center;
        margin-bottom:12px;
    ">
        <strong id="testStage">Preparing test...</strong>
        <strong id="testPercentage" style="color:#FFD54A;">0%</strong>
    </div>

    <div style="
        height:10px;
        background:#233B63;
        border-radius:20px;
        overflow:hidden;
    ">
        <div id="testProgressBar" style="
            width:0%;
            height:100%;
            background:#FFD54A;
            border-radius:20px;
            transition:width .3s ease;
        "></div>
    </div>

    <div style="
        display:flex;
        justify-content:space-between;
        align-items:center;
        gap:10px;
        margin-top:12px;
    ">
        <small id="testTimeRemaining" style="color:#A3B3C9;">
            Preparing...
        </small>

        <button id="cancelSpeedTest" style="
            background:transparent;
            border:1px solid #FFD54A;
            color:#FFD54A;
            padding:8px 14px;
            border-radius:7px;
            cursor:pointer;
        ">
            Cancel
        </button>
    </div>
`;

if (speedTestButton) {
    speedTestButton.insertAdjacentElement("afterend", progressPanel);
}

const testStage = progressPanel.querySelector("#testStage");
const testPercentage = progressPanel.querySelector("#testPercentage");
const testProgressBar = progressPanel.querySelector("#testProgressBar");
const testTimeRemaining = progressPanel.querySelector("#testTimeRemaining");
const cancelSpeedTestButton = progressPanel.querySelector("#cancelSpeedTest");

let speedTestController = null;
let progressTimer = null;
let testStartTime = 0;
let currentStageNumber = 0;

const stages = [
    "Measuring latency...",
    "Measuring download speed...",
    "Measuring upload speed..."
];

function updateProgress() {
    const elapsed = (performance.now() - testStartTime) / 1000;

    // Approximate progress only. Actual completion depends on your connection.
    let progress = Math.min(
        95,
        ((currentStageNumber + 0.25) / 3) * 95 +
        Math.min(0.2, elapsed / 150)
    );

    testProgressBar.style.width = progress + "%";
    testPercentage.textContent = Math.floor(progress) + "%";

    const estimatedTotal = 30;
    const remaining = Math.max(0, Math.ceil(estimatedTotal - elapsed));

    testTimeRemaining.textContent = elapsed < estimatedTotal
        ? `Approximately ${remaining} seconds remaining`
        : "Taking longer than expected...";

    testStage.textContent = stages[currentStageNumber] || "Finishing test...";
}

function startProgress(stageNumber) {
    currentStageNumber = stageNumber;
    testStage.textContent = stages[stageNumber];

    updateProgress();

    if (!progressTimer) {
        progressTimer = setInterval(updateProgress, 250);
    }
}

function stopProgress() {
    clearInterval(progressTimer);
    progressTimer = null;
}

function cancelSpeedTest() {
    if (speedTestController) {
        speedTestController.abort();
    }
}

cancelSpeedTestButton.addEventListener("click", cancelSpeedTest);

/* ---------- RESULTS POPUP ---------- */

const resultOverlay = document.createElement("div");

resultOverlay.id = "speedResultOverlay";

resultOverlay.style.cssText = `
    display:none;
    position:fixed;
    inset:0;
    z-index:99999;
    background:rgba(0,0,0,.8);
    align-items:center;
    justify-content:center;
    padding:20px;
`;

resultOverlay.innerHTML = `
    <div style="
        width:100%;
        max-width:430px;
        background:#071B36;
        border:2px solid #FFD54A;
        border-radius:18px;
        padding:25px;
        color:white;
        text-align:center;
        box-shadow:0 0 35px rgba(255,213,74,.15);
    ">

        <h2 style="color:#FFD54A;margin-bottom:8px;">
            SignalScout Results
        </h2>

        <p style="color:#A3B3C9;font-size:13px;margin-bottom:22px;">
            Your internet performance
        </p>

        <div style="
            display:grid;
            grid-template-columns:1fr 1fr;
            gap:12px;
        ">

            <div style="background:#102B50;padding:18px;border-radius:12px;">
                <p style="color:#A3B3C9;font-size:12px;">DOWNLOAD</p>
                <h2 id="resultDownload" style="color:#FFD54A;margin-top:8px;">--</h2>
                <small>Mbps</small>
            </div>

            <div style="background:#102B50;padding:18px;border-radius:12px;">
                <p style="color:#A3B3C9;font-size:12px;">UPLOAD</p>
                <h2 id="resultUpload" style="color:#FFD54A;margin-top:8px;">--</h2>
                <small>Mbps</small>
            </div>

            <div style="
                background:#102B50;
                padding:18px;
                border-radius:12px;
                grid-column:1 / -1;
            ">
                <p style="color:#A3B3C9;font-size:12px;">LATENCY</p>
                <h2 id="resultLatency" style="color:#FFD54A;margin-top:8px;">--</h2>
                <small>Milliseconds (ms)</small>
            </div>

        </div>

        <p id="resultMessage" style="
            color:#A3B3C9;
            font-size:12px;
            margin-top:18px;
        "></p>

        <button id="closeSpeedResults" style="
            width:100%;
            margin-top:20px;
            padding:13px;
            background:#FFD54A;
            color:#071B36;
            border:none;
            border-radius:9px;
            font-weight:bold;
            cursor:pointer;
        ">
            Close Results
        </button>
    </div>
`;

document.body.appendChild(resultOverlay);

const resultDownload = resultOverlay.querySelector("#resultDownload");
const resultUpload = resultOverlay.querySelector("#resultUpload");
const resultLatency = resultOverlay.querySelector("#resultLatency");
const resultMessage = resultOverlay.querySelector("#resultMessage");

function showSpeedResults(results, message) {
    resultDownload.textContent = results.download ?? "--";
    resultUpload.textContent = results.upload ?? "--";
    resultLatency.textContent = results.latency ?? "--";
    resultMessage.textContent = message;

    resultOverlay.style.display = "flex";
}

function closeSpeedResults() {
    resultOverlay.style.display = "none";
}

resultOverlay.querySelector("#closeSpeedResults")
    .addEventListener("click", closeSpeedResults);

resultOverlay.addEventListener("click", event => {
    if (event.target === resultOverlay) {
        closeSpeedResults();
    }
});

/* ---------- LATENCY TEST ---------- */

async function measureLatency(signal) {
    const times = [];

    for (let i = 0; i < 3; i++) {
        const start = performance.now();

        const response = await fetch(
            "https://speed.cloudflare.com/__down?bytes=0&cache=" +
            Date.now() + "-" + i,
            {
                cache: "no-store",
                signal
            }
        );

        if (!response.ok) {
            throw new Error("Latency request failed.");
        }

        await response.arrayBuffer();

        times.push(performance.now() - start);
    }

    times.sort((a, b) => a - b);

    // Ignore the slowest sample.
    const usefulTimes = times.slice(0, 2);

    return Math.round(
        usefulTimes.reduce((total, time) => total + time, 0) /
        usefulTimes.length
    );
}

/* ---------- DOWNLOAD TEST ---------- */

async function measureDownload(signal) {
    const size = 5_000_000;
    const start = performance.now();

    const response = await fetch(
        "https://speed.cloudflare.com/__down?bytes=" +
        size + "&cache=" + Date.now(),
        {
            cache: "no-store",
            signal
        }
    );

    if (!response.ok) {
        throw new Error("Download server returned an error.");
    }

    const data = await response.arrayBuffer();

    if (data.byteLength === 0) {
        throw new Error("No download data received.");
    }

    const seconds = (performance.now() - start) / 1000;

    if (seconds <= 0) {
        throw new Error("Invalid download measurement.");
    }

    return Number(
        ((data.byteLength * 8) / seconds / 1_000_000).toFixed(2)
    );
}

/* ---------- UPLOAD TEST ---------- */

async function measureUpload(signal) {
    const size = 1_000_000;
    const data = new Uint8Array(size);

    // Fill the data so the browser sends an actual upload.
    crypto.getRandomValues(data.subarray(0, 65536));

    const start = performance.now();

    const response = await fetch(
        "https://speed.cloudflare.com/__up?cache=" + Date.now(),
        {
            method: "POST",
            headers: {
                "Content-Type": "application/octet-stream"
            },
            body: data,
            cache: "no-store",
            signal
        }
    );

    if (!response.ok) {
        throw new Error("Upload server returned an error.");
    }

    await response.arrayBuffer();

    const seconds = (performance.now() - start) / 1000;

    if (seconds <= 0) {
        throw new Error("Invalid upload measurement.");
    }

    return Number(
        ((size * 8) / seconds / 1_000_000).toFixed(2)
    );
}

/* ---------- COMPLETE SPEED TEST ---------- */

async function runSpeedTest() {
    if (!speedTestButton || speedTestController) return;

    speedTestController = new AbortController();

    const controller = speedTestController;
    const signal = controller.signal;

    const results = {
        download: null,
        upload: null,
        latency: null
    };

    const errors = [];

    let timedOut = false;

    const timeout = setTimeout(() => {
        timedOut = true;
        controller.abort();
    }, 45000);

    speedTestButton.disabled = true;
    speedTestButton.textContent = "Testing...";

    progressPanel.style.display = "block";

    testStartTime = performance.now();

    testProgressBar.style.width = "0%";
    testPercentage.textContent = "0%";
    testTimeRemaining.textContent = "Starting test...";

    setStatus("Testing internet connection...", true);

    try {
        // LATENCY
        startProgress(0);

        try {
            results.latency = await measureLatency(signal);
        } catch (error) {
            if (signal.aborted) throw error;
            console.error("Latency error:", error);
            errors.push("Latency could not be measured.");
        }

        // DOWNLOAD
        if (!signal.aborted) {
            startProgress(1);

            try {
                results.download = await measureDownload(signal);
            } catch (error) {
                if (signal.aborted) throw error;
                console.error("Download error:", error);
                errors.push("Download could not be measured.");
            }
        }

        // UPLOAD
        if (!signal.aborted) {
            startProgress(2);

            try {
                results.upload = await measureUpload(signal);
            } catch (error) {
                if (signal.aborted) throw error;
                console.error("Upload error:", error);
                errors.push("Upload could not be measured.");
            }
        }

        if (signal.aborted) {
            throw new DOMException("Test stopped", "AbortError");
        }

        const hasResult =
            results.download !== null ||
            results.upload !== null ||
            results.latency !== null;

        if (!hasResult) {
            throw new Error("No measurements were completed.");
        }

        // UPDATE DASHBOARD
        if (downloadValue && results.download !== null) {
            downloadValue.innerHTML =
                `${results.download} <small>Mbps</small>`;
        }

        if (uploadValue && results.upload !== null) {
            uploadValue.innerHTML =
                `${results.upload} <small>Mbps</small>`;
        }

        // SAVE HISTORY
        lastTest = {
            type: "Internet Speed Test",
            date: new Date().toLocaleString(),
            download: results.download,
            upload: results.upload,
            latency: results.latency
        };

        recordTest(lastTest);

        // COMPLETE PROGRESS
        stopProgress();

        testProgressBar.style.width = "100%";
        testPercentage.textContent = "100%";
        testStage.textContent = "Test completed!";
        testTimeRemaining.textContent = "Finished";

        showSpeedResults(
            results,
            errors.length > 0
                ? "Some measurements could not be completed. The available results are shown above."
                : "All measurements completed successfully."
        );

        setStatus("Speed test completed");

    } catch (error) {
        console.error("Speed test error:", error);

        if (error.name === "AbortError") {
            testStage.textContent = timedOut
                ? "Test timed out"
                : "Test cancelled";

            testTimeRemaining.textContent = timedOut
                ? "Please try again"
                : "Stopped";

            setStatus(
                timedOut ? "Speed test timed out" : "Speed test cancelled"
            );

            // Show any measurements that finished before cancellation.
            if (
                results.download !== null ||
                results.upload !== null ||
                results.latency !== null
            ) {
                showSpeedResults(
                    results,
                    timedOut
                        ? "The test reached its time limit. These are the measurements completed so far."
                        : "The test was cancelled. These are the measurements completed so far."
                );
            }

        } else {
            testStage.textContent = "Test failed";
            testTimeRemaining.textContent = "Please try again";

            setStatus("Speed test failed");

            showSpeedResults(
                results,
                "The test could not complete. Check your internet connection and try again."
            );
        }

    } finally {
        clearTimeout(timeout);
        stopProgress();

        speedTestController = null;

        speedTestButton.disabled = false;
        speedTestButton.textContent = "Start Speed Test";

        setTimeout(() => {
            progressPanel.style.display = "none";
            testProgressBar.style.width = "0%";
            testPercentage.textContent = "0%";
        }, 1500);
    }
}

/* ---------- START SPEED TEST ---------- */

if (speedTestButton) {
    speedTestButton.addEventListener("click", runSpeedTest);
}

/* ---------- WI-FI SCANNER ---------- */

if (wifiScanButton) {
    wifiScanButton.addEventListener("click", () => {
        alert(
            "Your browser cannot scan all nearby Wi-Fi networks. " +
            "This feature will need Android device integration and permissions."
        );
    });
}

/* ---------- SAVED LOCATIONS ---------- */

function renderLocations() {
    if (!locationList) return;

    if (savedLocations.length === 0) {
        locationList.innerHTML = `
            <div class="empty-state">
                <span class="empty-icon">⌖</span>
                <h3>No saved locations yet</h3>
                <p>Your saved locations will appear here.</p>
            </div>
        `;
        return;
    }

    locationList.innerHTML = savedLocations.map(location => `
        <article class="history-entry"
            style="padding:15px;border-bottom:1px solid #233B63;">

            <h3>Saved Location</h3>

            <p>
                Latitude:
                ${Number(location.latitude).toFixed(5)}
            </p>

            <p>
                Longitude:
                ${Number(location.longitude).toFixed(5)}
            </p>

            <p style="color:#A3B3C9;font-size:11px;">
                ${escapeHTML(location.date)}
            </p>

        </article>
    `).join("");
}

/* ---------- SAVE CURRENT LOCATION ---------- */

if (saveLocationButton) {
    saveLocationButton.addEventListener("click", () => {
        if (!navigator.geolocation) {
            alert("Location is not supported by this browser.");
            return;
        }

        setStatus("Getting your location...", true);

        navigator.geolocation.getCurrentPosition(
            position => {
                const location = {
                    latitude: position.coords.latitude,
                    longitude: position.coords.longitude,
                    date: new Date().toLocaleString()
                };

                savedLocations.unshift(location);
                savedLocations = savedLocations.slice(0, 30);

                saveData("signalScoutLocations", savedLocations);

                renderLocations();
                setStatus("Location saved");
            },

            error => {
                console.error("Location error:", error);

                setStatus("Location unavailable");

                alert(
                    "Could not get your location. Allow location permission and try again."
                );
            },

            {
                enableHighAccuracy: true,
                timeout: 15000,
                maximumAge: 0
            }
        );
    });
}

/* ---------- NETWORK BUTTONS ---------- */

document.querySelectorAll("[data-network]").forEach(button => {
    button.addEventListener("click", () => {
        const network = button.dataset.network;

        alert(
            `${network} measurements need access to your phone's SIM and mobile network information. This will require Android integration.`
        );
    });
});

/* ---------- NAVIGATION ---------- */

document.querySelectorAll('.navigation a[href^="#"]').forEach(link => {
    link.addEventListener("click", event => {
        const target = document.querySelector(link.getAttribute("href"));

        if (target) {
            event.preventDefault();

            target.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });
        }
    });
});

/* ---------- SUBSCRIPTION PLACEHOLDER ---------- */

const subscribeButton = document.getElementById("subscribeButton");

if (subscribeButton) {
    subscribeButton.addEventListener("click", () => {
        alert(
            "SignalScout Premium payment will be available after the payment system is integrated."
        );
    });
}

/* ---------- INITIALIZE APP ---------- */

renderHistory();
renderLocations();

setStatus("SignalScout ready");

console.log("SignalScout JavaScript loaded successfully.");

/* =========================================
   SIGNALSCOUT - MAP, COMPASS & VOICE
   ADDITIONAL FEATURES
========================================= */

/* ---------- NEW HTML ELEMENTS ---------- */

const locateMeButton = document.getElementById("locateMeButton");
const compassButton = document.getElementById("compassButton");
const voiceButton = document.getElementById("voiceButton");

const signalMapElement = document.getElementById("signalMap");

const towerSearchInput = document.getElementById("towerSearchInput");
const searchTowersButton = document.getElementById("searchTowersButton");
const towerResults = document.getElementById("towerResults");

const compassPanel = document.getElementById("compassPanel");
const compassNeedle = document.getElementById("compassNeedle");
const compassDirection = document.getElementById("compassDirection");

/* ---------- MAP SETUP ---------- */

let signalMap = null;
let userMarker = null;
let accuracyCircle = null;
let savedMapMarkers = [];

let currentLatitude = null;
let currentLongitude = null;

function initializeSignalMap() {
    if (!signalMapElement) return;

    if (typeof L === "undefined") {
        console.error("Leaflet map library was not loaded.");
        return;
    }

    if (signalMap) return;

    signalMap = L.map("signalMap").setView([9.0579, 7.4951], 12);

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19
    }).addTo(signalMap);

    signalMap.on("click", event => {
        const { lat, lng } = event.latlng;

        L.popup()
            .setLatLng(event.latlng)
            .setContent(
                `<strong>Selected location</strong><br>
                Latitude: ${lat.toFixed(5)}<br>
                Longitude: ${lng.toFixed(5)}`
            )
            .openOn(signalMap);
    });

    renderSavedMapMarkers();

    setTimeout(() => signalMap.invalidateSize(), 300);
}

/* ---------- GET CURRENT LOCATION ---------- */

function getCurrentDeviceLocation() {
    if (!navigator.geolocation) {
        alert("Your browser does not support location services.");
        return;
    }

    setStatus("Finding your location...", true);

    navigator.geolocation.getCurrentPosition(
        position => {
            currentLatitude = position.coords.latitude;
            currentLongitude = position.coords.longitude;

            const latitude = currentLatitude;
            const longitude = currentLongitude;

            initializeSignalMap();

            if (!signalMap) return;

            const positionOnMap = [latitude, longitude];

            signalMap.setView(positionOnMap, 16);

            if (userMarker) {
                signalMap.removeLayer(userMarker);
            }

            if (accuracyCircle) {
                signalMap.removeLayer(accuracyCircle);
            }

            userMarker = L.marker(positionOnMap)
                .addTo(signalMap)
                .bindPopup("<strong>Your current location</strong>")
                .openPopup();

            accuracyCircle = L.circle(positionOnMap, {
                radius: position.coords.accuracy,
                color: "#55A8FF",
                fillColor: "#55A8FF",
                fillOpacity: 0.12
            }).addTo(signalMap);

            setStatus("Location found");
        },

        error => {
            console.error("Location error:", error);

            setStatus("Location unavailable");

            alert(
                "Could not find your location. Check your location permission and internet connection."
            );
        },

        {
            enableHighAccuracy: true,
            timeout: 20000,
            maximumAge: 0
        }
    );
}

if (locateMeButton) {
    locateMeButton.addEventListener("click", function () {
        alert("Locate Me button is working!");
        getCurrentDeviceLocation();
    });
}

/* ---------- SAVED LOCATION MARKERS ---------- */

function renderSavedMapMarkers() {
    if (!signalMap) return;

    savedMapMarkers.forEach(marker => signalMap.removeLayer(marker));
    savedMapMarkers = [];

    savedLocations.forEach(location => {
        const latitude = Number(location.latitude);
        const longitude = Number(location.longitude);

        if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
            return;
        }

        const marker = L.marker([latitude, longitude])
            .addTo(signalMap)
            .bindPopup(`
                <strong>${escapeHTML(location.name || "Saved Location")}</strong>
                <br>
                ${latitude.toFixed(5)}, ${longitude.toFixed(5)}
            `);

        savedMapMarkers.push(marker);
    });
}

/* ---------- SAVED LOCATION LIST ---------- */

function renderLocations() {
    if (!locationList) return;

    if (savedLocations.length === 0) {
        locationList.innerHTML = `
            <div class="empty-state">
                <span class="empty-icon">⌖</span>
                <h3>No saved locations yet</h3>
                <p>Your saved locations will appear here.</p>
            </div>
        `;

        renderSavedMapMarkers();
        return;
    }

    locationList.innerHTML = savedLocations.map((location, index) => `
        <article class="history-entry" style="padding:15px;border-bottom:1px solid #233B63;">

            <h3>${escapeHTML(location.name || "Saved Location")}</h3>

            <p>
                Latitude: ${Number(location.latitude).toFixed(5)}
            </p>

            <p>
                Longitude: ${Number(location.longitude).toFixed(5)}
            </p>

            <p style="color:#A3B3C9;font-size:11px;">
                ${escapeHTML(location.date || "")}
            </p>

            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px;">

                <button class="secondary-button"
                    data-go-location="${index}">
                    View on Map
                </button>

                <button class="secondary-button"
                    data-delete-location="${index}">
                    Delete
                </button>

            </div>
        </article>
    `).join("");

    renderSavedMapMarkers();

    locationList.querySelectorAll("[data-go-location]").forEach(button => {
        button.addEventListener("click", () => {
            const location = savedLocations[Number(button.dataset.goLocation)];

            if (!signalMap) initializeSignalMap();
            if (!signalMap || !location) return;

            signalMap.setView(
                [Number(location.latitude), Number(location.longitude)],
                17
            );
        });
    });

    locationList.querySelectorAll("[data-delete-location]").forEach(button => {
        button.addEventListener("click", () => {
            const index = Number(button.dataset.deleteLocation);

            if (!confirm("Delete this saved location?")) return;

            savedLocations.splice(index, 1);

            saveData("signalScoutLocations", savedLocations);

            renderLocations();

            setStatus("Location deleted");
        });
    });
}

/* ---------- SAVE LOCATION WITH A NAME ---------- */

/*
   This works with your existing Save Location button.
   The original click handler obtains the coordinates.
   This additional handler adds a name to the newest saved entry.
*/

if (saveLocationButton) {
    saveLocationButton.addEventListener("click", () => {
        setTimeout(() => {
            if (!savedLocations.length) return;

            const newest = savedLocations[0];

            if (newest.name) return;

            const name = prompt(
                "Give this location a name:"
            );

            if (name && name.trim()) {
                newest.name = name.trim();

                saveData("signalScoutLocations", savedLocations);
                renderLocations();
            }
        }, 500);
    });
}

/* ---------- COMPASS ---------- */

let compassActive = false;
let deviceHeading = 0;

function updateCompassDisplay() {
    if (!compassNeedle || !compassDirection) return;

    compassNeedle.style.transform =
        `rotate(${-deviceHeading}deg)`;

    const directions = [
        "North", "North-East", "East", "South-East",
        "South", "South-West", "West", "North-West"
    ];

    const index = Math.round(deviceHeading / 45) % 8;

    compassDirection.textContent = directions[index];
}

function handleDeviceOrientation(event) {
    let heading = null;

    if (typeof event.webkitCompassHeading === "number") {
        heading = event.webkitCompassHeading;
    } else if (typeof event.alpha === "number") {
        heading = 360 - event.alpha;
    }

    if (heading === null) return;

    deviceHeading = (heading + 360) % 360;

    updateCompassDisplay();
}

async function startCompass() {
    if (!("DeviceOrientationEvent" in window)) {
        alert("Your device does not support compass readings.");
        return;
    }

    try {
        if (typeof DeviceOrientationEvent.requestPermission === "function") {
            const permission =
                await DeviceOrientationEvent.requestPermission();

            if (permission !== "granted") {
                alert("Compass permission was not granted.");
                return;
            }
        }

        if (!compassActive) {
            window.addEventListener(
                "deviceorientation",
                handleDeviceOrientation,
                true
            );

            compassActive = true;
        }

        if (compassPanel) {
            compassPanel.style.display = "block";
        }

        setStatus("Compass active");

    } catch (error) {
        console.error("Compass error:", error);
        alert("Could not start the compass on this device.");
    }
}

if (compassButton) {
    compassButton.addEventListener("click", startCompass);
}

/* ---------- VOICE ---------- */

function speakSignalScoutMessage(message) {
    if (!("speechSynthesis" in window)) {
        alert("Voice output is not supported by this browser.");
        return;
    }

    window.speechSynthesis.cancel();

    const speech = new SpeechSynthesisUtterance(message);

    speech.lang = "en-NG";
    speech.rate = 0.95;
    speech.pitch = 1;

    window.speechSynthesis.speak(speech);
}

if (voiceButton) {
    voiceButton.addEventListener("click", () => {
        if (currentLatitude === null || currentLongitude === null) {
            speakSignalScoutMessage(
                "Please find your current location first."
            );

            return;
        }

        speakSignalScoutMessage(
            `Your current coordinates are latitude ${currentLatitude.toFixed(4)} and longitude ${currentLongitude.toFixed(4)}.`
        );
    });
}

/* ---------- TOWER SEARCH ---------- */

/*
   Real tower records need a legitimate tower-data provider
   and its API access. Do not display invented tower locations.
*/

if (searchTowersButton) {
    searchTowersButton.addEventListener("click", () => {
        const query = towerSearchInput
            ? towerSearchInput.value.trim()
            : "";

        if (!query) {
            alert("Enter a network or location to search.");
            return;
        }

        if (towerResults) {
            towerResults.innerHTML = `
                <div class="empty-state">
                    <h3>Tower data source required</h3>
                    <p>
                        SignalScout needs a connected tower database
                        and API access before it can show real tower
                        locations for this search.
                    </p>
                </div>
            `;
        }

        setStatus("Tower database not connected");
    });
}

/* ---------- INITIALIZE NEW FEATURES ---------- */

initializeSignalMap();
renderLocations();

console.log("SignalScout map and navigation features loaded.");
