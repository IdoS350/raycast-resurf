import { getPreferenceValues } from "@raycast/api";
import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

const DEFAULT_CLI_PATH = "/Applications/Resurf.app/Contents/Helpers/resurf";

function prefs() {
  return getPreferenceValues<Preferences>();
}

// ---------- resurf:// links ----------

export interface NewCapture {
  url?: string;
  content?: string;
  title?: string;
  tags?: string[];
  spaces?: string[];
  note?: string;
  isPinned?: boolean;
}

/** Builds a `resurf://new` link. See https://resurf.so/guides/share-menu */
export function buildNewCaptureURL(capture: NewCapture): string {
  const params = new URLSearchParams();
  const add = (key: string, value?: string) => {
    const trimmed = value?.trim();
    if (trimmed) params.set(key, trimmed);
  };

  add("url", capture.url);
  if (!capture.url?.trim()) add("content", capture.content);
  add("title", capture.title);
  add("tags", cleanList(capture.tags).join(","));
  add("spaces", cleanList(capture.spaces).join(","));
  add("note", capture.note);
  if (capture.isPinned !== undefined) params.set("isPinned", String(capture.isPinned));

  // URLSearchParams encodes spaces as "+"; use %20 so text survives any decoder.
  return `resurf://new?${params.toString().replace(/\+/g, "%20")}`;
}

function cleanList(values?: string[]): string[] {
  return (values ?? []).map((v) => v.trim()).filter(Boolean);
}

export function parseTags(input: string): string[] {
  return cleanList(input.split(","));
}

/** Opens a resurf:// link with macOS `open`, optionally leaving Resurf in the background. */
export async function openResurfURL(url: string, options: { background?: boolean } = {}) {
  const background = options.background ?? prefs().openInBackground;
  await execFileAsync("/usr/bin/open", background ? ["-g", url] : [url]);
}

export async function saveCapture(capture: NewCapture) {
  if (!capture.url?.trim() && !capture.content?.trim()) {
    throw new Error("Nothing to save: add a link or some text");
  }
  await openResurfURL(buildNewCaptureURL(capture));
}

export function captureURL(id: string) {
  return `resurf://open/${encodeURIComponent(id)}`;
}

