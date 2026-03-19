function resolveApiBaseUrl() {
  if (process.env.NEXT_PUBLIC_API_BASE_URL) {
    return process.env.NEXT_PUBLIC_API_BASE_URL;
  }

  return "/api";
}

function getAuthorizationHeader() {
  if (typeof window === "undefined") {
    return undefined;
  }

  const token = window.localStorage.getItem("bizdoctor.accessToken");
  return token ? `Bearer ${token}` : undefined;
}

async function parseResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(errorText || `Request failed with ${response.status}`);
  }

  return response.json() as Promise<T>;
}

export async function apiGet<T>(path: string): Promise<T> {
  let response: Response;
  const apiBaseUrl = resolveApiBaseUrl();

  try {
    response = await fetch(`${apiBaseUrl}${path}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        ...(getAuthorizationHeader()
          ? { Authorization: getAuthorizationHeader() }
          : {}),
      },
      cache: "no-store",
    });
  } catch {
    throw new Error(
      `Could not reach the backend at ${apiBaseUrl}. Make sure the API server is running and accessible from this browser origin.`,
    );
  }

  return parseResponse<T>(response);
}

export async function apiPost<T>(path: string, body: unknown): Promise<T> {
  let response: Response;
  const apiBaseUrl = resolveApiBaseUrl();

  try {
    response = await fetch(`${apiBaseUrl}${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(getAuthorizationHeader()
          ? { Authorization: getAuthorizationHeader() }
          : {}),
      },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error(
      `Could not reach the backend at ${apiBaseUrl}. Make sure the API server is running and accessible from this browser origin.`,
    );
  }

  return parseResponse<T>(response);
}

export async function apiPatch<T>(path: string, body: unknown): Promise<T> {
  let response: Response;
  const apiBaseUrl = resolveApiBaseUrl();

  try {
    response = await fetch(`${apiBaseUrl}${path}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        ...(getAuthorizationHeader()
          ? { Authorization: getAuthorizationHeader() }
          : {}),
      },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error(
      `Could not reach the backend at ${apiBaseUrl}. Make sure the API server is running and accessible from this browser origin.`,
    );
  }

  return parseResponse<T>(response);
}
