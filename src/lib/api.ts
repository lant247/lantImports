const configured_api_url = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";
const api_url = configured_api_url.replace(/\/api\/?$/, "");
let active_requests = 0;
let refresh_promise: Promise<boolean> | null = null;

async function send_request(path: string, options: RequestInit): Promise<Response> {
  return fetch(`${api_url}${path}`, {
    ...options,
    credentials: "include",
    headers: { "Content-Type": "application/json", ...options.headers },
  });
}

const can_refresh = (path: string): boolean =>
  path.startsWith("/api/admin/") &&
  !path.startsWith("/api/admin/auth/login") &&
  !path.startsWith("/api/admin/auth/refresh") &&
  !path.startsWith("/api/admin/auth/logout");

function refresh_access_token(): Promise<boolean> {
  if (!refresh_promise) {
    refresh_promise = send_request("/api/admin/auth/refresh", { method: "POST" })
      .then((response) => response.ok)
      .finally(() => {
        refresh_promise = null;
      });
  }
  return refresh_promise;
}

export async function api_request<T>(path: string, options: RequestInit = {}, retry = true): Promise<T> {
  active_requests += 1;
  if (active_requests === 1 && typeof window !== "undefined") window.dispatchEvent(new Event("lant:request:start"));
  try {
    let response = await send_request(path, options);
    if (response.status === 401 && retry && can_refresh(path)) {
      if (await refresh_access_token()) response = await send_request(path, options);
    }
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(payload.error ?? "Something went wrong");
    return payload as T;
  } finally {
    active_requests = Math.max(0, active_requests - 1);
    if (active_requests === 0 && typeof window !== "undefined") window.dispatchEvent(new Event("lant:request:end"));
  }
}
