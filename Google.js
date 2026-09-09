/**
 * 🛰️ ENTERPRISE GATEWAY SYSTEM (Google Apps Script: Web App API)
 * Handles secure authentication, task filtering, verification uploading, and check-ins.
 *
 * NOTE: This is a Google Apps Script project, deployed separately from the
 * web app (not part of the static bundle in page/, css/, js/). It lives here
 * for version control / reference only — deploy via the Apps Script editor
 * or clasp, not via the Vercel/GitHub Pages pipeline.
 *
 * MIGRATION NOTE: This file is slated to be replaced by Supabase. Keep the
 * response shapes ({success, message, user, tasks, ...}) stable so the
 * Vercel API layer (api/*.js) and frontend don't need changes when that
 * swap happens.
 *
 * @format
 */

// Target folder ID in Google Drive where work proof uploads will be organized
const DRIVE_FOLDER_ID = "1bIXyQq2moZPW09BU57uhdi9hGK9Mj9bq";

// Sheet is looked up case-insensitively via getUsersSheet() below, so this
// name only needs to match one of the tab-name variants tried there.
const USERS_SHEET_NAMES = ["Users", "users", "USERS"];

function doPost(e) {
  let requestData;
  try {
    requestData = JSON.parse(e.postData.contents);
  } catch (err) {
    return convertToOutput({
      success: false,
      message: "Invalid payload formatting.",
    });
  }

  const action = requestData.action;

  // Route incoming request vectors cleanly
  if (action === "checkSession") {
    return handleCheckSession(requestData.userId);
  } else if (action === "login") {
    return handleLogin(requestData.userId, requestData.pin);
  } else if (action === "logout") {
    return handleLogout(requestData.userId);
  } else if (action === "uploadProof") {
    return handleUploadProof(requestData);
  } else if (action === "checkInOrOut") {
    return handleAttendance(requestData);
  }

  // NOTE: "fetchTasks" intentionally has no handler here. Task fetching is
  // handled entirely by api/tasks.js on the Vercel side (reads the Tasks
  // sheet's published CSV). Keeping only one implementation avoids the two
  // task-matching logics drifting apart, as they had before this cleanup.

  return convertToOutput({
    success: false,
    message: "Action vector unrecognized.",
  });
}

/**
 * Finds the Users sheet regardless of tab-name casing.
 */
function getUsersSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  for (let i = 0; i < USERS_SHEET_NAMES.length; i++) {
    const sheet = ss.getSheetByName(USERS_SHEET_NAMES[i]);
    if (sheet) return sheet;
  }
  return null;
}

/**
 * 🔑 Authenticate users and set the Login checkbox (Column E / 5th Column) to TRUE
 */
function handleLogin(userId, pin) {
  const sheet = getUsersSheet();

  if (!sheet)
    return convertToOutput({ success: false, message: "Users sheet missing." });

  // Fetch all values from sheet
  const data = sheet.getDataRange().getValues();

  const targetUserId = String(userId || "")
    .trim()
    .toLowerCase();
  const targetPin = String(pin || "").trim();

  // Loop through rows (i = 1 skips header row)
  for (let i = 1; i < data.length; i++) {
    const rowUserId = String(data[i][0] || "")
      .trim()
      .toLowerCase();
    const rowPin = String(data[i][1] || "").trim();

    // Skip empty User ID rows
    if (!rowUserId) continue;

    // Case-insensitive match on UserID and exact match on PIN
    if (rowUserId === targetUserId && rowPin === targetPin) {
      const rowIndex = i + 1; // Google Sheets row numbers start at 1

      // 🟢 Force write TRUE directly into Column E (5th Column)
      const targetCell = sheet.getRange(rowIndex, 5);
      targetCell.setValue(true);

      // Force immediate engine write-through
      SpreadsheetApp.flush();

      return convertToOutput({
        success: true,
        user: {
          id: data[i][0],
          name: data[i][2],
          bypass: Boolean(data[i][3]), // Column D (Bypass)
          loginStatus: true,
        },
      });
    }
  }

  return convertToOutput({ success: false, message: "Invalid credentials." });
}

