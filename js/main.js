/* =====================================================================
   সাধারণ স্ক্রিপ্ট — হেডার, ড্রয়ার, ফুটার, ট্যাববার, কার্ড টেমপ্লেট
   ===================================================================== */

/* ---------- ছোট হেল্পার ---------------------------------------------- */
const $  = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = s => String(s).replace(/[&<>"']/g, c =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/* বাংলা সংখ্যা */
const bnNum = n => LANG === "en" ? String(n) : String(n).replace(/\d/g, d => "০১২৩৪৫৬৭৮৯"[d]);   /* ইংরেজি সাইটে সাধারণ সংখ্যা */

/* বিভাগ বা দলের নাম — "latest" = সর্বশেষ (সব খবর), "country" = সারাদেশ ইত্যাদি */
const catName = slug => slug === "latest" ? T("সর্বশেষ", "Latest")
  : ([...CATEGORIES, ...CAT_GROUPS].find(c => c.slug === slug) || {}).name || slug;
const isGroup = slug => CAT_GROUPS.some(g => g.slug === slug);
const groupOf = slug => (CATEGORIES.find(c => c.slug === slug) || {}).group || "";
const catsInGroup = g => CATEGORIES.filter(c => c.group === g);

/* ---------- খবরের তালিকা (স্টোর থেকে) -------------------------------- */
let POSTS = [];
function refreshPosts() { POSTS = getPosts(); return POSTS; }

const byId  = id => POSTS.find(a => String(a.id) === String(id));
/* একটি বিভাগের খবর; দল হলে ভেতরের সব বিভাগের খবর; "latest" হলে সব খবর */
const inCat = slug => slug === "latest" ? POSTS
  : isGroup(slug) ? POSTS.filter(a => groupOf(a.cat) === slug)
  : POSTS.filter(a => a.cat === slug);
const recent = (n = 6) => POSTS.slice(0, n);
/* সব লিংক আসল ফাইলের দিকে (article.html, category.html) — তাই হোস্টিং, প্রিভিউ সার্ভার,
   Live Server বা ফাইল থেকে সরাসরি খুললেও কাজ করে। খবরের নম্বর (a.no) সার্ভার দেয়;
   নম্বর না থাকা (লোকাল মোডের) খবরে ?id=... চলে। */
const HOME  = "./";                    /* <base href="/"> থাকায় "./" = সাইটের মূল ঠিকানা (/), /index.html নয় */
const link  = a => a.no ? `article/${a.no}` : `article.html?id=${a.id}`;   /* পরিষ্কার লিংক: /article/12 */
/* উপশিরোনাম: তালিকায় সবসময় গাঢ় রক্ত-লাল, খোলা খবরের পাতায় সবসময় গাঢ় নীল (CSS-এ) */
/* অ্যাডমিনে "Show subHeadline?" টিক না থাকলে উপশিরোনাম দেখায় না */
const showSub = a => a.showSub !== false && a.subHeadline && String(a.subHeadline).trim();
const headHtml = a => showSub(a)
  ? `<span class="kick">${esc(String(a.subHeadline).trim())}</span><span class="kick__sep"> / </span>${esc(a.title)}`
  : esc(a.title);
/* খবরের লিংক সাইটে একই ট্যাবে খোলে; শুধু অ্যাডমিন প্যানেল থেকে খোলা হলে নতুন ট্যাবে।
   প্রতিবার খোলায় একটি ভিউ গোনা হয় (article.js)। */
const NEWTAB = /\/admin(71)?(\.html)?\/?$/.test(location.pathname) ? ' target="_blank" rel="noopener"' : "";
const topicLink = slug => `${slug}`;   /* পরিষ্কার লিংক: /dhaka, /sports ... */

/* HTML থেকে প্লেইন টেক্সট (সার্চ ও পড়ার সময় হিসাবের জন্য) */
function plainTextFromHtml(html) {
  const d = document.createElement("div");
  d.innerHTML = String(html || "");
  return d.textContent || "";
}

/* সমৃদ্ধ লেখায় শুধু নির্দিষ্ট কিছু ট্যাগ, অ্যাট্রিবিউট ও স্টাইল অনুমোদিত — সার্ভারও
   (api/posts.php, preview-server.ps1) একই নিয়মে আলাদাভাবে ছাঁকে; এটি দ্বিতীয় স্তরের
   সুরক্ষা এবং লোকাল মোডে একমাত্র সুরক্ষা।
   স্টাইল: শুধু লেখার রং, পটভূমির রং, লেখা সাজানো (বাঁ/মাঝ/ডান/দুই পাশ) ও ইনডেন্ট।
   ছবি: uploads/ বা https:// (লোকাল মোডে data:image)। ভিডিও: শুধু YouTube/Facebook এমবেড। */
const RICH_ALLOWED_TAGS = new Set(["P", "BR", "B", "STRONG", "I", "EM", "U", "S", "STRIKE", "SUB", "SUP", "CODE", "PRE",
  "UL", "OL", "LI", "A", "BLOCKQUOTE", "MARK", "H2", "H3", "H4", "HR", "SPAN", "DIV",
  "IMG", "IFRAME", "TABLE", "THEAD", "TBODY", "TR", "TH", "TD", "FIGURE", "FIGCAPTION"]);   /* FIGURE/FIGCAPTION = লেখার ভেতরের ছবি ও তার নিচের শিরোনাম */
const RICH_DROP_TAGS = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE", "OBJECT", "EMBED", "SVG", "MATH", "FORM", "INPUT", "BUTTON", "SELECT", "TEXTAREA"]);
const RICH_SAFE_IMG = /^(uploads\/[\w.-]+|https:\/\/[^\s"'<>]+|data:image\/(png|jpeg|gif|webp);base64,[a-z0-9+/=]+)$/i;
const RICH_SAFE_VIDEO = /^https:\/\/(www\.youtube(-nocookie)?\.com\/embed\/[\w-]{11}|www\.facebook\.com\/plugins\/video\.php\?[^\s"'<>]+)$/i;
function richStyle(s) {
  return String(s || "").split(";").map(d => {
    const i = d.indexOf(":");
    if (i < 0) return "";
    const prop = d.slice(0, i).trim().toLowerCase(), val = d.slice(i + 1).trim();
    if ((prop === "color" || prop === "background-color") && /^(#[0-9a-f]{3,8}|rgba?\(\s*[\d.\s,%]+\)|[a-z]{3,20})$/i.test(val)) return `${prop}: ${val}`;
    if (prop === "text-align" && /^(left|right|center|justify)$/i.test(val)) return `${prop}: ${val.toLowerCase()}`;
    if ((prop === "padding-left" || prop === "margin-left") && /^\d{1,3}(px|em)$/.test(val)) return `${prop}: ${val}`;
    return "";
  }).filter(Boolean).join("; ");
}
function sanitizeRichHtml(html) {
  const root = document.createElement("div");
  root.innerHTML = String(html || "");
  (function walk(node) {
    Array.from(node.childNodes).forEach(child => {
      if (child.nodeType === 1) {
        const tag = child.tagName;
        if (RICH_DROP_TAGS.has(tag)) { node.removeChild(child); return; }
        walk(child);
        if (!RICH_ALLOWED_TAGS.has(tag)) {
          while (child.firstChild) node.insertBefore(child.firstChild, child);
          node.removeChild(child);
          return;
        }
        const get = n => (child.getAttribute(n) || "").trim();
        const keep = {};
        const style = richStyle(get("style"));
        if (style && tag !== "IMG" && tag !== "IFRAME") keep.style = style;
        if (tag === "A" && /^(https?:|mailto:)/i.test(get("href"))) {
          Object.assign(keep, { href: get("href"), target: "_blank", rel: "noopener noreferrer" });
        }
        if (tag === "IMG") {
          if (!RICH_SAFE_IMG.test(get("src"))) { node.removeChild(child); return; }
          Object.assign(keep, { src: get("src"), alt: get("alt").slice(0, 200), loading: "lazy" });
        }
        if (tag === "IFRAME") {
          if (!RICH_SAFE_VIDEO.test(get("src"))) { node.removeChild(child); return; }
          Object.assign(keep, { src: get("src"), allowfullscreen: "", loading: "lazy", frameborder: "0",
            allow: "accelerometer; encrypted-media; gyroscope; picture-in-picture" });
        }
        if ((tag === "TD" || tag === "TH")) {
          ["colspan", "rowspan"].forEach(n => { if (/^\d{1,2}$/.test(get(n))) keep[n] = get(n); });
        }
        Array.from(child.attributes).forEach(at => child.removeAttribute(at.name));
        Object.entries(keep).forEach(([k, v]) => child.setAttribute(k, v));
      } else if (child.nodeType !== 3) {
        node.removeChild(child);
      }
    });
  })(root);
  return root.innerHTML;
}

/* একটি খবরের সব লেখা এক স্ট্রিংয়ে — সার্চের জন্য, প্রতিটি খবরে একবারই বানানো হয় */
const _searchCache = new WeakMap();
const searchText = a => {
  let v = _searchCache.get(a);
  if (v === undefined) {
    v = [a.title, a.subHeadline, a.excerpt, a.author, catName(a.cat),
         a.district, a.division && divisionName(a.division),
         (a.keywords || []).join(" "),
         a.content ? plainTextFromHtml(a.content) : (a.body || []).join(" ")]
      .filter(Boolean).join(" ").toLowerCase();
    _searchCache.set(a, v);
  }
  return v;
};

/* খবরটির সঙ্গে মেলে এমন ট্যাগ + লেখকের নিজের কীওয়ার্ড */
const tagsFor = a => {
  const t = searchText(a);
  const hits = TAGS.filter(tag => t.includes(tag.toLowerCase()));
  const own = (a.keywords || []).filter(Boolean);
  const merged = [...new Set([...own, ...hits])];
  return merged.length ? merged.slice(0, 5) : [catName(a.cat)];
};

/* যেসব ট্যাগের জন্য অন্তত একটি খবর আছে */
const liveTags = () =>
  TAGS.filter(tag => POSTS.some(a => searchText(a).includes(tag.toLowerCase())));

/* ---------- ছবি: img না থাকলে নকশা করা প্লেসহোল্ডার ------------------- */
/* হালকা, উজ্জ্বল সবুজ-সায়ান-নীল — লাল, বাদামি, বেগুনি নেই */
const PALETTES = [
  ["#3b82f6", "#bfdbfe"], ["#06b6d4", "#a5f3fc"], ["#3b82f6", "#bfdbfe"],
  ["#06b6d4", "#a5f3fc"], ["#3b82f6", "#bfdbfe"], ["#0ea5e9", "#bae6fd"],
  ["#0284c7", "#bae6fd"], ["#0891b2", "#67e8f9"], ["#1d4ed8", "#93c5fd"],
  ["#64748b", "#cbd5e1"]
];

/* id/বিভাগ থেকে একটি ছড়ানো সংখ্যা — কাছাকাছি id হলেও নকশা আলাদা হয় */
function hashSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0) % 997;
}

function imgFor(a) {
  if (a.img) return a.img;
  const seed = hashSeed(String(a.id) + "|" + String(a.cat));
  const [c1] = PALETTES[seed % PALETTES.length];   /* এক রঙের পটভূমি — কোনো রঙের ঢাল (gradient) নেই */
  const step = 34 + (seed % 30), tilt = (seed % 50) - 25, cx = 480 + (seed % 260), cy = 120 + (seed % 200);
  const svg =
`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500">
<defs><pattern id="p" width="${step}" height="${step}" patternUnits="userSpaceOnUse" patternTransform="rotate(${tilt})">
<path d="M0 0H${step}" stroke="#fff" stroke-opacity=".07" stroke-width="2"/></pattern></defs>
<rect width="800" height="500" fill="${c1}"/><rect width="800" height="500" fill="url(#p)"/>
<circle cx="${cx}" cy="${cy}" r="${150 + (seed % 90)}" fill="none" stroke="#fff" stroke-opacity=".14" stroke-width="26"/>
<circle cx="${cx}" cy="${cy}" r="${50 + (seed % 30)}" fill="#fff" fill-opacity=".1"/></svg>`;
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}

/* ---------- লেখার ভেতরে "আরও পড়ুন" কার্ড --------------------------------------
   অ্যাডমিনে খবর লেখার সময় এই সাইটের কোনো খবরের লিংক আলাদা লাইনে বসালে (শুধু লিংক,
   চাইলে উদ্ধৃতিচিহ্নসহ) সেই জায়গাতেই কার্ড দেখায়: ওপরে "আরও পড়ুন", বাক্সে শিরোনাম,
   তারিখ ও ডানে ছোট ছবি। ওপরে, মাঝে বা শেষে — যেখানে লিংক, সেখানেই কার্ড।
   লিংকের রূপ: article.html?n=12, article.html?id=…, …/article/12              */
function newsFromUrl(text) {
  const s = String(text || "").replace(/ /g, " ").trim().replace(/^["'“”‘’«»]+|["'“”‘’«»]+$/g, "").trim();
  if (!s || /\s/.test(s)) return null;
  let u;
  try { u = new URL(s, location.href); } catch { return null; }
  if (!/^https?:$/.test(u.protocol)) return null;
  const pool = POSTS.length ? POSTS : (typeof getPosts === "function" ? getPosts() : []);
  const pretty = u.pathname.match(/\/article\/(\d+)\/?$/);
  const n = pretty ? pretty[1] : /\/article(\.html|-og\.php)?$/.test(u.pathname) ? u.searchParams.get("n") : null;
  const id = !pretty && /\/article(\.html|-og\.php)?$/.test(u.pathname) ? u.searchParams.get("id") : null;
  if (n) return pool.find(a => String(a.no) === n && !a.trashed) || null;
  if (id) return pool.find(a => String(a.id) === id && !a.trashed) || null;
  return null;
}
/* একটি খবরের বাক্স (শিরোনাম, তারিখ, ডানে ছবি) */
function readMoreBox(a) {
  const date = a.createdAt
    ? new Date(a.createdAt).toLocaleDateString("bn-BD", { day: "numeric", month: "long", year: "numeric" }).replace(/,/g, "")
    : (a.time || "");
  return `<a class="rmcard__box" href="${link(a)}"${NEWTAB}><span class="rmcard__txt"><b class="rmcard__h">${headHtml(a)}</b>` +
    `${date ? `<span class="rmcard__date">${esc(date)}</span>` : ""}</span>` +
    `<img class="rmcard__img" src="${imgFor(a)}" alt="" loading="lazy" decoding="async"></a>`;
}
/* এক বা একাধিক খবর → একটি "আরও পড়ুন" অংশ (লেবেল একবার, নিচে পরপর বাক্স) */
function readMoreCard(list) {
  return `<aside class="rmcard" aria-label="${T("আরও পড়ুন", "Read more")}"><span class="rmcard__label">${T("আরও পড়ুন", "Read more")}</span>${list.map(readMoreBox).join("")}</aside>`;
}
/* একটি অনুচ্ছেদে শুধু খবরের লিংক থাকলে (এক বা একাধিক — ফাঁকা জায়গা, কমা বা নতুন লাইনে
   আলাদা) সেই খবরগুলো; অন্য কোনো লেখা থাকলে null — তখন সাধারণ অনুচ্ছেদই থাকে */
function linksOnly(el) {
  const tokens = [];
  let ok = true;
  const walk = node => node.childNodes.forEach(n => {
    if (!ok) return;
    if (n.nodeType === 3) { tokens.push(...n.nodeValue.replace(/ /g, " ").split(/[\s,;|]+/).filter(Boolean)); return; }
    if (n.nodeType !== 1) return;
    if (n.tagName === "BR") return;
    if (n.tagName === "A") { tokens.push(n.getAttribute("href") || ""); return; }
    if (/^(B|STRONG|I|EM|SPAN|U|FONT|SMALL)$/.test(n.tagName)) walk(n); else ok = false;
  });
  walk(el);
  if (!ok || !tokens.length) return null;
  const posts = tokens.map(newsFromUrl);
  return posts.every(Boolean) ? [...new Set(posts)] : null;
}
function embedNewsLinks(html) {
  const root = document.createElement("div");
  root.innerHTML = html;
  root.querySelectorAll("p,div,h2,h3,h4").forEach(el => {
    if (!root.contains(el) || el.closest(".rmcard")) return;
    const posts = linksOnly(el);
    if (posts) el.outerHTML = readMoreCard(posts);
  });
  /* পরপর কয়েকটি লিংক (মাঝে ফাঁকা লাইন থাকলেও) → একটিই "আরও পড়ুন", নিচে সব বাক্স */
  const blank = n => n && /^(P|DIV)$/.test(n.tagName) && !n.textContent.replace(/ /g, " ").trim() && !n.querySelector("img,iframe,video");
  root.querySelectorAll(".rmcard").forEach(card => {
    let prev = card.previousElementSibling;
    const gaps = [];
    while (blank(prev)) { gaps.push(prev); prev = prev.previousElementSibling; }
    if (prev && prev.classList.contains("rmcard")) {
      gaps.forEach(g => g.remove());
      card.querySelectorAll(".rmcard__box").forEach(b => prev.appendChild(b));
      card.remove();
    }
  });
  return root.innerHTML;
}

/* ---------- সঠিক সময় -------------------------------------------------
   পাঠকের কম্পিউটার/ফোনের ঘড়ি ভুল থাকলেও তারিখ ঠিক দেখাতে সময় নেওয়া হয় সাইটের
   সার্ভার থেকে (প্রতিটি উত্তরের "Date" হেডার — হোস্টিং সার্ভারের ঘড়ি ইন্টারনেট টাইম
   সার্ভারের সঙ্গে মেলানো থাকে)। গুগল থেকে সরাসরি সময় পড়তে ব্রাউজার দেয় না, তাই এই পথ।
   তারিখ সবসময় বাংলাদেশ সময়ে (Asia/Dhaka) — কম্পিউটারের টাইম-জোন ভুল থাকলেও।     */
let clockSkew = 0;   /* সার্ভারের সময় − কম্পিউটারের সময় (মিলিসেকেন্ড) */
try { clockSkew = Number(sessionStorage.getItem("db-skew")) || 0; } catch (e) { /* স্টোরেজ বন্ধ */ }
const nowMs = () => Date.now() + clockSkew;

/* আজ বাংলাদেশে কোন তারিখ — Date হিসেবে (দিন/মাস/বছর/বার পড়ার জন্য) */
function dhakaToday() {
  const now = new Date(nowMs());
  try {
    const p = {};
    new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Dhaka", year: "numeric", month: "numeric", day: "numeric" })
      .formatToParts(now).forEach(x => { p[x.type] = x.value; });
    return new Date(+p.year, p.month - 1, +p.day);
  } catch (e) { return now; }   /* খুব পুরোনো ব্রাউজার */
}

/* সার্ভারের ঘড়ির সঙ্গে মিলিয়ে নেওয়া — পেজ খোলার পর একবার; ভুল থাকলে তারিখ বদলে যায়।
   ফল এই ট্যাবে মনে থাকে, তাই পরের পাতায় প্রথম থেকেই ঠিক তারিখ আসে। */
function syncClock() {
  if (location.protocol === "file:") return;
  fetch(location.pathname, { method: "HEAD", cache: "no-store" }).then(r => {
    const t = Date.parse(r.headers.get("Date") || "");
    if (!t) return;
    clockSkew = t - Date.now();
    try { sessionStorage.setItem("db-skew", String(clockSkew)); } catch (e) { /* স্টোরেজ বন্ধ */ }
    $$(".js-today").forEach(el => { el.innerHTML = todayLine(); });
  }).catch(() => { /* অফলাইন — কম্পিউটারের ঘড়িই থাকে */ });
}

/* ---------- আজকের তারিখ (বাংলা) -------------------------------------- */
function bnToday(d = dhakaToday()) {
  if (LANG === "en") {
    const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    return `${days[d.getDay()]}, ${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
  }
  const days = ["রোববার", "সোমবার", "মঙ্গলবার", "বুধবার", "বৃহস্পতিবার", "শুক্রবার", "শনিবার"];
  const months = ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন",
    "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"];
  return `${days[d.getDay()]}, ${bnNum(d.getDate())} ${months[d.getMonth()]} ${bnNum(d.getFullYear())}`;
}

/* হেডারের তারিখ-লাইন: ইংরেজি মাসের তারিখ · বঙ্গাব্দ */
function todayLine() {
  const d = dhakaToday();
  if (LANG === "en") return `<span>${bnToday(d)}</span>`;   /* ইংরেজি সাইটে বঙ্গাব্দ নেই */
  return `<span>${bnToday(d)}</span><span class="dateline__bn">${bnBongabdo(d)}</span>`;
}

/* বঙ্গাব্দ — বাংলাদেশের সংশোধিত বাংলা পঞ্জিকা (২০১৯): ১ বৈশাখ = ১৪ এপ্রিল;
   বৈশাখ–আশ্বিন ৩১ দিন, কার্তিক–মাঘ ও চৈত্র ৩০ দিন, ফাল্গুন ২৯ দিন (অধিবর্ষে ৩০)।
   যেমন: "১৭ কার্তিক, ১৪৩৩ বঙ্গাব্দ" */
function bnBongabdo(d = dhakaToday()) {
  const months = ["বৈশাখ", "জ্যৈষ্ঠ", "আষাঢ়", "শ্রাবণ", "ভাদ্র", "আশ্বিন",
    "কার্তিক", "অগ্রহায়ণ", "পৌষ", "মাঘ", "ফাল্গুন", "চৈত্র"];
  const day = (y, m, n) => Date.UTC(y, m, n) / 864e5;
  const today = day(d.getFullYear(), d.getMonth(), d.getDate());
  let y = d.getFullYear();
  if (today < day(y, 3, 14)) y--;               /* পহেলা বৈশাখের আগে — আগের বঙ্গাব্দ */
  const leap = (y + 1) % 4 === 0 && ((y + 1) % 100 !== 0 || (y + 1) % 400 === 0);
  const lens = [31, 31, 31, 31, 31, 31, 30, 30, 30, 30, leap ? 30 : 29, 30];
  let rest = today - day(y, 3, 14), m = 0;
  while (rest >= lens[m]) rest -= lens[m++];
  return `${bnNum(rest + 1)} ${months[m]}, ${bnNum(y - 593)} বঙ্গাব্দ`;
}

/* ---------- আইকন ------------------------------------------------------ */
const ICON = {
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M6.3 17.7l-1.4 1.4M19.1 4.9l-1.4 1.4"/></svg>',
  moon: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M21 12.8A9 9 0 1111.2 3 7 7 0 0021 12.8z"/></svg>',
  menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 6h16M4 12h11M4 18h16"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>',
  lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 018 0v3"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V5h6v2M7 7l1 13h8l1-13"/></svg>',
  edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1.2"/><circle cx="4.5" cy="12" r="1.2"/><circle cx="4.5" cy="18" r="1.2"/></svg>',
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l9-7 9 7"/><path d="M5 10v10h5v-6h4v6h5V10"/></svg>',
  grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/></svg>',
  chev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2z"/><path d="M4 21V5"/></svg>',
  eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="M8.2 10.8l7.6-4.4M8.2 13.2l7.6 4.4"/></svg>',
  copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 00-2-2H6a2 2 0 00-2 2v8a2 2 0 002 2h2"/></svg>',
  image: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/></svg>',
  logout: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/></svg>',
  news: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h13v14H6a2 2 0 01-2-2z"/><path d="M17 9h3v8a2 2 0 01-2 2"/><path d="M7 9h7M7 13h7M7 16h4"/></svg>',
  fb: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M14 9h3V6h-3c-2.2 0-4 1.8-4 4v2H8v3h2v7h3v-7h3l1-3h-4v-2c0-.6.4-1 1-1z"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M17.5 3h3l-6.6 7.6L21.7 21h-6l-4.7-6.1L5.6 21h-3l7-8.1L2.6 3h6.2l4.3 5.6L17.5 3zm-1 16h1.6L7.6 4.7H5.9L16.5 19z"/></svg>',
  wa: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 00-8.6 15.1L2 22l5-1.3A10 10 0 1012 2zm0 18.2a8.2 8.2 0 01-4.2-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1112 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 01-3.3-2.9c-.3-.4.3-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 00-.7.3 2.9 2.9 0 00-.9 2.2 5 5 0 001 2.7 11.5 11.5 0 004.4 3.9c1.6.7 2.3.8 3.1.6a2.7 2.7 0 001.8-1.2 2.2 2.2 0 00.2-1.2c-.1-.2-.3-.3-.5-.4z"/></svg>',
  yt: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M22 12s0-3.2-.4-4.7a2.5 2.5 0 00-1.8-1.8C18.3 5 12 5 12 5s-6.3 0-7.8.5a2.5 2.5 0 00-1.8 1.8C2 8.8 2 12 2 12s0 3.2.4 4.7c.2.9.9 1.6 1.8 1.8C5.7 19 12 19 12 19s6.3 0 7.8-.5a2.5 2.5 0 001.8-1.8C22 15.2 22 12 22 12zM10 15V9l5.2 3L10 15z"/></svg>',
  mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
  cal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
  bold: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 4h7a3.5 3.5 0 010 7H6zM6 11h8a3.5 3.5 0 010 7H6z"/></svg>',
  italic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M10 4h6M6 20h6M13 4l-4 16"/></svg>',
  underline: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 4v6a6 6 0 0012 0V4M5 20h14"/></svg>',
  highlight: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11l-6 6v3h9l3-3"/><path d="M22 12l-4.6 4.6a2 2 0 01-2.8 0l-5.2-5.2a2 2 0 010-2.8L14 4"/></svg>',
  heading: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M5 5v14M14 5v14M5 12h9M18 10l2-1v10"/></svg>',
  ms: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.4 2 2 6.1 2 11.6c0 2.9 1.2 5.4 3.1 7.1V22l2.9-1.6c1.2.3 2.6.5 4 .5 5.6 0 10-4.1 10-9.6S17.6 2 12 2zm1 12.9l-2.6-2.7-5 2.7 5.5-5.8 2.6 2.7 4.9-2.7-5.4 5.8z"/></svg>',
  tg: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M21.9 4.3l-3.1 14.7c-.2 1-.8 1.3-1.7.8l-4.7-3.5-2.3 2.2c-.3.3-.5.5-1 .5l.3-4.8 8.8-7.9c.4-.3-.1-.5-.6-.2L6.7 12.9 2 11.4c-1-.3-1-1 .2-1.5L20.6 2.8c.9-.3 1.6.2 1.3 1.5z"/></svg>',
  li: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4.98 3.5a2.5 2.5 0 11-.02 5 2.5 2.5 0 01.02-5zM3 9h4v12H3zM9 9h3.8v1.7h.1c.5-1 1.8-2 3.7-2 4 0 4.7 2.6 4.7 6V21h-4v-5.6c0-1.3 0-3-1.9-3s-2.2 1.5-2.2 3V21H9z"/></svg>',
  mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>',
  ext: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5"/></svg>',
  upload: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8z"/><path d="M14 3v5h5M12 18v-6M9 14.5l3-3 3 3"/></svg>',
  device: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M2 20h20"/></svg>',
  dropper: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 5.5l4 4M17 3.5a2.1 2.1 0 013 3L18.5 8l-3-3zM15.5 5L5 15.5V19h3.5L19 8.5"/></svg>',
  palette: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a9 9 0 100 18c1.1 0 1.7-.9 1.7-1.8 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-1 .8-1.8 1.8-1.8H16a5 5 0 005-5C21 6.1 17 3 12 3z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7.5" r="1"/><circle cx="14.5" cy="7.5" r="1"/></svg>',
  ul: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/><path d="M9 6h11M9 12h11M9 18h11"/></svg>',
  ol: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6h11M9 12h11M9 18h11M4 5v3M4 8H3M4 12.5h1.5a.7.7 0 010 1.4H4M4 14v.5h1.5v.5H4v1h2"/></svg>',
  quote2: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 7a4 4 0 00-4 4v6h6v-6H6a2 2 0 012-2V7zM17 7a4 4 0 00-4 4v6h6v-6h-3a2 2 0 012-2V7z"/></svg>',
  link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 15l6-6M10 6l1-1a4 4 0 015.7 5.7l-1.4 1.4M14 18l-1 1A4 4 0 017.3 13.3l1.4-1.4"/></svg>',
  unlink: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 15l6-6M10 6l1-1a4 4 0 015.7 5.7l-1.4 1.4M14 18l-1 1A4 4 0 017.3 13.3l1.4-1.4M4 4l16 16"/></svg>',
  undo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10h9a5 5 0 010 10H9M4 10l4-4M4 10l4 4"/></svg>',
  star: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l2.9 6.5L22 9.3l-5.2 4.8L18.2 21 12 17.3 5.8 21l1.4-6.9L2 9.3l7.1-.8z"/></svg>',
  pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s7-6.5 7-11.5A7 7 0 105 9.5C5 14.5 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.3"/></svg>',
  hash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M5 9h14M5 15h14M10 4L8 20M16 4l-2 16"/></svg>',
  bolt: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M13 2L4 14h7l-1 8 9-12h-7z"/></svg>',
  quoteBig: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M9.6 6C6.5 7.3 4.5 9.9 4.5 13.4V18h5.6v-5.4H7.3c0-1.9 1.1-3.4 3.1-4.3zM19.1 6c-3.1 1.3-5.1 3.9-5.1 7.4V18h5.6v-5.4h-2.8c0-1.9 1.1-3.4 3.1-4.3z"/></svg>'
};

ICON.chevL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg>';

/* ---------- হেডার: ডেটলাইন, নামফলক, দুই রেখার নেভ ---------------------- */

/* লোগোর বদলে নামের প্রথম অক্ষর দিয়ে বানানো চিহ্ন (যুক্তাক্ষর/কার ঠিক রেখে) */
const brandMark = () => {
  let first = SITE.name.charAt(0);
  try { first = new Intl.Segmenter("bn", { granularity: "grapheme" }).segment(SITE.name)[Symbol.iterator]().next().value.segment; } catch (e) { /* পুরোনো ব্রাউজার */ }
  return `<span class="mark" aria-hidden="true">${esc(first)}</span>`;
};

const isHomePage = active => active === null && /\/(index\.html)?$/.test(location.pathname);

/* ওপরের মেনু (data.js-এর MENU ক্রমে) — দলের পাশে ▾, মাউস রাখলে/ফোকাসে ভেতরের বিভাগ খোলে।
   চলতি পাতার বিভাগ ভেতরে থাকলে দলটিও রঙিন (is-active)। ফোনে দলে চাপলে দলের পাতা খোলে,
   ভেতরের বিভাগগুলো পাশের ☰ মেনুতে থাকে। */
function menuItems(active, forDrawer) {
  const on = slug => slug === active || (isGroup(slug) && groupOf(active) === slug);
  const a = (href, name, slug, cls = "") => {
    const c = [cls, slug && on(slug) ? "is-active" : ""].filter(Boolean).join(" ");
    return `<a href="${href}"${slug && !isGroup(slug) && slug !== "latest" ? catAttr(slug) : ""}${c ? ` class="${c}"` : ""}${slug === active ? ' aria-current="page"' : ""}>${name}</a>`;
  };
  return MENU.map(m => {
    if (typeof m === "object") return a(m.href, m.name, "");
    if (isGroup(m)) {
      const kids = catsInGroup(m).map(c => a(topicLink(c.slug), c.name, c.slug, forDrawer ? "menu__sub" : "")).join("");
      return forDrawer
        ? a(topicLink(m), catName(m), m) + kids
        : `<div class="mainnav__dd">${a(topicLink(m), `${catName(m)}<i class="mainnav__caret" aria-hidden="true"></i>`, m, "mainnav__parent")}<div class="mainnav__drop">${kids}</div></div>`;
    }
    return a(topicLink(m), catName(m), m);
  }).join("");
}

function buildHeader(active) {
  const home = isHomePage(active);
  const navLinks = menuItems(active, false);
  const menuLinks = menuItems(active, true);

  return `
  <div class="mini" id="mini">
    <div class="wrap mini__in">
      <button class="iconbtn js-menu" type="button" aria-label="${T("মেনু", "Menu")}">${ICON.menu}</button>
      <a class="mini__name" href="${HOME}">${brandMark()}<span class="notranslate" translate="no">${SITE.name}</span></a>
      <div class="mini__right">
        <button class="iconbtn js-search-toggle" type="button" aria-label="${T("খুঁজুন", "Search")}">${ICON.search}</button>
      </div>
    </div>
    <div class="progress" id="readProgress" aria-hidden="true"></div>
  </div>

  <header class="press">
    <div class="wrap">
      <div class="dateline">
        <span class="dateline__date">${ICON.cal}<span class="dateline__today js-today">${todayLine()}</span></span>
        <span class="dateline__right">
          ${langSwitch()}
          <button class="iconbtn js-search-toggle" type="button" aria-label="${T("খুঁজুন", "Search")}">${ICON.search}</button>
          <button class="iconbtn js-menu" type="button" aria-label="${T("সব বিভাগ", "All sections")}">${ICON.menu}</button>
        </span>
      </div>
      <div class="nameplate">
        <button class="iconbtn nameplate__tools js-menu" type="button" aria-label="${T("মেনু", "Menu")}">${ICON.menu}</button>
        <a class="nameplate__brand" href="${HOME}">
          ${brandMark()}
          <span class="nameplate__name notranslate" translate="no">${SITE.name}</span>
        </a>
        <button class="iconbtn nameplate__tools js-search-toggle" type="button" aria-label="${T("খুঁজুন", "Search")}">${ICON.search}</button>
      </div>
    </div>
    <nav class="mainnav" aria-label="${T("বিভাগ", "Sections")}">
      <div class="wrap mainnav__in" id="navLinks">
        ${navLinks}
      </div>
      <!-- ফোনে: নীল বারে শুধু ☰ (সব বিভাগ) আর সার্চ — বিভাগের লিংকগুলো ☰ মেনুর ভেতরে -->
      <div class="wrap mainnav__mobile">
        <button class="mainnav__btn js-menu" type="button" aria-label="${T("সব বিভাগ", "All sections")}">${ICON.menu}<span>${T("সব বিভাগ", "All sections")}</span></button>
        <button class="mainnav__btn js-search-toggle" type="button" aria-label="${T("খুঁজুন", "Search")}">${ICON.search}</button>
      </div>
    </nav>
    <div class="searchbar" id="searchbar">
      <div class="wrap">
        <form class="js-search" role="search">
          <input type="search" id="searchInput" placeholder="Search" aria-label="${T("খবর খুঁজুন", "Search news")}" enterkeyhint="search">
          <button class="btn btn--primary" type="submit">${ICON.search}<span>${T("খুঁজুন", "Search")}</span></button>
        </form>
      </div>
    </div>
  </header>

  <div class="menu" id="menu" aria-hidden="true" role="dialog" aria-modal="true" aria-label="${T("সব বিভাগ", "All sections")}">
   <div class="menu__panel">
    <div class="wrap menu__top">
      <b>${T("সব বিভাগ", "All sections")}</b>
      <button class="iconbtn" type="button" data-close aria-label="${T("বন্ধ করুন", "Close")}">${ICON.close}</button>
    </div>
    <div class="menu__body">
      <div class="wrap">
        <form class="js-search" role="search">
          <input type="search" placeholder="Search" aria-label="${T("খবর খুঁজুন", "Search news")}" enterkeyhint="search">
          <button class="iconbtn" type="submit" aria-label="${T("খুঁজুন", "Search")}">${ICON.search}</button>
        </form>
        <div class="menu__grid">
          <a href="${HOME}"${home ? ' class="is-active"' : ""}>${T("প্রচ্ছদ", "Home")}</a>
          ${menuLinks}
        </div>
      </div>
    </div>
   </div>
  </div>`;
}

/* ---------- ফুটার ----------------------------------------------------- */
/* শুধু যেগুলোর ঠিকানা data.js-এ দেওয়া আছে — খালি লিংকের আইকন দেখানো হয় না */
function socialLinks() {
  const items = [["facebook", T("ফেসবুক", "Facebook"), ICON.fb], ["x", T("এক্স", "X"), ICON.x], ["youtube", T("ইউটিউব", "YouTube"), ICON.yt]]
    .filter(([key]) => /^https?:\/\//.test(SITE[key] || ""));
  if (!items.length) return "";
  return `<span class="footer__social">${items.map(([key, label, icon]) =>
    `<a href="${esc(SITE[key])}" target="_blank" rel="noopener" aria-label="${label}">${icon}</a>`).join("")}</span>`;
}

/* ফোন নম্বর — প্রতিটি চাপলে কল (tel:), মাঝে " - " */
function phoneLinks() {
  const list = Array.isArray(SITE.phones) && SITE.phones.length ? SITE.phones : [SITE.phone];
  return list.filter(n => n && n !== "—").map(n => `<a class="tel" href="tel:${esc(String(n).replace(/[^\d+]/g, ""))}">${esc(n)}</a>`).join(" - ") || "—";
}

function buildFooter() {
  return `
  <footer class="footer">
    <div class="wrap">
      <a class="footer__name notranslate" translate="no" href="${HOME}">${brandMark()}${SITE.name}</a>
      <nav class="footer__nav" aria-label="${T("বিভাগ", "Sections")}">
        ${MENU.map(m => typeof m === "object" ? `<a href="${m.href}">${m.name}</a>`
          : `<a href="${topicLink(m)}"${isGroup(m) || m === "latest" ? "" : catAttr(m)}>${catName(m)}</a>`).join("")}
      </nav>
      <div class="footer__info">
        <p><span class="footer__item">${T("সম্পাদক :", "Editor:")} <b class="notranslate" translate="no">${esc(SITE.editorName)}</b></span>
          <span class="footer__dot" aria-hidden="true">·</span>
          <span class="footer__item">${T("প্রকাশক :", "Publisher:")} <b class="notranslate" translate="no">${esc(SITE.publisherName)}</b></span></p>
        <p>${T("ঠিকানা", "Address")}: <span class="notranslate" translate="no">${esc(SITE.address)}</span></p>
        <p><span class="footer__item">${T("ফোন", "Phone")}: <span class="notranslate" translate="no">${phoneLinks()}</span></span>
          <span class="footer__dot" aria-hidden="true">·</span>
          <span class="footer__item">${T("ইমেইল", "Email")}: <a href="mailto:${SITE.email}">${SITE.email}</a></span></p>
        ${socialLinks()}
      </div>
      <div class="footer__copy">
        <span>© ${bnNum(dhakaToday().getFullYear())} ${SITE.name} — ${T("সর্বস্বত্ব সংরক্ষিত।", "All rights reserved.")}</span>
      </div>
    </div>
  </footer>
  <button class="totop" id="toTop" type="button" aria-label="${T("উপরে যান", "Back to top")}">${ICON.up}<span>${T("উপরে", "Top")}</span></button>`;
}

/* ---------- খবরের টেমপ্লেট --------------------------------------------
   কার্ড নয় — পত্রিকার মতো: শিরোনামই লিংক, কলাম রেখা দিয়ে আলাদা।        */
const whenOf = a => esc(a.time || timeAgo(a.createdAt));

/* প্রতিটি বিভাগের নিজস্ব রং — data-cat দেখে CSS রং বসায় (style.css-এর "বিভাগের রং") */
const catAttr = slug => slug ? ` data-cat="${esc(slug)}"` : "";

/* খবরের ট্যাগ — ক্রম: এক্সক্লুসিভ / অনুসন্ধান আগে, তারপর বিভাগ (ঢাকা, খুলনা...)।
   বিভাগ এক্সক্লুসিভ বা অনুসন্ধান হলে অঞ্চলের "প্রশাসনিক বিভাগ" থেকে বিভাগের ট্যাগ বসে। */
const catChip = slug => `<a class="label" href="${topicLink(slug)}"${catAttr(slug)}>${catName(slug)}</a>`;
function kickTags(a) {
  const tags = [];
  if (a.exclusive && a.cat !== "exclusive") tags.push(`<span class="label ex">${ICON.star}${T("এক্সক্লুসিভ", "Exclusive")}</span>`);
  tags.push(catChip(a.cat));
  if ((a.cat === "exclusive" || a.cat === "investigation") && a.division && CATEGORIES.some(c => c.slug === a.division)) {
    tags.push(catChip(a.division));
  }
  return tags.join("");
}

/* খবরের কার্ডে শিরোনামের ওপরের ছোট ট্যাগ (ঢাকা, এক্সক্লুসিভ, অনুসন্ধান…) আর দেখানো হয় না */
const kickFor = () => "";

/* ছবির ওপর কোনো লেখা/ট্যাগ বসে না — এক্সক্লুসিভ চিহ্ন শিরোনামের ওপরের ট্যাগেই থাকে */
const imgBlock = (a, eager) =>
  `<a class="st__img" href="${link(a)}"${NEWTAB} tabindex="-1" aria-hidden="true"><img src="${imgFor(a)}" alt="" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"></a>`;

/* খবরের নিচে শুধু সময়। পড়ার সংখ্যা (ভিউ) গোনা হয়, কিন্তু সাইটে দেখানো হয় না —
   শুধু অ্যাডমিন প্যানেলে (Total Hit, ড্যাশবোর্ড) */
const metaFor = a => `<div class="st__meta"><span>${whenOf(a)}</span></div>`;

/* size: xl | lg | md | sm ; img: ছবি দেখাবে কি না ; dek: সারাংশ দেখাবে কি না */
function story(a, { size = "md", img = true, dek = false, eager = false, center = false, cls = "" } = {}) {
  return `<article class="st st--${size}${center ? " st--center" : ""} ${cls}">
    ${img ? imgBlock(a, eager) : ""}
    ${kickFor(a)}
    <h3 class="st__h"><a href="${link(a)}"${NEWTAB}>${headHtml(a)}</a></h3>
    ${dek && a.excerpt ? `<p class="st__dek">${esc(a.excerpt)}</p>` : ""}
    ${metaFor(a, size !== "sm")}
  </article>`;
}

/* আনুভূমিক ফিচার — বাঁয়ে ছবি, ডানে বড় শিরোনাম ও সারাংশ */
function feature(a, eager = false) {
  return `<article class="ft">
    ${imgBlock(a, eager)}
    <div class="ft__text">
      ${kickFor(a)}
      <h3 class="st__h" style="font-size:clamp(1.4rem,2.4vw,1.95rem);font-weight:800;line-height:1.25"><a href="${link(a)}"${NEWTAB}>${headHtml(a)}</a></h3>
      ${a.excerpt ? `<p class="st__dek">${esc(a.excerpt)}</p>` : ""}
      ${metaFor(a)}
    </div>
  </article>`;
}

/* প্রচ্ছদের ওপরের খবরের জায়গা: ১ = বড় প্রধান খবর, ২–৫ = পাশের চারটি, ৬–৯ = নিচের সারি।
   অ্যাডমিনে "Is Lead?" দিয়ে যে খবরকে যে নম্বরে বসানো হয় সেটি সেখানেই থাকে; একই নম্বরে
   দুটি হলে যেটি সবশেষে এডিট/পোস্ট হয়েছে সেটি সেখানে, অন্যটি পরের খালি জায়গায়।
   বাকি জায়গাগুলো নতুন খবর দিয়ে (নতুনটা আগে) পূরণ হয়। */
const LEAD_SLOTS = 9;
const leadPosOf = p => p.isLead ? Math.min(LEAD_SLOTS, Math.max(1, parseInt(p.leadPos, 10) || 1)) : 0;
function topNews(posts) {
  const slots = new Array(LEAD_SLOTS).fill(null);
  const touched = p => p.updatedAt || p.createdAt || 0;
  posts.filter(leadPosOf)
    .sort((a, b) => leadPosOf(a) - leadPosOf(b) || touched(b) - touched(a))
    .forEach(p => {
      let i = leadPosOf(p) - 1;
      while (i < LEAD_SLOTS && slots[i]) i++;
      if (i < LEAD_SLOTS) slots[i] = p;
    });
  const placed = new Set(slots.filter(Boolean));
  const rest = posts.filter(p => !placed.has(p));
  let k = 0;
  for (let i = 0; i < LEAD_SLOTS; i++) if (!slots[i]) slots[i] = rest[k++] || null;
  return slots.filter(Boolean);
}

/* ছবির ওপর শিরোনাম (প্রচ্ছদের প্রথম সারি) — লেখার পেছনে নিচ থেকে কালো গ্রেডিয়েন্ট,
   তাই যেকোনো ছবিতেই সাদা লেখা পড়া যায়। ছবির ওপর কোনো ট্যাগ (এক্সক্লুসিভ ইত্যাদি) বসে না।
   lead = বড় প্রধান খবর। */
function overCard(a, { lead = false, eager = false } = {}) {
  return `<article class="ov${lead ? " ov--lead" : ""}"${catAttr(a.cat)}>
    <a class="ov__link" href="${link(a)}"${NEWTAB}>
      <img src="${imgFor(a)}" alt="" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">
      <span class="ov__text"><span class="ov__h">${headHtml(a)}</span></span>
    </a>
  </article>`;
}

/* টেক্সট-শুধু ব্রিফ (সময় + শিরোনাম) */
const brief = a => `<a class="br" href="${link(a)}"${NEWTAB}><time>${whenOf(a)}</time><span>${headHtml(a)}</span></a>`;

/* আর্কাইভ সারি — বিভাগ/সার্চ পেজের নিচের তালিকা */
function indexRow(a) {
  const d = a.createdAt ? new Date(a.createdAt) : null;
  const months = T(["জানু", "ফেব্রু", "মার্চ", "এপ্রি", "মে", "জুন", "জুলা", "আগ", "সেপ্টে", "অক্টো", "নভে", "ডিসে"],
    ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]);
  return `<div class="ix">
    <div class="ix__when">${d ? `<b>${bnNum(d.getDate())}</b>${months[d.getMonth()]} ${bnNum(d.getFullYear())}` : whenOf(a)}</div>
    <div class="st">
      ${kickFor(a)}
      <h3 class="st__h"><a href="${link(a)}"${NEWTAB}>${headHtml(a)}</a></h3>
      ${a.excerpt ? `<p class="st__dek">${esc(a.excerpt)}</p>` : ""}
      ${metaFor(a)}
    </div>
    ${imgBlock(a, false)}
  </div>`;
}

/* ভিডিও গ্যালারির কার্ড — থাম্বনেইল (না থাকলে রঙিন পটভূমি), প্লে চিহ্ন */
function videoCard(v) {
  const th = videoThumb(v), href = `videos?id=${v.id}`;
  return `<article class="st vd" data-vid="${v.id}">
    <a class="st__img gthumb" href="${href}">${th ? `<img src="${esc(th)}" alt="" loading="lazy" decoding="async">` : ""}
      <span class="vd__play"><span>${ICON.play}</span>${v.video.kind === "youtube" ? "YouTube" : "Facebook"}</span></a>
    <h3 class="st__h"><a href="${href}">${esc(v.title)}</a></h3>
    <div class="st__meta"><span>${timeAgo(v.createdAt)}</span></div>
  </article>`;
}

/* ফটো অ্যালবামের কার্ড — প্রচ্ছদ ছবি, ছবির সংখ্যা */
function albumCard(a) {
  const href = `gallery?id=${a.id}`;
  return `<article class="st ph" data-album="${a.id}">
    <a class="st__img gthumb" href="${href}"><img src="${esc(a.photos[0])}" alt="" loading="lazy" decoding="async">
      <span class="ph__count">${ICON.image}${bnNum(a.photos.length)}</span></a>
    <h3 class="st__h"><a href="${href}">${esc(a.title)}</a></h3>
    <div class="st__meta"><span>${timeAgo(a.createdAt)}</span></div>
  </article>`;
}

function opinionCard(a) {
  const who = String(a.author || T("নিজস্ব প্রতিবেদক", "Staff Reporter")).trim();
  return `<article class="op">
    <span class="op__face" aria-hidden="true">${esc(who.charAt(0))}</span>
    <div class="st">
      <div class="op__who">${esc(who)}</div>
      <h3 class="st__h"><a href="${link(a)}"${NEWTAB}>${headHtml(a)}</a></h3>
      ${a.excerpt ? `<p class="st__dek">${esc(a.excerpt)}</p>` : ""}
    </div>
  </article>`;
}

/* "সাম্প্রতিক খবর" — ১, ২, ৩… নম্বর দেওয়া শিরোনামের তালিকা (বিভাগের পাতার পাশে) */
function recentList(list, n = 6, title = T("সাম্প্রতিক খবর", "Recent news")) {
  const items = list.slice(0, n);
  if (!items.length) return "";
  return `<span class="label">${title}</span><ol class="rl">${items.map((a, i) => `
    <li${catAttr(a.cat)}><a class="rl__item" href="${link(a)}"${NEWTAB}>
      <span class="rl__num" aria-hidden="true">${bnNum(i + 1)}</span>
      <span><span class="rl__title">${headHtml(a)}</span>
        <span class="rl__meta">${catName(a.cat)} · ${whenOf(a)}</span></span>
    </a></li>`).join("")}</ol>`;
}

/* আলোচিত বিষয় — স্ল্যাশ দিয়ে আলাদা শব্দের সারি */
function topicsStrip() {
  const tags = liveTags();
  if (!tags.length) return "";
  return `<div class="topics"><span class="label">${T("আলোচিত", "Trending")}</span>${tags.map(t =>
    `<a href="search?q=${encodeURIComponent(t)}">${esc(t)}</a>`).join("")}</div>`;
}

function emptyBox(title, text, withHome = false) {
  return `<div class="empty">
    <h3>${title}</h3><p>${text}</p>
    ${withHome ? `<p style="margin-top:22px;font-style:normal"><a class="btn btn--primary" href="${HOME}">${T("প্রচ্ছদে ফিরুন", "Back to home")}</a></p>` : ""}
  </div>`;
}

function deskHead(title, moreHref, moreText = T("সব খবর", "All news")) {
  return `<div class="desk"><h2>${title}</h2>
    ${moreHref ? `<a class="desk__more" href="${moreHref}">${moreText}${ICON.arrow}</a>` : ""}</div>`;
}

/* ---------- থিম — সবসময় লাইট (থিম বদলের সুবিধা নেই) ----------------------------
   আগে কেউ ডার্ক থিম বা অন্য রং বেছে থাকলে তা মুছে লাইটে ফেরানো হয়। */
function initTheme() {
  document.documentElement.setAttribute("data-theme", "light");
  document.documentElement.removeAttribute("data-accent");
  const old = document.getElementById("accentVars");
  if (old) old.remove();
  ["db-theme", "db-accent", "db-accent-css"].forEach(k => safeStore.del(k));
}

function initNav() {
  /* পূর্ণ পর্দার মেনু */
  const menu = $("#menu");
  let lastFocus = null;
  const openMenu = () => {
    lastFocus = document.activeElement;
    menu.classList.add("is-open");
    menu.setAttribute("aria-hidden", "false");
    document.body.classList.add("no-scroll");
    /* সার্চ ঘরে নিজে থেকে কার্সর বসে না (ফোনে কিবোর্ড খুলে যেত) — বন্ধ বোতামে ফোকাস;
       পাঠক সার্চ ঘরে চাপলে বা সার্চ আইকনে চাপলে তবেই কিবোর্ড আসে */
    setTimeout(() => $("[data-close]", menu).focus({ preventScroll: true }), 80);
  };
  const closeMenu = () => {
    menu.classList.remove("is-open");
    menu.setAttribute("aria-hidden", "true");
    document.body.classList.remove("no-scroll");
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  };
  $$(".js-menu").forEach(b => b.addEventListener("click", openMenu));
  $$("[data-close]", menu).forEach(b => b.addEventListener("click", closeMenu));
  menu.addEventListener("click", e => { if (e.target === menu) closeMenu(); });   // প্যানেলের বাইরে চাপলে বন্ধ
  addEventListener("keydown", e => { if (e.key === "Escape" && menu.classList.contains("is-open")) closeMenu(); });

  /* সার্চ — যে আইকনে চাপা হয় ঠিক তার বাঁ পাশে ঘরটি ডান থেকে বাঁয়ে বেরিয়ে আসে
     (ফোন ও কম্পিউটারে একই)। আবার আইকনে, বাইরে চাপলে বা Esc-এ বন্ধ হয়।
     ছোট (ভেসে থাকা) হেডারের আইকনে চাপলে আগে ওপরে উঠে মূল হেডারের আইকনের পাশে খোলে। */
  const bar = $("#searchbar");
  let anchor = null;
  const visibleToggle = () => $$(".press .js-search-toggle").find(t => t.getClientRects().length);
  const place = btn => {
    const r = btn.getBoundingClientRect();
    /* ফোনের নীল বারে ঘরটি "☰ সব বিভাগ" বোতাম ঢাকে না — বোতামের ডান পাশ থেকে আইকন পর্যন্ত */
    const menuBtn = btn.closest(".mainnav__mobile")?.querySelector(".js-menu");
    const minLeft = menuBtn ? menuBtn.getBoundingClientRect().right + 10 : 8;
    const w = Math.max(110, Math.min(320, r.left - 6 - minLeft));   /* আইকনের বাঁয়ে যতটা জায়গা আছে */
    const h = matchMedia("(max-width:760px)").matches ? 34 : 40;
    bar.style.setProperty("--sw", `${w}px`);
    bar.style.top = `${r.top + scrollY + (r.height - h) / 2}px`;
    bar.style.left = `${r.left + scrollX - w - 6}px`;
  };
  const closeSearch = () => { bar.classList.remove("is-open"); anchor = null; };
  const openSearch = btn => {
    anchor = btn;
    place(btn);
    bar.classList.add("is-open");
    setTimeout(() => $("#searchInput").focus({ preventScroll: true }), 60);
  };
  $$(".js-search-toggle").forEach(b => b.addEventListener("click", e => {
    e.stopPropagation();
    if (b.closest(".mini")) {
      scrollTo({ top: 0, behavior: "smooth" });
      setTimeout(() => { const t = visibleToggle(); if (t) openSearch(t); }, 350);
      return;
    }
    if (bar.classList.contains("is-open") && anchor === b) closeSearch();
    else openSearch(b);
  }));
  document.addEventListener("click", e => {
    if (bar.classList.contains("is-open") && !bar.contains(e.target)) closeSearch();
  });
  addEventListener("keydown", e => { if (e.key === "Escape" && bar.classList.contains("is-open")) closeSearch(); });
  addEventListener("resize", () => { if (anchor) place(anchor); });

  /* সক্রিয় বিভাগটি ছোট পর্দায় স্ক্রল করে দৃশ্যমান রাখা */
  const links = $("#navLinks"), act = links && $(".is-active", links);
  if (act && links.scrollWidth > links.clientWidth) {
    links.scrollLeft = act.offsetLeft - links.clientWidth / 2 + act.offsetWidth / 2;
  }

  /* নামফলক পেরিয়ে গেলে ওপরে ছোট হেডার */
  const mini = $("#mini"), nav = $(".press");   /* ফোনে নেভ লুকানো থাকে, তাই পুরো হেডার পেরোলে */
  if (mini && nav) {
    const check = () => mini.classList.toggle("is-on", nav.getBoundingClientRect().bottom < 0);
    addEventListener("scroll", check, { passive: true });
    check();
  }
}

function initSearch() {
  $$(".js-search").forEach(form => form.addEventListener("submit", e => {
    e.preventDefault();
    const input = $("input", form);
    const q = input.value.trim();
    if (q) location.href = `search?q=${encodeURIComponent(q)}`;
    else input.focus();
  }));
}

function initToTop() {
  const b = $("#toTop");
  if (!b) return;
  addEventListener("scroll", () => b.classList.toggle("is-on", scrollY > 900), { passive: true });
  b.addEventListener("click", () => scrollTo({ top: 0, behavior: "smooth" }));
}

/* পেছনে সার্ভার থেকে নতুন তালিকা এলে পেজ নিজে থেকে আবার আঁকে */
function watchPosts(renderFn) {
  onPostsChanged(() => { refreshPosts(); renderFn(); });
}

/* পেজ বদলের গতি: Chrome/Edge-এ লিংকের ওপর মাউস নিলে পরের পেজ আগেই তৈরি হয়
   (prerender)। যে ব্রাউজার এটি জানে না সেখানে কিছুই ঘটে না। অ্যাডমিনে চালু হয় না। */
const onAdminPage = () => /\/admin(71)?(\.html)?\/?$/.test(location.pathname);

function enableInstantNav() {
  if (onAdminPage()) return;
  if (!(window.HTMLScriptElement && HTMLScriptElement.supports && HTMLScriptElement.supports("speculationrules"))) return;
  const s = document.createElement("script");
  s.type = "speculationrules";
  /* সব লিংকের HTML আগেভাগে নামিয়ে রাখা (হালকা), আর মাউস রাখলে/চাপ দিলে পুরো পেজ
     আগেই তৈরি — ক্লিকের পর পরের পেজ ০.৩–০.৫ সেকেন্ডের মধ্যে খোলে */
  const where = { and: [{ href_matches: "/*" }, { not: { selector_matches: "[href*='admin']" } }] };
  s.textContent = JSON.stringify({
    prefetch:  [{ where, eagerness: "eager" }],
    prerender: [{ where, eagerness: "moderate" }]
  });
  document.head.appendChild(s);
}

/* ---------- দুই ট্যাব: ইংরেজি সাইট ⇄ বাংলা সাইট -----------------------------------
   প্রতিটি ট্যাবের একটা নাম থাকে (ইংরেজি "bl-en", বাংলা "bl-bn")। বোতাম চাপলে সেই নামের
   ট্যাব খোলা থাকলে সেখানে চলে যায় — পাতা আবার লোড হয় না; না থাকলে নতুন ট্যাব খোলে। */
const TAB_EN = "bl-en", TAB_BN = "bl-bn";
if (BANGLA_FOLDER) { try { window.name = LANG === "en" ? TAB_EN : TAB_BN; } catch (e) { /* উপেক্ষা */ } }
document.addEventListener("click", e => {
  const a = e.target.closest && e.target.closest("a[data-tab]");
  if (!a || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  let w = null;
  try { w = window.open("", a.dataset.tab); } catch (err) { /* পপআপ বন্ধ */ }
  if (!w) { location.href = a.href; return; }
  try { if (!w.location.href || w.location.href === "about:blank") w.location.href = a.href; }
  catch (err) { w.location.href = a.href; }
  try { w.focus(); } catch (err) { /* উপেক্ষা */ }
});

/* ---------- বাংলা ⇄ English: অন্য সাইটে যাওয়ার বোতাম -------------------------
   ইংরেজি সাইট (theittehad.com) ও বাংলা সাইট (theittehad.com) আলাদা —
   প্রতিটির নিজের খবর। "বাং | EN" সুইচে এখনকার সাইটের ভাষা নীলে ভরাট; চাপলে অন্য
   সাইটের প্রচ্ছদে যায়। (যন্ত্রে অনুবাদ নয় — দুই সাইটেই নিজের ভাষায় লেখা খবর।) */
function langSwitch() { return ""; }

/* HTML-এ সরাসরি লেখা অংশ (পাতার শিরোনাম, বোতাম ইত্যাদি): ইংরেজি সাইটে data-en-এর লেখা,
   data-en-aria-এর aria-label বসে। বড় অংশ data-l="bn" / data-l="en" দিয়ে আলাদা (CSS লুকায়)। */
function applyStaticLang() {
  if (LANG !== "en") return;
  $$("[data-en]").forEach(el => { el.textContent = el.dataset.en; });
  $$("[data-en-aria]").forEach(el => { el.setAttribute("aria-label", el.dataset.enAria); });
  $$("[data-en-content]").forEach(el => { el.setAttribute("content", el.dataset.enContent); });
}

/* পেজ প্রস্তুত */
function mountShell(activeCat) {
  refreshPosts();
  const h = $("#siteHeader"), f = $("#siteFooter");
  if (h) h.innerHTML = buildHeader(activeCat);
  if (f) f.innerHTML = buildFooter();
  initTheme(); initNav(); initSearch(); initToTop(); syncClock();
  enableInstantNav();
  applyStaticLang();

  /* লোকাল মোডে (PHP সার্ভার নেই) সতর্ক করা — অ্যাডমিন পাতায় সবসময়, অন্য পাতায়
     শুধু লগইন করা অ্যাডমিনকে; সাধারণ পাঠক এটি দেখেন না */
  if (h && storeMode() === "local" && (onAdminPage() || isAdmin())) {
    $(".mainnav", h).insertAdjacentHTML("afterend", `
      <div class="localbar"><div class="wrap">
        <span><strong>লোকাল মোড:</strong> এই খবরগুলো শুধু এই ব্রাউজারে আছে — মোবাইল বা অন্য ডিভাইসে দেখা যাবে না।</span>
        <button type="button" aria-expanded="false" aria-controls="localHelp">কীভাবে ঠিক করবেন</button>
      </div>
      <div class="wrap localbar__help" id="localHelp" hidden>
        ${storeReason() ? `<p>কারণ: ${esc(storeReason())}</p>` : ""}
        <ol>
          <li>এই পিসিতে: VS Code-এ <code>Ctrl+Shift+B</code> চাপুন — সাইটের নিজস্ব সার্ভার চালু হয়ে ব্রাউজারে খুলবে। সেখানে পোস্ট করলে সব ডিভাইসে দেখা যাবে।</li>
          <li>আসল সাইটে: পুরো ফোল্ডার PHP চালু থাকা হোস্টিংয়ে আপলোড করুন; <code>data/</code> ও <code>uploads/</code> ফোল্ডারে লেখার অনুমতি দিন।</li>
        </ol>
      </div></div>`);
    const tog = $(".localbar button", h), help = $("#localHelp", h);
    tog.addEventListener("click", () => {
      help.hidden = !help.hidden;
      tog.setAttribute("aria-expanded", String(!help.hidden));
    });
  }
}
