// CodePlace.js: where in your code something happened. Used by the logs (Log.js).
//
//   getCodePlaces(new Error())
//     -> ["changeData (src/data/AppData.js:68)", "onDoneTap (src/components/SetRow.jsx:71)"]
//        the first one is where it happened; each one was called by the next
//
// error.stack has places too, but in the files that the browser runs, which are not the
// ones you write: the published app has them all in one. The source map, which Vite
// makes next to it, says where each part came from:
//
//   assets/index-BIkb2OxC.js:1:48211 -> source map -> src/components/SetRow.jsx:71
//
// Two libraries do the work: error-stack-parser-es reads the stack (each browser writes
// it in its own way) and trace-mapping reads the source map.

import { originalPositionFor, TraceMap } from "@jridgewell/trace-mapping";
import { parse } from "error-stack-parser-es/lite";

// Your code: src/ with F5, and assets/index-... in the published app (vite.config.js).
// The code of the libraries is left out.
const own_file = /\/src\/|\/assets\/index-/;

const source_maps = new Map(); // address of a file -> its source map, read only once

export async function getCodePlaces(error) {
  if (!error?.stack) return []; // not a real error: anything can be thrown, even a text
  const frames = parse(error, { allowEmpty: true });
  const own_frames = frames.filter((frame) => own_file.test(frame.file));
  const places = await Promise.all(own_frames.map(getPlace));
  return places.filter((place) => place !== null);
}

async function getPlace({ file, line, col, function: function_name }) {
  if (!source_maps.has(file)) source_maps.set(file, readSourceMap(file));
  const source_map = await source_maps.get(file);
  if (!source_map) return null;
  const place = originalPositionFor(source_map, { line, column: col - 1 });
  if (!place.source) return null;
  const file_path = new URL(place.source).pathname.slice(1); // without the first "/"
  const file_line = `${file_path}:${place.line}`;
  // Firefox gives names like "App/</timer<" to the functions that have none
  const has_name = function_name && !function_name.includes("<");
  return has_name ? `${function_name} (${file_line})` : file_line;
}

// The last line of a file says where its source map is. null = it could not be read.
async function readSourceMap(file) {
  try {
    const code = await (await fetch(file)).text();
    const map_address = new URL(code.split("//# sourceMappingURL=").at(-1).trim(), file);
    return new TraceMap(await (await fetch(map_address)).json(), file);
  } catch {
    return null;
  }
}