/**
 * 🚪 Clears the Login checkbox (Column E) so server-side session state
 * actually reflects logout. Previously there was no handler for this action
 * at all, so the checkbox stayed TRUE forever after a client-side logout.
 */
function handleLogout(userId) {
  const sheet = getUsersSheet();

  if (!sheet)
    return convertToOutput({ success: false, message: "Users sheet missing." });

  const data = sheet.getDataRange().getValues();
  const targetUserId = String(userId || "")
    .trim()
    .toLowerCase();

  if (!targetUserId) {
    return convertToOutput({ success: false, message: "User ID missing." });
  }

  for (let i = 1; i < data.length; i++) {
    const rowUserId = String(data[i][0] || "")
      .trim()
      .toLowerCase();

    if (rowUserId === targetUserId) {
      const rowIndex = i + 1;
      sheet.getRange(rowIndex, 5).setValue(false);
      SpreadsheetApp.flush();
      return convertToOutput({ success: true, message: "Logged out." });
    }
  }

  return convertToOutput({ success: false, message: "User not found." });
}

/**
 * 🔍 Validates if the user's Login checkbox (Column E) is still checked
 * and returns user details so the app can restore state on page reload.
 */
function handleCheckSession(userId) {
  const sheet = getUsersSheet();

  if (!sheet) return convertToOutput({ isLoggedIn: false });

  const data = sheet.getDataRange().getValues();
  const targetUserId = String(userId || "")
    .trim()
    .toLowerCase();

  for (let i = 0; i < data.length; i++) {
    if (i === 0) continue; // skip header
    const rowUserId = String(data[i][0] || "")
      .trim()
      .toLowerCase();

    if (rowUserId === targetUserId) {
      // Column E (Index 4) contains the Login status boolean
      const isLoginChecked = Boolean(data[i][4]);

      return convertToOutput({
        isLoggedIn: isLoginChecked,
        user: {
          id: data[i][0], // Column A (User ID)
          name: data[i][2], // Column C (Name)
          bypass: Boolean(data[i][3]), // Column D (Bypass)
          loginStatus: isLoginChecked,
        },
      });
    }
  }

  return convertToOutput({ isLoggedIn: false });
}

/**
 * 📤 Processes image/video proof uploads and automatically names files based on client configurations
 */
function handleUploadProof(data) {
  try {
    const parentFolder = DriveApp.getFolderById(DRIVE_FOLDER_ID);

    let fileUrl = "No File Attached";

    if (data.fileData && data.fileData.includes(",")) {
      // Decode base64 asset streams passed from mobile container viewport
      const contentType = data.fileData.match(/data:(.*);base64,/)[1];
      const base64Data = data.fileData.split(",")[1];
      const blob = Utilities.newBlob(
        Utilities.base64Decode(base64Data),
        contentType,
      );

      // Naming pattern schema match: [Client Name]_[Timestamp].[extension]
      const fileExt = contentType.split("/")[1] || "jpeg";
      const generatedFileName = `${data.clientName.replace(/\s+/g, "_")}_${Date.now()}.${fileExt}`;
      blob.setName(generatedFileName);

      const uploadedFile = parentFolder.createFile(blob);
      uploadedFile.setSharing(
        DriveApp.Access.ANYONE_WITH_LINK,
        DriveApp.Permission.VIEW,
      );
      fileUrl = uploadedFile.getUrl();

      // Generate explicit sidecar metadata log file pairing inside the exact same directory
      const metaFileName = `${generatedFileName}_details.txt`;
      const metaContent = `Uploader: ${data.userName}\nClient: ${data.clientName}\nNotes: ${data.employeeNotes}\nTimestamp: ${new Date().toISOString()}`;
      parentFolder.createFile(metaFileName, metaContent);
    }

    // Append history directly to your logging sheet tab
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const logSheet =
      ss.getSheetByName("ProofLogs") || ss.insertSheet("ProofLogs");
    if (logSheet.getLastRow() === 0) {
      logSheet.appendRow([
        "Timestamp",
        "User",
        "Client Name",
        "Notes",
        "File Link",
      ]);
    }
    logSheet.appendRow([
      new Date(),
      data.userName,
      data.clientName,
      data.employeeNotes,
      fileUrl,
    ]);

    return convertToOutput({
      success: true,
      fileUrl: fileUrl,
      message: "Proof uploaded successfully.",
    });
  } catch (error) {
    return convertToOutput({
      success: false,
      message: "Upload operation failure: " + error.toString(),
    });
  }
}

