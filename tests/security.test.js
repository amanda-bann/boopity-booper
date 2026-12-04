// Security guard rails (owner: cybersecurity engineer). Threat model: docs/security.md.
//
// These are static checks. They walk the folders on every run, so files added later
// (new scenes, fx, byod modules, vendor files) are covered with no change here.
// If a check fails, fix the code. Do not loosen a rule or add an allowlist entry
// without a reason the security owner and the lead have agreed on (docs/security.md).
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const rel = (p) => path.relative(ROOT, p).split(path.sep).join('/');
const read = (p) => readFileSync(path.join(ROOT, p), 'utf8');

// ---------------------------------------------------------------------------------------
// Allowlists. Keep them small. Every entry needs a reason a reviewer can check.
// ---------------------------------------------------------------------------------------

/**
 * Files in src/ that may use a network or navigation API, and which ones.
 * Empty on purpose: the game loads its own files through Phaser's loader and MediaPipe
 * fetches its own self-hosted WASM and model, so no game code needs to call these APIs.
 * src/byod/netguard.js only *wraps* fetch (it reads globalThis.fetch and never calls
 * fetch(...) by name), so it needs no entry.
 * To add one: { 'src/byod/x.js': { apis: ['fetch'], reason: 'same-origin vendor file only: ...' } }
 */
const NETWORK_ALLOWLIST = {};

/**
 * Absolute URLs allowed in src/ and index.html. Only identifiers that browsers never
 * fetch belong here (XML namespaces). Nothing that is a real network address.
 */
const URL_ALLOWLIST = [/^http:\/\/www\.w3\.org\/(2000\/svg|1999\/xhtml|1999\/xlink)$/];

/**
 * Vendor files that are not a byte-for-byte copy of an npm package in package-lock.json
 * must be pinned here by SHA-256, with where they came from. A changed file fails the test,
 * so swapping a model is a reviewed change.
 */
const PINNED_VENDOR_FILES = {
  'public/vendor/mediapipe/deeplab_v3.tflite': {
    sha256: 'ff36e24d40547fe9e645e2f4e8745d1876d6e38b332d39a82f0bf0f5d1d561b3',
    source: 'https://storage.googleapis.com/mediapipe-models/image_segmenter/deeplab_v3/float32/1/deeplab_v3.tflite (Apache-2.0), checked 2026-12-02',
  },
};
/** Vendor folders that must be exact copies of files from an installed npm package. */
const VENDOR_FROM_NPM = [{ dir: 'public/vendor/mediapipe/wasm', pkgDir: 'node_modules/@mediapipe/tasks-vision/wasm' }];

// ---------------------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------------------

function walk(dir, test) {
  const abs = path.join(ROOT, dir);
  if (!existsSync(abs)) return [];
  return readdirSync(abs).flatMap((f) => {
    const p = path.join(abs, f);
    if (statSync(p).isDirectory()) return walk(rel(p), test);
    return test(f) ? [rel(p)] : [];
  });
}

const JS = /\.(m?js|cjs|jsx|ts|tsx)$/;
const jsFiles = walk('src', (f) => JS.test(f));
const srcTextFiles = walk('src', (f) => /\.(m?js|cjs|jsx|ts|tsx|json|html|css|svg)$/.test(f));

/**
 * Replace // and /* *\/ comments with spaces (newlines kept, so line numbers stay right).
 * Strings, template literals and regex literals are kept, so a "//" inside them is not
 * treated as a comment. Good enough for our own plain ES modules.
 */
function stripComments(code) {
  let out = '';
  let i = 0;
  const n = code.length;
  const regexCanStart = () => {
    const tail = out.slice(-40).trimEnd();
    if (!tail) return true;
    if ('(,=:[!&|?{};+-*%<>~^'.includes(tail.slice(-1))) return true;
    return /(^|[^\w$])(return|typeof|case|do|else|in|of|new|delete|void|throw|yield|await)$/.test(tail);
  };
  while (i < n) {
    const c = code[i];
    const d = code[i + 1];
    if (c === '/' && d === '/') {
      while (i < n && code[i] !== '\n') (out += ' '), i++;
      continue;
    }
    if (c === '/' && d === '*') {
      const end = code.indexOf('*/', i + 2);
      const stop = end === -1 ? n : end + 2;
      for (; i < stop; i++) out += code[i] === '\n' ? '\n' : ' ';
      continue;
    }
    if (c === '"' || c === "'" || c === '`') {
      out += c;
      i++;
      while (i < n && code[i] !== c) {
        if (code[i] === '\\') {
          out += code[i] + (code[i + 1] ?? '');
          i += 2;
          continue;
        }
        if (c !== '`' && code[i] === '\n') break;
        out += code[i++];
      }
      if (i < n) out += code[i++];
      continue;
    }
    if (c === '/' && regexCanStart()) {
      out += code[i++];
      let inClass = false;
      while (i < n && code[i] !== '\n') {
        const ch = code[i++];
        out += ch;
        if (ch === '\\') {
          out += code[i++] ?? '';
          continue;
        }
        if (ch === '[') inClass = true;
        else if (ch === ']') inClass = false;
        else if (ch === '/' && !inClass) break;
      }
      continue;
    }
    out += code[i++];
  }
  return out;
}

