export type SessionCookieConfig = {
  name: string;
  maxAgeSeconds: number;
  secure: boolean;
};

export function readCookie(
  headers: Record<string, string | string[] | undefined>,
  name: string,
): string | null {
  const rawHeader = headers["cookie"];
  const cookieHeader = Array.isArray(rawHeader) ? rawHeader.join("; ") : rawHeader;
  if (!cookieHeader) return null;

  for (const part of cookieHeader.split(";")) {
    const [rawName, ...rawValue] = part.trim().split("=");
    if (rawName === name) return decodeURIComponent(rawValue.join("="));
  }

  return null;
}

export function buildSessionCookie(token: string, config: SessionCookieConfig): string {
  return serializeCookie(config.name, token, {
    httpOnly: true,
    sameSite: "Lax",
    path: "/",
    maxAge: config.maxAgeSeconds,
    secure: config.secure,
  });
}

export function buildClearSessionCookie(config: SessionCookieConfig): string {
  return serializeCookie(config.name, "", {
    httpOnly: true,
    sameSite: "Lax",
    path: "/",
    maxAge: 0,
    secure: config.secure,
  });
}

function serializeCookie(
  name: string,
  value: string,
  options: {
    httpOnly: boolean;
    sameSite: "Lax";
    path: "/";
    maxAge: number;
    secure: boolean;
  },
): string {
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    `Max-Age=${options.maxAge}`,
    `Path=${options.path}`,
    `SameSite=${options.sameSite}`,
  ];
  if (options.httpOnly) parts.push("HttpOnly");
  if (options.secure) parts.push("Secure");
  return parts.join("; ");
}
