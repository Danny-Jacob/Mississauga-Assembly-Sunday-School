const base = (import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "");
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public fields: Record<string, string> = {},
  ) {
    super(message);
  }
}
export const mediaUrl = (path: string) =>
  path?.startsWith("/api/") ? base + path.slice(4) : path;
export function mediaVariant(path: string, small = false) {
  if (
    small &&
    [
      "/art/hero.webp",
      "/art/road.webp",
      "/art/picnic.webp",
      "/art/garden.webp",
    ].includes(path)
  )
    return path.replace(".webp", "-small.webp");
  return mediaUrl(path);
}
export async function request<T>(
  path: string,
  method = "GET",
  data?: unknown,
  signal?: AbortSignal,
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(base + path, {
      method,
      credentials: "include",
      signal,
      headers:
        method === "GET"
          ? { Accept: "application/json" }
          : { "Content-Type": "application/json", "X-Sunday-School": "web" },
      body: data === undefined ? undefined : JSON.stringify(data),
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    throw new ApiError(
      0,
      "We couldn’t reach Sunday School. Check your connection and try again.",
    );
  }
  const json = await response.json().catch(() => null);
  if (!response.ok || !json || !("data" in json)) {
    if (response.status === 401 && !path.startsWith("/auth/"))
      window.dispatchEvent(new Event("staff-session-expired"));
    throw new ApiError(
      response.status,
      json?.error?.message ||
        "The server could not finish this request. Please try again.",
      json?.error?.fields,
    );
  }
  return json.data as T;
}
type Pending = {
  promise: Promise<unknown>;
  controller: AbortController;
  listeners: number;
  settled: boolean;
  stop?: number;
};
const pending = new Map<string, Pending>();
const cached = new Map<string, { until: number; value: unknown }>();
export function clearData() {
  cached.clear();
}
export function subscribe<T>(path: string) {
  const eligible =
    path.startsWith("/public/") && !path.startsWith("/public/questions");
  const hit = eligible ? cached.get(path) : undefined;
  if (hit && hit.until > Date.now())
    return { promise: Promise.resolve(hit.value as T), release: () => {} };
  let task = pending.get(path);
  if (!task) {
    const controller = new AbortController();
    const entry: Pending = {
      controller,
      listeners: 0,
      settled: false,
      promise: Promise.resolve(),
    };
    entry.promise = request<T>(path, "GET", undefined, controller.signal)
      .then((value) => {
        if (eligible) {
          if (cached.size >= 100) cached.delete(cached.keys().next().value!);
          cached.set(path, { value, until: Date.now() + 30_000 });
        }
        return value;
      })
      .finally(() => {
        entry.settled = true;
        if (pending.get(path) === entry) pending.delete(path);
      });
    pending.set(path, entry);
    task = entry;
  }
  const active = task;
  active.listeners++;
  window.clearTimeout(active.stop);
  return {
    promise: active.promise as Promise<T>,
    release: () => {
      if (--active.listeners === 0 && !active.settled)
        active.stop = window.setTimeout(() => {
          if (!active.listeners && !active.settled) {
            if (pending.get(path) === active) pending.delete(path);
            active.controller.abort();
          }
        }, 0);
    },
  };
}
export function upload(
  file: File,
  purpose: string,
  onProgress: (percent: number) => void,
): Promise<{ url: string }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", base + "/staff/uploads/" + purpose);
    xhr.withCredentials = true;
    xhr.setRequestHeader("X-Sunday-School", "web");
    xhr.timeout = 120_000;
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable)
        onProgress(Math.round((e.loaded / e.total) * 100));
    };
    const fail = () =>
      reject(
        new ApiError(
          0,
          "The upload stopped. Check your connection and try again.",
        ),
      );
    xhr.onerror = fail;
    xhr.ontimeout = fail;
    xhr.onload = () => {
      let result;
      try {
        result = JSON.parse(xhr.responseText);
      } catch {
        fail();
        return;
      }
      if (xhr.status === 401)
        window.dispatchEvent(new Event("staff-session-expired"));
      if (xhr.status >= 200 && xhr.status < 300 && result.data?.url)
        resolve(result.data);
      else
        reject(
          new ApiError(
            xhr.status,
            result.error?.message || "Unable to upload this file.",
          ),
        );
    };
    const form = new FormData();
    form.append("file", file);
    xhr.send(form);
  });
}
