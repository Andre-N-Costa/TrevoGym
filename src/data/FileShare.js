// FileShare.js: saves files of the app outside of it.
//
//   iPhone                 share sheet -> "Save to Files" (or send them to yourself)
//   Android and computer   share sheet, or the downloads if it cannot share them
//
// Gives back what happened: "shared", "closed" (you closed the share sheet)
// or "downloaded".

import { writeWarning } from "../logs/Log.js";

export async function saveFiles(files) {
  if (navigator.canShare?.({ files })) {
    try {
      await navigator.share({ files });
      return "shared";
    } catch (share_error) {
      if (share_error.name === "AbortError") return "closed";
      // Any other error: this phone does not share these files, so they are downloaded
      writeWarning("files: not shared", { reason: String(share_error) });
    }
  }
  files.forEach(downloadFile);
  return "downloaded";
}

function downloadFile(file) {
  const file_url = URL.createObjectURL(file);
  const download_link = document.createElement("a");
  download_link.href = file_url;
  download_link.download = file.name;
  download_link.click();
  URL.revokeObjectURL(file_url);
}
