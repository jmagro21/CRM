import { NextRequest, NextResponse } from 'next/server';

// ─── Configuration ──────────────────────────────────────────────────────────

/** Max body size heuristic (URL length). Actual body validation happens in API routes. */
const MAX_URL_LENGTH = 2048;
const MAX_HEADER_VALUE_LENGTH = 4096;

/**
 * In-memory rate limit for the Edge runtime.
 * Keys: "ip:windowStart" → count.
 * NOTE: Resets between Edge Worker cold starts — intentional for stateless Edge.
 * For persistent state across instances, replace with Upstash Redis.
 */
const rateLimitStore = new Map<string, { count: number; resetAt: number }>();

function edgeRateLimit(ip: string, maxReq: number, windowMs: number): boolean {
  const now = Date.now();
  const key = `rl:${ip}`;
  const entry = rateLimitStore.get(key);

  if (!entry || now > entry.resetAt) {
    rateLimitStore.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }

  if (entry.count >= maxReq) return false;
  entry.count++;
  return true;
}

// ─── Pattern-based threat signatures ────────────────────────────────────────

/**
 * Signatures of known attack payloads.
 * These are checked against the raw URL (path + query string).
 */
const ATTACK_PATTERNS: { name: string; pattern: RegExp }[] = [
  // SQL Injection
  { name: 'SQLi-union',       pattern: /union\s+(all\s+)?select/i },
  { name: 'SQLi-sleep',       pattern: /\b(sleep|waitfor\s+delay|benchmark)\s*\(/i },
  { name: 'SQLi-drop',        pattern: /\b(drop|truncate|alter)\s+(table|database|schema)\b/i },
  { name: 'SQLi-inline',      pattern: /('|%27)\s*(or|and)\s+('|%27|\d).*('|%27|--|#)/i },
  { name: 'SQLi-stacked',     pattern: /;\s*(drop|insert|update|delete|exec)\b/i },

  // XSS
  { name: 'XSS-script',       pattern: /<script[\s>]/i },
  { name: 'XSS-onerror',      pattern: /\bon(error|load|click|mouseover|focus|blur)\s*=/i },
  { name: 'XSS-javascript',   pattern: /javascript\s*:/i },
  { name: 'XSS-vbscript',     pattern: /vbscript\s*:/i },
  { name: 'XSS-eval',         pattern: /\beval\s*\(/i },
  { name: 'XSS-expression',   pattern: /expression\s*\(/i },

  // Path traversal / LFI / RFI
  { name: 'PathTraversal',    pattern: /(\.\.(\/|\\)){2,}|%2e%2e(%2f|%5c)/i },
  { name: 'NullByte',         pattern: /%00|\\x00|\u0000/ },
  { name: 'RFI-http',         pattern: /=(https?|ftp):\/\//i },

  // Command injection
  { name: 'CMDi-pipe',        pattern: /[;|`$]\s*(wget|curl|bash|sh|cmd|powershell|nc\s|ncat)/i },
  { name: 'CMDi-backtick',    pattern: /`[^`]*`/ },

  // Template injection (SSTI)
  { name: 'SSTI',             pattern: /\{\{.*\}\}|\$\{.*\}|<%.*%>/i },

  // Log4Shell / JNDI injection
  { name: 'Log4Shell',        pattern: /\$\{.*j:?(ndi|ldap|rmi|dns|corba|iiop|http)/i },

  // NoSQL injection
  { name: 'NoSQLi',           pattern: /\$where\s*:|(\{|\[)\s*"\$[a-z]+"\s*:/i },

  // XXE
  { name: 'XXE',              pattern: /<!ENTITY\s/i },

  // Prototype pollution
  { name: 'ProtoPollution',   pattern: /__proto__|constructor\[prototype\]|prototype\[constructor\]/i },

  // Known Next.js CVE patterns — path confusion attacks
  // CVE-2025-29927: x-middleware-subrequest header bypass
  { name: 'NextJS-MiddlewareBypass', pattern: /x-middleware-subrequest/i },
];

/**
 * Malicious / scanner User-Agent substrings.
 * Covers common exploit scanners, vulnerability probers, and botnets.
 */
const BLOCKED_USER_AGENTS = [
  'sqlmap',
  'nikto',
  'nessus',
  'openvas',
  'masscan',
  'zgrab',
  'nuclei',
  'nmap',
  'dirbuster',
  'gobuster',
  'wfuzz',
  'hydra',
  'medusa',
  'burpsuite',
  'owasp',
  'acunetix',
  'netsparker',
  'skipfish',
  'w3af',
  'metasploit',
  'havij',
  'python-requests/2.1',  // common exploit bot baseline
  'zgrab',
  'go-http-client/1',     // generic scraper/scanner
  'libwww-perl',
  'lwp-trivial',
  'curl/7.1',             // very old curl — likely scanner
  'wget/1.1',
  'masscan',
  'zgrab2',
  'shodan.io',
  'censys',
  'binaryedge',
  'stretchoid',
  'internetmeasurement',
];

/**
 * Blocked request paths — known exploit probe endpoints.
 * These paths are never served by this app and indicate active scanning.
 */
const BLOCKED_PATHS = [
  // PHP probes
  '/wp-login.php',
  '/wp-admin',
  '/xmlrpc.php',
  '/wp-content',
  '/wp-includes',
  // Common CMS scanners
  '/admin.php',
  '/phpmyadmin',
  '/pma/',
  '/mysqladmin',
  '/myadmin',
  // Shell uploads / webshells
  '/shell.php',
  '/c99.php',
  '/r57.php',
  '/cmd.php',
  '/eval.php',
  // Config leaks
  '/.env',
  '/.git/',
  '/.svn/',
  '/.htaccess',
  '/.htpasswd',
  '/web.config',
  '/.DS_Store',
  // Framework exploits
  '/vendor/phpunit',
  '/solr/',
  '/actuator/',
  '/api/actuator',
  '/console/',
  '/.well-known/security.txt', // allow — remove this if you want to serve it
  // Java exploits
  '/struts2',
  '/_ignition',
  // Next.js specific probes
  '/_next/static/../',
  '/api/auth/../',
];

// ─── Helpers ─────────────────────────────────────────────────────────────────

function getClientIp(req: NextRequest): string {
  return (
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip') ||
    'unknown'
  );
}

function blockResponse(reason: string, status: 400 | 403 | 405 | 429): NextResponse {
  // Log to stdout — visible in docker compose logs
  console.warn(`[SECURITY] BLOCKED — ${reason}`);
  return new NextResponse(null, { status });
}

function isBlockedPath(pathname: string): boolean {
  const lower = pathname.toLowerCase();
  return BLOCKED_PATHS.some((p) => lower.startsWith(p.toLowerCase()));
}

function isBlockedUserAgent(ua: string): boolean {
  const lower = ua.toLowerCase();
  return BLOCKED_USER_AGENTS.some((b) => lower.includes(b));
}

function containsAttackPattern(value: string): string | null {
  for (const sig of ATTACK_PATTERNS) {
    if (sig.pattern.test(value)) return sig.name;
  }
  return null;
}

// ─── Middleware ───────────────────────────────────────────────────────────────

export function middleware(request: NextRequest) {
  const { pathname, search, href } = request.nextUrl;
  const ip = getClientIp(request);
  const method = request.method.toUpperCase();

  // ── 1. Block CVE-2025-29927 Next.js middleware bypass header ──────────────
  if (request.headers.has('x-middleware-subrequest')) {
    return blockResponse(`CVE-2025-29927 attempt from ${ip}`, 403);
  }

  // ── 2. Block known scanner / exploit User-Agents ──────────────────────────
  const ua = request.headers.get('user-agent') || '';
  if (isBlockedUserAgent(ua)) {
    return blockResponse(`Blocked UA "${ua.slice(0, 60)}" from ${ip}`, 403);
  }

  // ── 3. Block known malicious path probes ──────────────────────────────────
  if (isBlockedPath(pathname)) {
    return blockResponse(`Blocked probe path "${pathname}" from ${ip}`, 403);
  }

  // ── 4. URL length guard ───────────────────────────────────────────────────
  if (href.length > MAX_URL_LENGTH) {
    return blockResponse(`URL too long (${href.length} chars) from ${ip}`, 400);
  }

  // ── 5. Scan URL (path + query) for attack patterns ────────────────────────
  const rawUrl = decodeURIComponent(pathname + search);
  const urlThreat = containsAttackPattern(rawUrl);
  if (urlThreat) {
    return blockResponse(`Attack pattern [${urlThreat}] in URL from ${ip}: ${rawUrl.slice(0, 120)}`, 400);
  }

  // ── 6. Scan critical request headers for attack payloads ─────────────────
  const headersToScan = ['referer', 'x-forwarded-host', 'x-original-url', 'x-rewrite-url'];
  for (const hdr of headersToScan) {
    const val = request.headers.get(hdr);
    if (!val) continue;

    if (val.length > MAX_HEADER_VALUE_LENGTH) {
      return blockResponse(`Header "${hdr}" too long from ${ip}`, 400);
    }

    const threat = containsAttackPattern(val);
    if (threat) {
      return blockResponse(`Attack pattern [${threat}] in header "${hdr}" from ${ip}`, 400);
    }
  }

  // ── 7. Global rate limiting — 200 req / 60s per IP ───────────────────────
  // (authentication-specific rate limiting is in the login route itself)
  if (!edgeRateLimit(ip, 200, 60_000)) {
    return blockResponse(`Global rate limit exceeded from ${ip}`, 429);
  }

  // ── 8. Stricter rate limit on API routes — 60 req / 60s per IP ───────────
  if (pathname.startsWith('/api/')) {
    if (!edgeRateLimit(`api:${ip}`, 60, 60_000)) {
      return blockResponse(`API rate limit exceeded from ${ip}`, 429);
    }
  }

  // ── 9. HTTP method allowlist on API routes ────────────────────────────────
  if (pathname.startsWith('/api/')) {
    const allowed = ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'HEAD'];
    if (!allowed.includes(method)) {
      return blockResponse(`Disallowed HTTP method "${method}" on API from ${ip}`, 405);
    }
  }

  // ── 10. Block empty Host header (HTTP/1.1 spec violation — common in scanners)
  const host = request.headers.get('host');
  if (!host) {
    return blockResponse(`Missing Host header from ${ip}`, 400);
  }

  // ── Pass ──────────────────────────────────────────────────────────────────
  const response = NextResponse.next();

  // Reinforce security headers at middleware level (complements next.config.js)
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('X-XSS-Protection', '1; mode=block');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');

  return response;
}

export const config = {
  // Run on every route except static assets and Next.js internals
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
};
