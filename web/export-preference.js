const key = "regex-for-humans:export-target";

export function readExportTarget() {
  try {
    return localStorage.getItem(key) ?? "";
  } catch {
    return "";
  }
}

/** @param {string} target */
export function saveExportTarget(target) {
  try {
    localStorage.setItem(key, target);
  } catch {
    // Export remains available when this browser blocks storage.
  }
}
