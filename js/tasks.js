/**
 * 📋 WORKFLOW TASK MANAGEMENT ENGINE
 *
 * @format
 */

const TASKS_CACHE_KEY = "tasks_cache";
const TASKS_CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

function loadCachedTasks() {
  try {
    const raw = sessionStorage.getItem(TASKS_CACHE_KEY);
    if (!raw) return null;
    const { tasks, cachedAt } = JSON.parse(raw);
    if (!Array.isArray(tasks) || Date.now() - cachedAt > TASKS_CACHE_TTL_MS) {
      sessionStorage.removeItem(TASKS_CACHE_KEY);
      return null;
    }
    return tasks;
  } catch (e) {
    return null;
  }
}

function saveCachedTasks(tasks) {
  try {
    sessionStorage.setItem(
      TASKS_CACHE_KEY,
      JSON.stringify({ tasks, cachedAt: Date.now() }),
    );
  } catch (e) {
    /* sessionStorage full or unavailable: skip caching */
  }
}

async function refreshTasks() {
  try {
    const storedSession = localStorage.getItem("enterprise_session");
    if (!storedSession || !state.user) return;

    // Securely pull tasks using an identity-bound POST payload
    const response = await fetch(
      `${window.APP_CONFIG.vercelGatewayUrl}/api/tasks`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userName: state.user.name,
          userTeam: state.user.team || state.user.Team || "",
        }),
      },
    );

    if (!response.ok) throw new Error("Task collection gateway error.");
    const result = await response.json();
    state.tasks = result.tasks || [];
    saveCachedTasks(state.tasks);
  } catch (e) {
    console.error("Task synchronization pipeline failed:", e);
    state.tasks = [];
  }
}

