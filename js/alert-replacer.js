/** @format */

// 1. HIJACK ALERT
window.alert = function (message) {
  Swal.fire({
    title: message,

    // title: window.location.hostname + " says",
    // html: message,
    icon: "info",
    confirmButtonText: "OK",
    confirmButtonColor: "#3085d6",
    background: "#1e1e1e",
    color: "#fff",
  });
};

// 2. HIJACK CONFIRM
window.confirm = function (message, callback) {
  Swal.fire({
    title: "Are you sure?",
    html: message,
    icon: "warning",
    showCancelButton: true,
    confirmButtonColor: "#3085d6",
    cancelButtonColor: "#d33",
    confirmButtonText: "Yes",
    cancelButtonText: "Cancel",
    background: "#1e1e1e",
    color: "#fff",
  }).then((result) => {
    // Because Swal doesn't block code execution, you must use a callback or promise
    if (callback) callback(result.isConfirmed);
  });
  return false; // Prevents traditional blocking behavior
};

// 3. HIJACK PROMPT
window.prompt = function (message, defaultValue = "", callback) {
  Swal.fire({
    title: message,
    input: "text",
    inputValue: defaultValue,
    showCancelButton: true,
    confirmButtonColor: "#3085d6",
    cancelButtonColor: "#d33",
    background: "#1e1e1e",
    color: "#fff",
  }).then((result) => {
    if (callback) {
      // Passes the typed text if confirmed, or null if cancelled
      callback(result.isConfirmed ? result.value : null);
    }
  });
};
