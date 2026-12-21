export const API = "http://127.0.0.1:8000/api";
export const ADMIN_URL = "http://127.0.0.1:8000/admin/";
export const media = (u) => (!u ? "" : u.startsWith("http") ? u : "http://127.0.0.1:8000" + u);
export const money = (n) => "৳" + Number(n).toLocaleString("en-US", { maximumFractionDigits: 0 });

export async function api(path, { method = "GET", body } = {}) {
  const token = localStorage.getItem("token");
  const res = await fetch(API + path, {
    method,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: "Bearer " + token } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = res.status === 204 ? null : await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = data?.detail || Object.entries(data || {}).map(([k, v]) => `${k}: ${[].concat(v).join(" ")}`).join(" | ") || "Request failed";
    throw new Error(msg);
  }
  return data;
}
