// Where to go after logging in: the ?next= path if it's a safe in-app
// path, otherwise Home. ("//evil.com" would leave the site, so it's refused.)
export function nextPath(params: URLSearchParams): string {
  const next = params.get("next");
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
}
