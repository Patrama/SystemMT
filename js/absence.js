/**
 * ⏳ GEOGRAPHIC BOUND ATTENDANCE MONITOR
 *
 * @format
 */

function createAbsenceComponent() {
  const card = document.createElement("div");
  card.className = "task-card page-card attendance-card";

  const isBypassed = isBypassActive();

  card.innerHTML = `
    <div class="section-header section-header--center">
      <h2 class="page-title">Online Check-In System</h2>
    </div>
    <p id="geo-status" class="status-text" role="status" aria-live="polite">Verifying location...</p>
    ${isBypassed ? '<span class="badge badge--success" style="display: block; text-align: center; margin-bottom: 10px;">⚡ Bypass Active</span>' : ""}
    <div class="form-stack" style="margin-top: 20px;">
      <button id="btn-checkin" class="action-btn" type="button" style="background: linear-gradient(135deg, var(--success), var(--accent-secondary));" disabled>Check In</button>
      <button id="btn-checkout" class="action-btn secondary" type="button" disabled>Check Out</button>
    </div>
  `;

  const btnIn = card.querySelector("#btn-checkin");
  const btnOut = card.querySelector("#btn-checkout");
  const statusText = card.querySelector("#geo-status");

  // 🚀 INITIAL VERIFICATION ON PAGE LOAD
  if (isBypassed) {
    statusText.innerText = "Location Bypass 🔓 Active";
    statusText.style.color = "var(--success)";
    btnIn.disabled = false;
    btnOut.disabled = false;
  } else if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const distance = calculateHaversineDistance(
          pos.coords.latitude,
          pos.coords.longitude,
          window.APP_CONFIG.officeLocation.latitude,
          window.APP_CONFIG.officeLocation.longitude,
        );

        if (distance <= window.APP_CONFIG.officeLocation.radiusMeters) {
          statusText.innerText = "Authorized ✅ Inside Office Perimeter.";
          statusText.style.color = "var(--success)";
          btnIn.disabled = false;
          btnOut.disabled = false;
        } else {
          statusText.innerText = `Denied ❌ Distance: ${distance.toFixed(1)}m from office`;
          statusText.style.color = "var(--warning)";
          btnIn.disabled = true;
          btnOut.disabled = true;
        }
      },
      (err) => {
        statusText.innerText =
          "Could not verify location. Please enable location services and reload.";
        statusText.style.color = "var(--warning)";
        btnIn.disabled = true;
        btnOut.disabled = true;
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 60000,
      },
    );
  } else {
    statusText.innerText =
      "Geolocation is not supported on this device/browser.";
  }

  // 🔐 ATTACH GUARDED CLICK HANDLERS
  btnIn.onclick = () => {
    validateLocationAndProceed((coords) => {
      submitAttendance("in", coords);
    });
  };

  btnOut.onclick = () => {
    validateLocationAndProceed((coords) => {
      submitAttendance("out", coords);
    });
  };

  return card;
}

/**
 * 📍 Geolocation Guard
 * Validates location permissions against user bypass state before executing attendance actions.
 */
function validateLocationAndProceed(onSuccess, onError) {
  const userHasBypass = isBypassActive();

  // 1. Browser doesn't support Geolocation
  if (!navigator.geolocation) {
    if (userHasBypass) {
      console.warn("Geolocation unsupported, but bypass mode is active.");
      return onSuccess(null);
    }
    alert("❌ Geolocation is not supported by your browser.");
    if (onError) onError("unsupported");
    return;
  }

  // 2. Request current position
  navigator.geolocation.getCurrentPosition(
    (position) => {
      onSuccess({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      });
    },
    (error) => {
      if (userHasBypass) {
        console.warn(
          "Ignoring location permission, user is under active Bypass.",
        );
        onSuccess(null);
      } else {
        alert("🔒 Location access denied. Please enable location services.");
        if (onError) onError("denied");
      }
    },
    { enableHighAccuracy: true, timeout: 8000 },
  );
}

async function submitAttendance(type, coords = null) {
  const btnIn = document.querySelector("#btn-checkin");
  const btnOut = document.querySelector("#btn-checkout");
  const statusText = document.querySelector("#geo-status");

  // 1. Instantly lock controls to prevent duplicate clicks (Debounce)
  if (btnIn) btnIn.disabled = true;
  if (btnOut) btnOut.disabled = true;

  if (statusText) {
    statusText.innerText = "⏳ Processing...";
    statusText.style.color = "var(--accent-secondary)";
  }

  const now = new Date();
  const day = String(now.getDate()).padStart(2, "0");
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const formattedDate = `${day} / ${month}`;
  const formattedTime = now.toLocaleTimeString("en-GB");

  try {
    const payload = {
      action: "checkInOrOut",
      type: type,
      userName: state.user.name,
      date: formattedDate,
      time: formattedTime,
      coordinates: coords,
    };

    const response = await fetch(
      `${window.APP_CONFIG.vercelGatewayUrl}/api/absence`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      },
    );

    const result = await response.json();

    if (response.ok && result.success) {
      alert(
        `<span style="color: #eee; font-size: 1.05em;">
        <strong style="color: #fd0; font-size: 1.05em; font-weight: bold; letter-spacing: 1px;">CHECK-${type.toUpperCase()} ✅</strong><br>
        <strong style="color: #fff; letter-spacing: 1px;">${state.user.name.toUpperCase()}</strong> recorded at<br>
        <b style="color: #3498db; letter-spacing: 1px;">${formattedTime}</b> on ${formattedDate}.
        </span>`,
      );
      if (statusText) {
        statusText.innerText = "✅ Attendance recorded.";
        statusText.style.color = "var(--success)";
      }
    } else {
      alert(`⚠️ Request rejected\n${result.message || "Please try again."}`);
      if (statusText) {
        statusText.innerText = `❌ ${result.message || "Attendance could not be recorded."}`;
        statusText.style.color = "var(--warning)";
      }
    }
  } catch (err) {
    console.error(err);
    alert("Connection failed. Please try again.");
    if (statusText) {
      statusText.innerText = "❌ Connection failed. Try again.";
      statusText.style.color = "var(--warning)";
    }
  } finally {
    // 2. Cooldown timer: re-enable buttons after 5 seconds
    setTimeout(() => {
      if (btnIn) btnIn.disabled = false;
      if (btnOut) btnOut.disabled = false;
    }, 5000);
  }
}