function createTasksComponent() {
  const container = document.createElement("div");
  container.className = "content-stack";

  // Guard: render an empty state instead of throwing if this is ever
  // called before state.user is populated (e.g. race during session restore).
  if (!state.user) {
    const noUserMsg = document.createElement("div");
    noUserMsg.className = "empty-state";
    noUserMsg.textContent = "Session not ready yet — please wait...";
    container.appendChild(noUserMsg);
    return container;
  }

  const activeTasks = state.tasks.filter((task) => {
    const doneVal = (task["Done"] || task["done"] || "").trim().toLowerCase();
    return doneVal !== "true" && doneVal !== "yes" && doneVal !== "checked";
  });

  if (activeTasks.length === 0) {
    const noTasksMsg = document.createElement("div");
    noTasksMsg.className = "empty-state";
    noTasksMsg.textContent = "No current tasks assigned to your scope.";
    container.appendChild(noTasksMsg);
    return container;
  }

  const fragment = document.createDocumentFragment();
  const lowercaseUserName = state.user.name.toLowerCase();

  activeTasks.forEach((task, index) => {
    const card = document.createElement("div");
    card.className = "task-card";
    const taskKey = `${task["Client Name"] || "Client"}_${index}`;

    if (state.collapsedTasks[taskKey] === undefined) {
      state.collapsedTasks[taskKey] = false;
    }
    const isCollapsed = state.collapsedTasks[taskKey];

    // 🔍 Parse dynamic card-level team assignment
    let teamString = "";
    const rawTeam = task["Team"] || task["team"] || "";
    if (rawTeam) {
      const totalTeamList = rawTeam.split(",").map((name) => name.trim());
      const otherMembers = totalTeamList.filter(
        (name) => name.toLowerCase() !== lowercaseUserName,
      );
      if (otherMembers.length > 0) {
        teamString = otherMembers.join(" · ");
      }
    }

    const dateValue = task["Date"] || task["date"] || "";
    const hoursValue = task["Hours"] || task["hours"] || "";
    const noteTitle = hoursValue ? `⚠️ ${hoursValue}` : "⚠️ IMPORTANT NOTE";
    const noteContent = task["Note"] || "No explicit warnings attached.";

    const cardHeader = document.createElement("div");
    cardHeader.className = "task-header-row";

    const titleArea = document.createElement("div");
    titleArea.className = "task-title-area";

    const titleRow = document.createElement("div");
    titleRow.className = "task-inline-row";

    const leftColumn = document.createElement("div");
    leftColumn.className = "task-header-primary";

    const clientName = document.createElement("span");
    clientName.className = "task-client";
    clientName.innerHTML = `<span aria-hidden="true">🏠</span> ${task["Client Name"] || "N/A"}`;
    leftColumn.appendChild(clientName);

    const taskName = document.createElement("span");
    taskName.className = "task-subtitle";
    taskName.innerHTML = `<span aria-hidden="true">🎯</span> ${task["Task"] || "N/A"}`;
    leftColumn.appendChild(taskName);

    const rightColumn = document.createElement("div");
    rightColumn.className = "task-header-secondary";

    if (teamString) {
      const teamLine = document.createElement("span");
      teamLine.className = "task-chip";
      teamLine.textContent = `# ${teamString}`;
      rightColumn.appendChild(teamLine);
    }

    if (dateValue) {
      const dateLine = document.createElement("span");
      dateLine.className = "task-meta";
      dateLine.innerHTML = `<span aria-hidden="true">📅</span> ${dateValue}`;
      rightColumn.appendChild(dateLine);
    }

    const collapseIndicator = document.createElement("span");
    collapseIndicator.className = "task-toggle-indicator";
    collapseIndicator.setAttribute("aria-hidden", "true");
    collapseIndicator.textContent = isCollapsed ? "▸" : "▾";

    titleRow.appendChild(leftColumn);
    titleRow.appendChild(rightColumn);
    titleArea.appendChild(titleRow);
    cardHeader.appendChild(titleArea);
    cardHeader.appendChild(collapseIndicator);

    // Accessibility: make the collapsible header behave like a real control
    cardHeader.setAttribute("role", "button");
    cardHeader.setAttribute("tabindex", "0");
    cardHeader.setAttribute("aria-expanded", String(!isCollapsed));

    if (isCollapsed) {
      card.classList.add("is-collapsed");
    }

    const toggleCollapse = () => {
      state.collapsedTasks[taskKey] = !state.collapsedTasks[taskKey];
      localStorage.setItem(
        `collapsed_tasks_${state.user.name}`,
        JSON.stringify(state.collapsedTasks),
      );
      // Toggle only this card in the DOM — no full re-render, no input loss.
      const nextCollapsed = state.collapsedTasks[taskKey];
      card.classList.toggle("is-collapsed", nextCollapsed);
      if (cardBody) cardBody.style.display = nextCollapsed ? "none" : "block";
      collapseIndicator.textContent = nextCollapsed ? "▸" : "▾";
      cardHeader.setAttribute("aria-expanded", String(!nextCollapsed));
    };

    cardHeader.onclick = toggleCollapse;
    cardHeader.onkeydown = (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        toggleCollapse();
      }
    };

    card.appendChild(cardHeader);

    const contactUrl = normalizeUrl(task["Client Contact Person"]);
    const locationUrl = normalizeUrl(task["Location"]);

    const cardBody = document.createElement("div");
    cardBody.className = "task-body-content";
    cardBody.style.display = isCollapsed ? "none" : "block";

    const noteContainer = document.createElement("div");
    noteContainer.className = "important-note-container";

    const noteTitleNode = document.createElement("div");
    noteTitleNode.className = "note-title";
    noteTitleNode.textContent = noteTitle;

    const noteContentNode = document.createElement("div");
    noteContentNode.className = "note-content";
    noteContentNode.textContent = noteContent;

    noteContainer.appendChild(noteTitleNode);
    noteContainer.appendChild(noteContentNode);

    const linkRow = document.createElement("div");
    linkRow.className = "form-grid";

    const contactLink = document.createElement("a");
    contactLink.href = contactUrl;
    contactLink.target = "_blank";
    contactLink.rel = "noreferrer";
    contactLink.className = "action-btn";
    contactLink.innerHTML = `<span aria-hidden="true">📞</span> Contact`;

    const locationLink = document.createElement("a");
    locationLink.href = locationUrl;
    locationLink.target = "_blank";
    locationLink.rel = "noreferrer";
    locationLink.className = "action-btn secondary";
    locationLink.innerHTML = `<span aria-hidden="true">📍</span> Location`;

    linkRow.appendChild(contactLink);
    linkRow.appendChild(locationLink);

    const proofStack = document.createElement("div");
    proofStack.className = "form-stack";

    const proofLabel = document.createElement("label");
    proofLabel.className = "field-label";
    proofLabel.textContent = `Upload Verification (Max: ${task["MaxPhotos"] || 1})`;

    const fileInput = document.createElement("input");
    fileInput.className = "field-input";
    fileInput.type = "file";
    fileInput.accept = "image/*,video/*";

    const noteInput = document.createElement("textarea");
    noteInput.className = "field-textarea";
    noteInput.placeholder =
      "Write completion parameters or validation remarks here...";

    const uploadButton = document.createElement("button");
    uploadButton.className = "action-btn";
    uploadButton.type = "button";
    uploadButton.textContent = "Submit Verification";

    proofStack.appendChild(proofLabel);
    proofStack.appendChild(fileInput);
    proofStack.appendChild(noteInput);
    proofStack.appendChild(uploadButton);

    cardBody.appendChild(noteContainer);
    cardBody.appendChild(linkRow);
    cardBody.appendChild(proofStack);

    card.appendChild(cardBody);
    uploadButton.onclick = () => {
      uploadWorkProof({
        clientName: task["Client Name"],
        fileInput,
        noteInput,
        uploadButton,
      });
    };

    fragment.appendChild(card);
  });

  container.appendChild(fragment);

  return container;
}

async function uploadWorkProof({
  clientName,
  fileInput,
  noteInput,
  uploadButton,
}) {
  const notes = noteInput.value.trim();

  if (!fileInput || !fileInput.files[0]) {
    alert("Please attach a file before submitting.");
    return;
  }

  const file = fileInput.files[0];
  const reader = new FileReader();
  uploadButton.disabled = true;
  const originalLabel = uploadButton.textContent;
  uploadButton.textContent = "Uploading...";

  reader.onloadend = async () => {
    try {
      const payload = {
        action: "uploadProof",
        userName: state.user.name,
        clientName: clientName,
        employeeNotes: notes,
        fileData: reader.result,
      };

      const response = await fetch(
        `${window.APP_CONFIG.vercelGatewayUrl}/api/upload`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );

      const result = await response.json().catch(() => null);

      if (response.ok && result && result.success !== false) {
        alert(
          "Upload Successful ✅\n\nYour proof of work has been securely transmitted to the server.",
        );
        noteInput.value = "";
        fileInput.value = "";
      } else {
        alert(
          `⚠️ Upload rejected: ${result?.message || "Please try again."}`,
        );
      }
    } catch (err) {
      console.error(err);
      alert("Network routing sync fault. Please check your connection and try again.");
    } finally {
      uploadButton.disabled = false;
      uploadButton.textContent = originalLabel;
    }
  };
  reader.onerror = () => {
    alert("Could not read the selected file. Please try a different file.");
    uploadButton.disabled = false;
    uploadButton.textContent = originalLabel;
  };
  reader.readAsDataURL(file);
}