export function isWebURL(text: string): boolean {
  const trimmed = text.trim();
  if (/\s/.test(trimmed)) return false;
  try {
    const url = new URL(trimmed);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

// ---------- CLI ----------

export class ResurfCLIError extends Error {
  constructor(
    message: string,
    readonly code?: string,
    readonly suggestions: string[] = [],
  ) {
    super(message);
    this.name = "ResurfCLIError";
  }
}

export function cliPath(): string {
  return prefs().cliPath?.trim() || DEFAULT_CLI_PATH;
}

interface CLIEnvelope<T> {
  ok: boolean;
  data?: T;
  error?: { code?: string; message?: string; suggestions?: string[] };
}

/** Runs the resurf CLI with `--json` and returns the envelope's `data`. */
export async function runCLI<T = unknown>(args: string[], signal?: AbortSignal): Promise<T> {
  const path = cliPath();
  if (!existsSync(path)) {
    throw new ResurfCLIError(`Resurf CLI not found at ${path}`, "cli_missing", [
      "Install Resurf, or set the CLI path in the extension preferences.",
    ]);
  }

  const vault = prefs().vault?.trim();
  const fullArgs = [...args, "--json", "--non-interactive", ...(vault ? ["--vault", vault] : [])];

  let stdout: string;
  try {
    ({ stdout } = await execFileAsync(path, fullArgs, { signal, maxBuffer: 32 * 1024 * 1024 }));
  } catch (error) {
    // The CLI exits non-zero on errors but still prints the JSON envelope on stdout.
    const out = (error as { stdout?: string }).stdout;
    if (!out) throw error;
    stdout = out;
  }

  let envelope: CLIEnvelope<T>;
  try {
    envelope = JSON.parse(stdout);
  } catch {
    throw new ResurfCLIError("Couldn't read the Resurf CLI output");
  }
  if (!envelope.ok) {
    const e = envelope.error ?? {};
    throw new ResurfCLIError(e.message ?? "Resurf CLI failed", e.code, e.suggestions);
  }
  return envelope.data as T;
}

// ---------- Captures ----------

export interface Capture {
  id: string;
  title: string;
  type: string;
  url?: string;
  domain?: string;
  snippet?: string;
  tags: string[];
  spaces: string[];
  pinned: boolean;
  triage?: string;
  createdAt?: Date;
  updatedAt?: Date;
  filePath?: string;
  thumbnail?: string;
}

export interface Space {
  id: string;
  name: string;
}

type Raw = Record<string, unknown>;

const str = (v: unknown): string | undefined => (typeof v === "string" && v.trim() ? v : undefined);
const pick = (o: Raw, ...keys: string[]) => keys.map((k) => str(o[k])).find(Boolean);

function names(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  return v
    .map((x) => (typeof x === "string" ? x : x && typeof x === "object" ? pick(x as Raw, "name", "title", "id") : ""))
    .filter((x): x is string => Boolean(x));
}

function date(v: unknown): Date | undefined {
  if (typeof v !== "string" && typeof v !== "number") return undefined;
  const d = new Date(v);
  return isNaN(d.getTime()) ? undefined : d;
}

/** Finds the list of records in a CLI `data` payload, whichever key it uses. */
function findList(data: unknown, keys: string[]): Raw[] {
  if (Array.isArray(data)) return data as Raw[];
  if (!data || typeof data !== "object") return [];
  const obj = data as Raw;
  for (const key of keys) {
    if (Array.isArray(obj[key])) return obj[key] as Raw[];
  }
  const firstArray = Object.values(obj).find((v) => Array.isArray(v) && v.every((x) => x && typeof x === "object"));
  return (firstArray as Raw[]) ?? [];
}

function toCapture(raw: Raw): Capture | undefined {
  const inner = (raw.capture && typeof raw.capture === "object" ? raw.capture : raw) as Raw;
  const id = pick(inner, "id", "captureId", "captureID");
  if (!id) return undefined;

  const url = pick(inner, "url", "sourceURL", "sourceUrl", "canonicalURL", "link");
  let domain = pick(inner, "domain", "hostName");
  if (!domain && url) {
    try {
      domain = new URL(url).hostname.replace(/^www\./, "");
    } catch {
      // not a URL
    }
  }

  const pinned = inner.pinned ?? inner.isPinned;
  const snippet =
    pick(raw, "snippet", "excerpt") ?? pick(inner, "snippet", "excerpt", "description", "summary", "text");

  return {
    id,
    title: pick(inner, "title", "name") ?? domain ?? snippet?.slice(0, 80) ?? "Untitled",
    type: pick(inner, "type", "kind") ?? "capture",
    url,
    domain,
    snippet,
    tags: names(inner.tags),
    spaces: names(inner.spaces),
    pinned: pinned === true,
    triage: pick(inner, "triage", "triageStatus"),
    createdAt: date(inner.createdAt),
    updatedAt: date(inner.updatedAt),
    filePath: pick(inner, "filePath", "path"),
    thumbnail: pick(inner, "thumbnail", "thumbnailPath"),
  };
}

export interface FindOptions {
  query?: string;
  type?: string;
  triage?: string;
  pinned?: boolean;
  limit?: number;
}

export async function findCaptures(options: FindOptions, signal?: AbortSignal): Promise<Capture[]> {
  const args = ["find"];
  if (options.query?.trim()) args.push(options.query.trim());
  if (options.type) args.push("--type", options.type);
  if (options.triage) args.push("--triage", options.triage);
  if (options.pinned) args.push("--pinned");
  args.push("--limit", String(options.limit ?? 50), "--compact");

  const data = await runCLI(args, signal);
  return findList(data, ["captures", "results", "items", "hits"])
    .map(toCapture)
    .filter((c): c is Capture => Boolean(c));
}

export async function listSpaces(): Promise<Space[]> {
  const data = await runCLI(["space", "list"]);
  return findList(data, ["spaces", "items"])
    .map((s) => ({ id: pick(s, "id", "spaceId", "spaceID") ?? "", name: pick(s, "name", "title") ?? "" }))
    .filter((s) => s.id && s.name);
}

export async function listTags(): Promise<string[]> {
  const data = await runCLI(["tag", "list"]);
  return findList(data, ["tags", "items"])
    .map((t: unknown) => (typeof t === "string" ? t : (pick(t as Raw, "name", "title", "tag") ?? "")))
    .filter(Boolean);
}

export async function setPinned(id: string, pinned: boolean) {
  await runCLI(["capture", pinned ? "pin" : "unpin", id]);
}

export async function setTriage(id: string, triage: "inbox" | "later" | "archived") {
  await runCLI(["capture", "update", id, "--triage", triage]);
}

export async function addComment(id: string, text: string) {
  await runCLI(["comment", "add", id, "--text", text]);
}

export async function addTags(id: string, tags: string[]) {
  const args = ["capture", "update", id];
  for (const tag of tags) args.push("--add-tag", tag);
  await runCLI(args);
}
