type Fields = Record<string, string | number | boolean | null | undefined>;

export function logEvent(level: "info" | "warn" | "error", event: string, fields: Fields = {}) {
  const message = JSON.stringify({ time: new Date().toISOString(), level, event, ...fields });
  if (level === "error") console.error(message);
  else if (level === "warn") console.warn(message);
  else console.log(message);
}