const lineOf = (text, index) => text.slice(0, index).split('\n').length;

/** Every match of `re` (global) in `text`, as "file:line: snippet". */
function findAll(file, text, re) {
  const hits = [];
  const g = new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g');
  for (const m of text.matchAll(g)) {
    const line = lineOf(text, m.index);
    hits.push(`${file}:${line}: ${text.split('\n')[line - 1].trim().slice(0, 120)}`);
  }
  return hits;
}

const code = Object.fromEntries(jsFiles.map((f) => [f, stripComments(read(f))]));
const indexHtml = read('index.html');
const indexNoComments = indexHtml.replace(/<!--[\s\S]*?-->/g, (m) => m.replace(/[^\n]/g, ' '));

/** Files git would commit: tracked plus untracked-but-not-ignored. */
function committableFiles() {
  const out = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '-z'], {
    cwd: ROOT,
    encoding: 'utf8',
  });
  return [...new Set(out.split('\0').filter(Boolean))].filter((f) => existsSync(path.join(ROOT, f)));
}
const committable = committableFiles();

// ---------------------------------------------------------------------------------------
// 1. Dangerous sinks: markup injection and string-to-code
// ---------------------------------------------------------------------------------------

const DANGEROUS = [
  { name: 'innerHTML / outerHTML', re: /\b(innerHTML|outerHTML)\b/ },
  { name: 'insertAdjacentHTML', re: /\binsertAdjacentHTML\b/ },
  { name: 'createContextualFragment', re: /\bcreateContextualFragment\b/ },
  { name: 'document.write', re: /\bdocument\s*\.\s*write(ln)?\b/ },
  { name: 'srcdoc', re: /\bsrcdoc\b/ },
  { name: 'eval(', re: /\beval\s*\(/ },
  { name: 'new Function(', re: /\bnew\s+Function\s*\(/ },
  { name: 'Function( called as a constructor', re: /(^|[^\w$.])Function\s*\(/ },
  { name: 'string timer (setTimeout/setInterval with code)', re: /\bset(Timeout|Interval)\s*\(\s*['"`]/ },
  { name: 'javascript: URL', re: /javascript\s*:/i },
  { name: 'inline event handler via setAttribute', re: /setAttribute\s*\(\s*['"`]on/i },
  // Phaser DOMElement helpers that set innerHTML under the hood.
  { name: 'Phaser createFromHTML / createFromCache / setHTML', re: /\b(createFromHTML|createFromCache|setHTML)\s*\(/ },
  // import() of a computed value could load code from anywhere; literals only.
  { name: 'dynamic import() of a non-literal', re: /\bimport\s*\(\s*(?!['"`])/ },
];

describe('no markup injection or string-to-code in src/', () => {
  it('finds source files to check', () => {
    expect(jsFiles.length).toBeGreaterThan(5);
    expect(jsFiles).toContain('src/main.js');
  });
  it.each(DANGEROUS.map((r) => [r.name, r.re]))('no %s', (_name, re) => {
    const hits = jsFiles.flatMap((f) => findAll(f, code[f], re));
    expect(hits, 'Draw player text with Phaser Text; never build markup or code from strings').toEqual([]);
  });
});

// ---------------------------------------------------------------------------------------
// 2. Network and navigation APIs only where allowlisted
// ---------------------------------------------------------------------------------------

const NETWORK_APIS = {
  fetch: /\bfetch\s*\(/,
  XMLHttpRequest: /\bXMLHttpRequest\b/,
  sendBeacon: /\bsendBeacon\b/,
  WebSocket: /\bWebSocket\b/,
  EventSource: /\bEventSource\b/,
  RTCPeerConnection: /\bRTCPeerConnection\b/,
  Worker: /\bnew\s+(Shared)?Worker\s*\(|\bimportScripts\s*\(/,
  serviceWorker: /\bserviceWorker\b/,
  'window.open': /\bwindow\s*\.\s*open\s*\(/,
  'location change': /\blocation\s*\.\s*(assign|replace)\s*\(|\blocation(\s*\.\s*href)?\s*=(?!=)/,
};

describe('network APIs only in allowlisted files', () => {
  it.each(Object.entries(NETWORK_APIS))('%s', (api, re) => {
    const hits = jsFiles
      .filter((f) => !NETWORK_ALLOWLIST[f]?.apis.includes(api))
      .flatMap((f) => findAll(f, code[f], re));
    expect(hits, `Player data must never leave the device. See NETWORK_ALLOWLIST in this file.`).toEqual([]);
  });

  it('every allowlist entry is real, still needed, and has a reason', () => {
    for (const [file, { apis, reason }] of Object.entries(NETWORK_ALLOWLIST)) {
      expect(existsSync(path.join(ROOT, file)), `${file} no longer exists: remove it`).toBe(true);
      expect(typeof reason === 'string' && reason.length > 20, `${file} needs a reason`).toBe(true);
      for (const api of apis) {
        expect(NETWORK_APIS[api], `unknown API ${api}`).toBeDefined();
        expect(NETWORK_APIS[api].test(stripComments(read(file))), `${file} no longer uses ${api}: remove it`).toBe(true);
      }
    }
  });
});

// ---------------------------------------------------------------------------------------
// 3. No absolute URLs to other origins in src/ or index.html
// ---------------------------------------------------------------------------------------

/**
 * Tracker and analytics SDKs. Matches only real use: their hosts, their npm package names
 * inside quotes (import, require, package.json, script src), and their well-known global
 * calls. Bare words such as `amplitude` or `segment` are fine as ordinary identifiers.
 */
const TRACKER_HOSTS = [
  'googletagmanager\\.com', 'google-analytics\\.com', 'analytics\\.google\\.com', 'doubleclick\\.net',
  'connect\\.facebook\\.net', 'plausible\\.io', 'posthog\\.com', 'mixpanel\\.com', 'amplitude\\.com',
  'sentry\\.io', 'hotjar\\.(com|io)', 'clarity\\.ms', 'segment\\.(io|com)', 'fullstory\\.com',
  'odml\\.pa\\.googleapis\\.com',
];
const TRACKER_PACKAGES = [
  '@amplitude\\/', 'amplitude-js', '@sentry\\/', '@segment\\/', 'analytics-node', 'posthog-js', 'posthog-node',
  'mixpanel-browser', 'mixpanel', 'react-ga4?', '@vercel\\/analytics', 'plausible-tracker', '@fullstory\\/',
  '@hotjar\\/', '@microsoft\\/clarity', 'firebase\\/analytics', '@firebase\\/analytics',
];
const TRACKER_GLOBALS = [
  '\\bgtag\\s*\\(', '\\bfbq\\s*\\(', '\\bdataLayer\\s*\\.\\s*push\\s*\\(', '\\bamplitude\\s*\\.\\s*(getInstance|init|track|logEvent)\\s*\\(',
  '\\bmixpanel\\s*\\.\\s*(init|track|identify)\\s*\\(', '\\bposthog\\s*\\.\\s*(init|capture|identify)\\s*\\(',
  '\\bSentry\\s*\\.\\s*init\\s*\\(', '\\banalytics\\s*\\.\\s*(load|track|page|identify)\\s*\\(', '\\bhj\\s*\\(',
  '\\b_paq\\s*\\.\\s*push\\s*\\(', '\\bclarity\\s*\\(',
];
const TRACKERS = new RegExp(
  [
    `(${TRACKER_HOSTS.join('|')})`,
    // Scoped names end in '/', so they need nothing after them; plain names must end the specifier.
    `["'\`](${TRACKER_PACKAGES.filter((p) => p.endsWith('/')).join('|')})`,
    `["'\`](${TRACKER_PACKAGES.filter((p) => !p.endsWith('/')).join('|')})["'\`/]`,
    `(${TRACKER_GLOBALS.join('|')})`,
  ].join('|'),
  'i',
);

const ABS_URL =/\b(https?|wss?|ftp):\/\/[^\s'"`)<>\\]+|(["'`(=]\s*)\/\/[a-z0-9-]+\.[a-z]/gi;

describe('no absolute URLs (everything is served from our own origin)', () => {
  const offending = (file, text) =>
    findAll(file, text, ABS_URL).filter((hit) => {
      const url = (hit.match(/\b(?:https?|wss?|ftp):\/\/[^\s'"`)<>\\]+/i) || [''])[0];
      return !url || !URL_ALLOWLIST.some((ok) => ok.test(url));
    });

  it('src/ (comments ignored)', () => {
    const hits = srcTextFiles.flatMap((f) => offending(f, JS.test(f) ? stripComments(read(f)) : read(f)));
    expect(hits).toEqual([]);
  });
  it('index.html', () => {
    expect(offending('index.html', indexNoComments)).toEqual([]);
  });
  it('the tracker check matches real SDK use, not plain words', () => {
    const allowed = [
      'export function shakeAngle(t, amplitude, cycles) {',
      'return amplitude * Math.sin(c);',
      'const segment = 3; let mixpanelish = 0; const sentry = true;',
      'const analytics = {}; const layer = dataLayerCount;',
    ];
    for (const line of allowed) expect(TRACKERS.test(line), line).toBe(false);
    const caught = [
      "import * as amplitude from '@amplitude/analytics-browser';",
      'amplitude.getInstance().init(KEY);',
      "import posthog from 'posthog-js';",
      "const mixpanel = require('mixpanel-browser');",
      "import * as Sentry from '@sentry/browser';",
      "gtag('config', 'G-123');",
      "window.dataLayer.push({ event: 'boop' });",
      '<script src="https://www.googletagmanager.com/gtag/js"></script>',
      '"@segment/analytics-next": "^1.0.0"',
      "fetch('https://api.amplitude.com/2/httpapi')",
      "fbq('track', 'PageView');",
    ];
    for (const line of caught) expect(TRACKERS.test(line), line).toBe(true);
  });

  it('no known tracker or analytics code in src/, index.html or package.json', () => {
    const hits = [
      ...jsFiles.flatMap((f) => findAll(f, code[f], TRACKERS)),
      ...findAll('index.html', indexNoComments, TRACKERS),
      ...findAll('package.json', read('package.json'), TRACKERS),
    ];
    expect(hits).toEqual([]);
  });
});

// ---------------------------------------------------------------------------------------
// 4. index.html: CSP meta tag and no inline code
// ---------------------------------------------------------------------------------------

function parseCsp(html) {
  const tag = html.match(/<meta\b[^>]*http-equiv\s*=\s*["']Content-Security-Policy["'][^>]*>/i);
  if (!tag) return null;
  const content = tag[0].match(/\bcontent\s*=\s*"([^"]*)"|\bcontent\s*=\s*'([^']*)'/i);
  const policy = content ? content[1] ?? content[2] : '';
  const directives = {};
  for (const part of policy.split(';')) {
    const [name, ...sources] = part.trim().split(/\s+/).filter(Boolean);
    if (name) directives[name.toLowerCase()] = sources;
  }
  return { index: tag.index, policy, directives };
}

describe('Content Security Policy (index.html meta tag)', () => {
  const csp = parseCsp(indexNoComments);
  const d = csp?.directives ?? {};
  const effective = (name) => d[name] ?? d['default-src'] ?? [];

  it('exists', () => expect(csp, 'index.html must have a CSP meta tag').not.toBeNull());

  it('comes before every script, stylesheet link and module preload', () => {
    const firstLoad = indexNoComments.search(/<script\b|<link\b[^>]*rel\s*=\s*["']?(stylesheet|modulepreload)/i);
    if (firstLoad !== -1) expect(csp.index).toBeLessThan(firstLoad);
  });

  it("default-src is 'self' or 'none'", () => {
    expect(d['default-src']).toBeDefined();
    expect(d['default-src'].every((s) => s === "'self'" || s === "'none'")).toBe(true);
  });

  it("script-src is explicit: 'self' (plus 'wasm-unsafe-eval' at most), no unsafe-eval/unsafe-inline, no hosts", () => {
    const s = d['script-src'];
    expect(s, 'script-src must be set explicitly').toBeDefined();
    expect(s).toContain("'self'");
    expect(s).not.toContain("'unsafe-eval'");
    expect(s).not.toContain("'unsafe-inline'");
    expect(s).not.toContain("'unsafe-hashes'");
    const extra = s.filter((x) => x !== "'self'" && x !== "'wasm-unsafe-eval'");
    expect(extra, 'script-src may only hold these two keywords (no hosts, schemes, data: or blob:)').toEqual([]);
  });

  it('no directive allows another host, a wildcard or a network scheme', () => {
    const bad = Object.entries(d).flatMap(([name, sources]) =>
      sources.filter((s) => !/^'[a-z0-9-]+'$/.test(s) && !['data:', 'blob:'].includes(s)).map((s) => `${name} ${s}`),
    );
    expect(bad, 'only quoted keywords, data: and blob: are allowed').toEqual([]);
  });

  it('data: and blob: appear only where they are needed', () => {
    const allowed = { 'data:': ['img-src', 'font-src'], 'blob:': ['img-src', 'media-src', 'worker-src'] };
    const bad = Object.entries(d).flatMap(([name, sources]) =>
      sources.filter((s) => allowed[s] && !allowed[s].includes(name)).map((s) => `${name} ${s}`),
    );
    expect(bad).toEqual([]);
  });

  it("connect-src (MediaPipe's telemetry is blocked here) stays same-origin only", () => {
    expect(effective('connect-src').every((s) => s === "'self'" || s === "'none'")).toBe(true);
  });

  it('worker-src, if set, is limited to self and blob:', () => {
    if (d['worker-src']) expect(d['worker-src'].every((s) => ["'self'", 'blob:', "'none'"].includes(s))).toBe(true);
  });

  it('uses no directives that a meta tag ignores (they would give false comfort)', () => {
    for (const ignored of ['frame-ancestors', 'report-uri', 'report-to', 'sandbox']) {
      expect(d[ignored], `${ignored} does nothing in a <meta> CSP`).toBeUndefined();
    }
  });

  it('index.html has no inline scripts, inline event handlers or external src/href', () => {
    const inline = [...indexNoComments.matchAll(/<script\b([^>]*)>/gi)].filter((m) => !/\bsrc\s*=/.test(m[1]));
    expect(inline.map((m) => m[0]), 'inline <script> would need unsafe-inline').toEqual([]);
    expect(findAll('index.html', indexNoComments, /<[^>]+\son[a-z]+\s*=/i)).toEqual([]);
    expect(findAll('index.html', indexNoComments, /\b(src|href)\s*=\s*["']?\s*(https?:)?\/\//i)).toEqual([]);
  });
});

// ---------------------------------------------------------------------------------------
// 5. What may be committed: .gitignore rules and the files git would pick up
// ---------------------------------------------------------------------------------------

describe('.gitignore keeps private files out of the repo', () => {
  const ignored = (p) => {
    try {
      // core.ignorecase=false: behave like Linux CI, where *.heic does not match .HEIC.
      execFileSync('git', ['-c', 'core.ignorecase=false', 'check-ignore', '-q', '--no-index', p], { cwd: ROOT });
      return true;
    } catch {
      return false;
    }
  };
  it.each([
    'raw-photos/tek/IMG_0001.JPG',
    'raw-photos/IMG_0002.heic',
    '.env',
    '.env.local',
    'IMG_0003.heic',
    'IMG_0004.HEIC',
    'design/photos/IMG_0005.heic',
  ])('ignores %s', (p) => expect(ignored(p)).toBe(true));

  it('keeps .env.example committable', () => expect(ignored('.env.example')).toBe(false));

  it('no raw photo, HEIC/HEIF or .env file would be committed', () => {
    const bad = committable.filter(
      (f) => /^raw-photos\//.test(f) || /\.(heic|heif)$/i.test(f) || /(^|\/)\.env($|\.(?!example$))/.test(f),
    );
    expect(bad).toEqual([]);
  });
});

describe('every image git would commit has no EXIF/GPS, XMP or IPTC metadata', () => {
  const images = committable.filter((f) => /\.(jpe?g|png|webp|gif|tiff?|avif)$/i.test(f));
  it.each(images.map((f) => [f]))('%s', async (f) => {
    const meta = await sharp(path.join(ROOT, f)).metadata();
    expect(meta.exif, 'EXIF (may include GPS)').toBeUndefined();
    expect(meta.xmp, 'XMP').toBeUndefined();
    expect(meta.iptc, 'IPTC').toBeUndefined();
  });
});

// ---------------------------------------------------------------------------------------
// 6. No secrets in files git would commit
// ---------------------------------------------------------------------------------------

const SECRET_PATTERNS = [
  { name: 'private key', re: /-----BEGIN (RSA |EC |DSA |OPENSSH |PGP |ENCRYPTED )?PRIVATE KEY( BLOCK)?-----/ },
  { name: 'AWS access key id', re: /\b(AKIA|ASIA)[0-9A-Z]{16}\b/ },
  { name: 'Google API key', re: /\bAIza[0-9A-Za-z_-]{35}\b/ },
  { name: 'GitHub token', re: /\b(gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{50,})\b/ },
  { name: 'Slack token', re: /\bxox[abprs]-[A-Za-z0-9-]{10,}/ },
  { name: 'Stripe live key', re: /\b[sr]k_live_[0-9A-Za-z]{16,}/ },
  { name: 'npm token', re: /\bnpm_[A-Za-z0-9]{36}\b/ },
  { name: 'OpenAI/Anthropic-style key', re: /\bsk-(ant-)?[A-Za-z0-9_-]{32,}/ },
  { name: 'JWT', re: /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/ },
  {
    name: 'hard-coded credential assignment',
    re: /\b(api[_-]?key|apikey|secret|client[_-]?secret|access[_-]?token|auth[_-]?token|password|passwd)\b["']?\s*[:=]\s*["'][^"'\s]{12,}["']/i,
  },
];

const TEXT_EXT = /\.(m?js|cjs|jsx|ts|tsx|json|html|css|md|txt|ya?ml|svg|webmanifest|toml|ini|cfg|sh|env|example)$|(^|\/)\.[a-z]+rc$|(^|\/)\.gitignore$/i;
const SCANNED = (f) => /^(src|scripts|public|\.github|design|tests|docs)\//.test(f) || !f.includes('/');
const secretScanFiles = committable.filter((f) => SCANNED(f) && TEXT_EXT.test(f) && statSync(path.join(ROOT, f)).size < 5_000_000);

describe('no secrets in files git would commit', () => {
  it('scans src/, scripts/, public/ and the root config files', () => {
    expect(secretScanFiles).toContain('package.json');
    expect(secretScanFiles).toContain('index.html');
    expect(secretScanFiles.some((f) => f.startsWith('src/'))).toBe(true);
    expect(secretScanFiles.some((f) => f.startsWith('scripts/'))).toBe(true);
  });
  it.each(SECRET_PATTERNS.map((p) => [p.name, p.re]))('no %s', (_name, re) => {
    const hits = secretScanFiles
      .filter((f) => f !== 'tests/security.test.js') // the patterns themselves live here
      .flatMap((f) => findAll(f, read(f), re));
    expect(hits).toEqual([]);
  });
});

// ---------------------------------------------------------------------------------------
// 7. Supply chain: self-hosted vendor files are exactly what we reviewed
// ---------------------------------------------------------------------------------------

const sha256 = (p) => createHash('sha256').update(readFileSync(path.join(ROOT, p))).digest('hex');

describe('vendor files are pinned (no surprise code or models)', () => {
  const vendor = walk('public/vendor', () => true);
  const fromNpm = (f) => VENDOR_FROM_NPM.find((v) => f.startsWith(v.dir + '/'));

  it.each(vendor.map((f) => [f]))('%s matches its npm package or a pinned hash', (f) => {
    const npm = fromNpm(f);
    if (npm) {
      const twin = path.posix.join(npm.pkgDir, f.slice(npm.dir.length + 1));
      expect(existsSync(path.join(ROOT, twin)), `${twin} not installed: run npm ci`).toBe(true);
      expect(sha256(f), `${f} differs from ${twin}; copy it again from the locked package`).toBe(sha256(twin));
    } else {
      expect(PINNED_VENDOR_FILES[f], `${f} is not pinned in tests/security.test.js`).toBeDefined();
      expect(sha256(f)).toBe(PINNED_VENDOR_FILES[f].sha256);
    }
  });

  it('every pinned file still exists', () => {
    for (const f of Object.keys(PINNED_VENDOR_FILES)) expect(existsSync(path.join(ROOT, f)), f).toBe(true);
  });

  it('package-lock.json resolves every package from the npm registry with an integrity hash', () => {
    const lock = JSON.parse(read('package-lock.json'));
    const bad = Object.entries(lock.packages ?? {})
      .filter(([k, v]) => k && !v.link && v.resolved)
      .filter(([, v]) => !v.resolved.startsWith('https://registry.npmjs.org/') || !v.integrity)
      .map(([k]) => k);
    expect(bad).toEqual([]);
  });
});

describe('beta is crop-only (background removal deferred, Dec 4)', () => {
  it('the 18 MB background-removal button is switched off', async () => {
    const C = await import('../src/config.js');
    expect(C.BG_REMOVE_ENABLED).toBe(false);
  });
});