/**
 * ⏳ Appends validation data matrix structures into attendance logs
 * Fixes single-row date matching using getDisplayValues() and enforces GMT+7 rules.
 */
function handleAttendance(data) {
  try {
    const userName = String(data.userName || "").trim();
    if (!userName) {
      return convertToOutput({
        success: false,
        message: "User identity missing from payload.",
      });
    }

    // 🔒 RATE LIMITING: Enforce a 10-second minimum gap between requests per user
    const scriptProps = PropertiesService.getScriptProperties();
    const rateLimitKey = "LAST_ATTENDANCE_" + userName.toUpperCase();
    const lastTimestamp = scriptProps.getProperty(rateLimitKey);
    const nowTimestamp = Date.now();

    if (lastTimestamp && nowTimestamp - parseInt(lastTimestamp, 10) < 10000) {
      const remainingSecs = Math.ceil(
        (10000 - (nowTimestamp - parseInt(lastTimestamp, 10))) / 1000,
      );
      return convertToOutput({
        success: false,
        message: `Rate limit active. Please wait ${remainingSecs} second(s) before retrying.`,
      });
    }

    // Update rate-limit lock
    scriptProps.setProperty(rateLimitKey, nowTimestamp.toString());

    // 🕒 Calculate current Date & Time in GMT+7
    const todayGMT7Str = Utilities.formatDate(
      new Date(),
      "GMT+7",
      "dd/MM/yyyy",
    );
    const timeGMT7Str = Utilities.formatDate(
      new Date(),
      "GMT+7",
      "hh:mm a", // Formats cleanly like "12:05 AM" to match your sheet
    );

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet =
      ss.getSheetByName("Absence") ||
      ss.getSheetByName("AttendanceLogs") ||
      ss.insertSheet("Absence");

    // Initialize headers if empty (Column A: Name, B: Date, C: In Time, D: Out Time)
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(["Name", "Date", "IN-time", "OUT-time"]);
    }

    // 🔑 FIX: Use getDisplayValues() so dates are returned as visible strings ("04/08/2026")
    const rows = sheet.getDataRange().getDisplayValues();
    let existingRowIndex = -1;
    let existingInTime = "";
    let existingOutTime = "";

    // 🔍 Scan backward for matching User Name and Today's Date
    for (let i = rows.length - 1; i >= 1; i--) {
      const rowName = String(rows[i][0]).trim();
      const rowDate = String(rows[i][1]).trim();

      if (
        rowName.toLowerCase() === userName.toLowerCase() &&
        rowDate === todayGMT7Str
      ) {
        existingRowIndex = i + 1; // Google Sheets row (1-indexed)
        existingInTime = String(rows[i][2] || "").trim();
        existingOutTime = String(rows[i][3] || "").trim();
        break;
      }
    }

    // 🚦 Execute Rules
    if (data.type === "in") {
      // Rule: Already checked in today
      if (existingRowIndex !== -1 && existingInTime !== "") {
        return convertToOutput({
          success: false,
          message: "You're already checked in today.",
        });
      }

      if (existingRowIndex !== -1) {
        sheet.getRange(existingRowIndex, 3).setValue(timeGMT7Str);
      } else {
        sheet.appendRow([userName, todayGMT7Str, timeGMT7Str, ""]);
      }

      return convertToOutput({
        success: true,
        message: `Check-in recorded at ${timeGMT7Str} ✅`,
      });
    } else if (data.type === "out") {
      // Rule: Trying to check out without checking in first
      if (existingRowIndex === -1 || existingInTime === "") {
        return convertToOutput({
          success: false,
          message: "You must check in first before checking out.",
        });
      }

      // Rule: Already checked out today
      if (existingOutTime !== "") {
        return convertToOutput({
          success: false,
          message: "You already checked out today.",
        });
      }

      // 🎯 Updates Column D (Out Time) on the SAME row as Check-In!
      sheet.getRange(existingRowIndex, 4).setValue(timeGMT7Str);

      return convertToOutput({
        success: true,
        message: `Check-out recorded at ${timeGMT7Str} ✅`,
      });
    }

    return convertToOutput({
      success: false,
      message: "Unrecognized attendance type specified.",
    });
  } catch (error) {
    return convertToOutput({
      success: false,
      message: "Logging engine error: " + error.toString(),
    });
  }
}

