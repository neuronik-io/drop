#!/usr/bin/env node
// drop-upload — host a local image (or the clipboard) on drop, print its URL.
//
//   npx @neuronik/drop-upload@latest login --token drop_xxx
//   npx @neuronik/drop-upload@latest ./screenshot.png   # prints https://drop.neuronik.io/m/<id>
//   npx @neuronik/drop-upload@latest --clipboard        # macOS: the image on the clipboard
//
// The token comes from drop → Connect assistant → "Generate upload token".
// Defaults to https://drop.neuronik.io; pass --url for a self-hosted/local instance.
// Config is stored in ~/.config/drop/config.json (owner-only, 0600).

import { readFile, mkdir, chmod, open } from "node:fs/promises";
import { homedir, tmpdir } from "node:os";
import { join, basename, extname } from "node:path";
import { execFileSync } from "node:child_process";

const CONFIG_DIR = join(homedir(), ".config", "drop");
const CONFIG_PATH = join(CONFIG_DIR, "config.json");

const EXT_TYPES = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".svg": "image/svg+xml",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".ogg": "audio/ogg",
  ".pdf": "application/pdf",
  ".txt": "text/plain",
  ".csv": "text/plain",
  ".md": "text/plain",
  ".json": "application/json",
};

function fail(msg) {
  process.stderr.write(`drop-upload: ${msg}\n`);
  process.exit(1);
}

function parseFlags(args) {
  const flags = {};
  const positional = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === "--clipboard" || a === "-c") flags.clipboard = true;
    else if (a === "--json") flags.json = true;
    else if (a.startsWith("--")) flags[a.slice(2)] = args[++i];
    else positional.push(a);
  }
  return { flags, positional };
}

async function loadConfig() {
  try {
    return JSON.parse(await readFile(CONFIG_PATH, "utf8"));
  } catch {
    return null;
  }
}

const DEFAULT_URL = "https://drop.neuronik.io";

async function cmdLogin(flags) {
  const url = (flags.url || DEFAULT_URL).replace(/\/+$/, "");
  const token = flags.token || "";
  if (!token) fail("usage: drop-upload login --token <token> [--url <base-url>]");
  // The token is a credential — keep the dir/file readable by the owner only.
  await mkdir(CONFIG_DIR, { recursive: true, mode: 0o700 });
  await chmod(CONFIG_DIR, 0o700).catch(() => {}); // tighten if it pre-existed looser
  const fh = await open(CONFIG_PATH, "w", 0o600);
  try {
    await fh.writeFile(JSON.stringify({ url, token }, null, 2));
  } finally {
    await fh.close();
  }
  await chmod(CONFIG_PATH, 0o600).catch(() => {});
  process.stderr.write(`Saved credentials for ${url} to ${CONFIG_PATH}\n`);
}

// Grab the clipboard image as PNG bytes (macOS only, via osascript).
function readClipboardPng() {
  if (process.platform !== "darwin") {
    fail("--clipboard is only supported on macOS for now. Pass a file path instead.");
  }
  const out = join(tmpdir(), `drop-clip-${Date.now()}.png`);
  const script = `
    try
      set imgData to (the clipboard as «class PNGf»)
    on error
      return "NO_IMAGE"
    end try
    set fh to open for access (POSIX file ${JSON.stringify(out)}) with write permission
    set eof fh to 0
    write imgData to fh
    close access fh
    return "OK"`;
  let result;
  try {
    result = execFileSync("osascript", ["-e", script], { encoding: "utf8" }).trim();
  } catch {
    fail("could not read the clipboard.");
  }
  if (result !== "OK") fail("no image on the clipboard. Copy a screenshot first (⌘⌃⇧4).");
  return out;
}

async function cmdUpload(positional, flags) {
  const cfg = await loadConfig();
  if (!cfg?.token || !cfg?.url) fail("not logged in. Run: drop-upload login --url <base> --token <token>");

  let path, contentType, name;
  if (flags.clipboard) {
    path = readClipboardPng();
    contentType = "image/png";
    name = "clipboard.png";
  } else {
    path = positional[0];
    if (!path) fail("usage: drop-upload <file> | drop-upload --clipboard");
    contentType = EXT_TYPES[extname(path).toLowerCase()];
    if (!contentType) fail("unsupported file type. Use an image, video, audio, PDF or text file.");
    name = basename(path);
  }

  let bytes;
  try {
    bytes = await readFile(path);
  } catch {
    fail(`cannot read file: ${path}`);
  }

  const res = await fetch(`${cfg.url}/api/upload`, {
    method: "POST",
    headers: { Authorization: `Bearer ${cfg.token}`, "Content-Type": contentType, "X-Filename": name },
    body: bytes,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) fail(data.error || `upload failed (HTTP ${res.status})`);

  if (flags.json) process.stdout.write(JSON.stringify(data) + "\n");
  else process.stdout.write(data.url + "\n");
}

const { flags, positional } = parseFlags(process.argv.slice(2));
const cmd = positional[0] === "login" ? "login" : "upload";
if (cmd === "login") await cmdLogin(flags);
else await cmdUpload(cmd === "upload" && positional[0] === "upload" ? positional.slice(1) : positional, flags);