/**
 * Automatically unchecks the Bypass checkbox after a given duration.
 *
 * FIX: previously checked `sheet.getName() !== "USERS"` (all-caps) while
 * every other handler in this file looks the sheet up as "Users"/"users".
 * That mismatch meant this trigger never fired on a normally-named tab.
 * Now it checks against the same USERS_SHEET_NAMES list used elsewhere.
 */
function onEdit(e) {
  const sheet = e.range.getSheet();

  if (USERS_SHEET_NAMES.indexOf(sheet.getName()) === -1) return;

  const col = e.range.getColumn();
  const row = e.range.getRow();

  // Assuming 'Bypass' is column D or column 4 (adjust if needed)
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  const bypassColIndex = headers.indexOf("Bypass") + 1;

  if (col === bypassColIndex && row > 1) {
    const isChecked = e.value === "TRUE";

    if (isChecked) {
      // Get duration (default 1 min = 60000ms)
      const durationMs = 60000;

      // Create a timed execution to uncheck the cell
      ScriptApp.newTrigger("autoResetBypass")
        .timeBased()
        .after(durationMs)
        .create();

      // Store cell coordinate + sheet name in ScriptProperties so the
      // trigger knows which cell (on which tab) to uncheck.
      PropertiesService.getScriptProperties().setProperty("RESET_ROW", row);
      PropertiesService.getScriptProperties().setProperty(
        "RESET_COL",
        bypassColIndex,
      );
      PropertiesService.getScriptProperties().setProperty(
        "RESET_SHEET",
        sheet.getName(),
      );
    }
  }
}

/**
 * Triggered function that clears the bypass checkbox.
 */
function autoResetBypass() {
  const props = PropertiesService.getScriptProperties();
  const row = props.getProperty("RESET_ROW");
  const col = props.getProperty("RESET_COL");
  const sheetName = props.getProperty("RESET_SHEET");

  if (row && col && sheetName) {
    const sheet =
      SpreadsheetApp.getActiveSpreadsheet().getSheetByName(sheetName);
    if (sheet) {
      sheet.getRange(parseInt(row, 10), parseInt(col, 10)).setValue(false);
    }
  }

  // Clean up all existing autoResetBypass triggers
  const triggers = ScriptApp.getProjectTriggers();
  for (let i = 0; i < triggers.length; i++) {
    if (triggers[i].getHandlerFunction() === "autoResetBypass") {
      ScriptApp.deleteTrigger(triggers[i]);
    }
  }
}

/**
 * 🛠️ Utility system output constructor formatting execution payloads to bypass CORS bounds safely
 */
function convertToOutput(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON,
  );
}

// Global fallback handler routing framework checks
function doGet(e) {
  return ContentService.createTextOutput(
    "System Active. Serverless API Endpoint is online.",
  );
}
