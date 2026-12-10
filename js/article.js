/* =====================================================================
   একক সংবাদ পেজ — /বিভাগ/article/১৫  অথবা  article.html?id=...
   মাঝখানে এক কলামের পড়ার পাতা, বড় পর্দায় বাঁ পাশে শেয়ার রেল।
   ===================================================================== */
(async () => {
await initStore();
refreshPosts();
/* খবর চেনা: article.html?n=১৫ (নম্বর দিয়ে), পুরোনো /বিভাগ/article/১৫, অথবা article.html?id=... */
const qs = new URLSearchParams(location.search);
const pathNum = location.pathname.match(/\/article\/(\d+)\/?$/);
const num = qs.get("n") || (pathNum ? pathNum[1] : "");
const id = qs.get("id");
const find = () => num ? POSTS.find(p => String(p.no) === String(num)) : byId(id);
let post = find();

/* ?id=... দিয়ে এলে ঠিকানার ঘরে নম্বরের লিংকটি দেখানো (পেজ রিলোড হয় না) */
function tidyUrl() {
  if (post && post.no && !qs.get("n") && !pathNum) history.replaceState(null, "", link(post));
}
tidyUrl();

mountShell(post ? post.cat : null);

/* ---------- পড়ার অগ্রগতি (ছোট হেডারের নিচের রেখা) --------------------- */
const bar = document.getElementById("readProgress");
function updateProgress() {
  const art = document.getElementById("article");
  if (!bar || !art) return;
  const start = art.offsetTop, end = start + art.offsetHeight - innerHeight;
  const p = end > start ? Math.min(1, Math.max(0, (scrollY - start) / (end - start))) : 0;
  bar.style.transform = `scaleX(${p})`;
}
addEventListener("scroll", updateProgress, { passive: true });
addEventListener("resize", updateProgress);

/* ---------- লেখার আকার (পাঠকের পছন্দ মনে থাকে) ------------------------- */
const SIZES = [1, 1.08, 1.15, 1.25, 1.38];
let sizeIdx = Math.min(SIZES.length - 1, Math.max(0, parseInt(safeStore.get("beda-read-size") || "2", 10) || 2));
const applySize = () => document.documentElement.style.setProperty("--read-size", `${SIZES[sizeIdx]}rem`);
applySize();

/* অনুচ্ছেদ গুছানো — যাতে আগে পোস্ট করা খবরসহ সব খবরে অনুচ্ছেদের মাঝের ফাঁক সমান থাকে
   (style.css-এর --para-gap, লাইনের ফাঁকের ২.২৫ গুণ)। খবর যেভাবেই লেখা হোক:
   • ফাঁকা অনুচ্ছেদ (দুইবার এন্টার চাপা) বাদ
   • এক অনুচ্ছেদের ভেতরে পরপর দুই বা বেশি লাইন-ব্রেক (Shift+Enter দুবার, Word/ফেসবুক
     থেকে পেস্ট) থাকলে সেখানে ভাগ হয়ে আলাদা অনুচ্ছেদ
   • কোনো অনুচ্ছেদ-ট্যাগ ছাড়া সরাসরি লেখা থাকলে সেটিও অনুচ্ছেদে মোড়ানো
   সংরক্ষিত খবর বদলায় না — শুধু দেখানোর সময় গুছানো হয়। */
function tidyParagraphs(html) {
  const root = document.createElement("div");
  root.innerHTML = html;
  const isBr = n => n.nodeType === 1 && n.tagName === "BR";
  const isBlank = n => n.nodeType === 3 && !n.nodeValue.replace(/ /g, " ").trim();
  const BLOCK = /^(P|DIV|H2|H3|H4|UL|OL|BLOCKQUOTE|PRE|TABLE|HR|IMG|IFRAME|FIGURE)$/;

  let run = null;
  [...root.childNodes].forEach(n => {
    if (n.nodeType === 1 && BLOCK.test(n.tagName)) { run = null; return; }
    if (!run) { run = document.createElement("p"); root.insertBefore(run, n); }
    run.appendChild(n);
  });

  const DOUBLE_BR = /(?:<br\s*\/?>(?:\s|&nbsp;)*){2,}/gi;
  [...root.children].forEach(el => {
    if ((el.tagName !== "P" && el.tagName !== "DIV") || !/(<br\s*\/?>(\s|&nbsp;)*){2,}/i.test(el.innerHTML)) return;
    const style = el.getAttribute("style");
    el.insertAdjacentHTML("beforebegin", el.innerHTML.split(DOUBLE_BR)
      .map(h => `<p${style ? ` style="${esc(style)}"` : ""}>${h}</p>`).join(""));
    el.remove();
  });

  [...root.children].forEach(el => {
    if (el.tagName !== "P" && el.tagName !== "DIV") return;
    while (el.firstChild && (isBr(el.firstChild) || isBlank(el.firstChild))) el.firstChild.remove();
    while (el.lastChild && (isBr(el.lastChild) || isBlank(el.lastChild))) el.lastChild.remove();
    if (!el.textContent.replace(/ /g, " ").trim() && !el.querySelector("img,iframe,table,hr")) el.remove();
  });
  return root.innerHTML;
}

/* পেজ আঁকা — সংরক্ষিত কপি দিয়ে সঙ্গে সঙ্গে; পেছনে এই খবরটি বদলে বা মুছে গেলে আবার */
function render() {
const relatedWrap = document.getElementById("relatedWrap");
const moreWrap = document.getElementById("moreWrap");

/* ---------- খবরটি না পাওয়া গেলে --------------------------------------- */
if (!post) {
  document.title = `${T("খবরটি পাওয়া যায়নি", "Story not found")} — ${SITE.name}`;
  document.getElementById("article").innerHTML =
    emptyBox(T("খবরটি পাওয়া যায়নি", "Story not found"), T("খবরটি মুছে ফেলা হয়েছে, অথবা লিংকটি ঠিক নয়।", "The story was removed, or the link is wrong."), true);
  relatedWrap.hidden = true;
  document.getElementById("popularWrap").hidden = true;
  const latest = recent(4);
  moreWrap.hidden = !latest.length;
  const grid = document.getElementById("more");
  grid.style.setProperty("--n", 4);
  grid.innerHTML = latest.map(a => story(a, { size: "md" })).join("");
  return;
}

document.title = `${post.title} — ${SITE.name}`;

/* মূল লেখা — নতুন পোস্টে rich HTML (post.content), পুরোনোতে অনুচ্ছেদের অ্যারে (post.body) */
let bodyHtml;
if (post.content) {
  /* রেন্ডারের আগে আবার ছেঁকে নেওয়া (দ্বিতীয় স্তরের সুরক্ষা), তারপর অনুচ্ছেদ গুছানো */
  bodyHtml = tidyParagraphs(sanitizeRichHtml(post.content));
} else {
  const paras = post.body && post.body.length ? post.body : [post.excerpt];
  const quoteAt = post.quote && paras.length > 2 ? 1 : -1;   // পুরোনো "quote" ফিল্ড থাকলে
  bodyHtml = paras.map((p, i) => {
    const html = `<p>${esc(p)}</p>`;
    return i === quoteAt ? `${html}<blockquote class="pullquote">${esc(post.quote)}</blockquote>` : html;
  }).join("");
}

/* লেখার ভেতরে আলাদা লাইনে বসানো এই সাইটের খবরের লিংক → "আরও পড়ুন" কার্ড */
bodyHtml = embedNewsLinks(bodyHtml);

const when = post.time || timeAgo(post.createdAt);
/* প্রকাশের তারিখ ও সময়; সম্পাদনা হলে হালনাগাদের তারিখ ও সময়ও */
/* যেমন: ৩০ অক্টোবর ২০২৬, রাত ১০:৩৮ (দিনের অংশ বাংলায়, পত্রিকার মতো) */
function stamp(ms) {
  const d = new Date(ms), h = d.getHours();
  if (LANG === "en") {   /* যেমন: 30 October 2026, 10:38 pm */
    const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}, ${h % 12 || 12}:${String(d.getMinutes()).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
  }
  const part = h < 4 ? "রাত" : h < 6 ? "ভোর" : h < 12 ? "সকাল" : h < 15 ? "দুপুর" : h < 18 ? "বিকেল" : h < 20 ? "সন্ধ্যা" : "রাত";
  const date = d.toLocaleDateString("bn-BD", { day: "numeric", month: "long", year: "numeric" });
  return `${date}, ${part} ${bnNum(h % 12 || 12)}:${bnNum(String(d.getMinutes()).padStart(2, "0"))}`;
}
const published = post.createdAt ? stamp(post.createdAt) : "";
const edited = post.updatedAt && post.createdAt && post.updatedAt - post.createdAt > 60000 ? stamp(post.updatedAt) : "";

/* অঞ্চল (বিভাগ/জেলা/উপজেলা) থাকলে একটি লাইনে দেখানো */
const regionParts = [post.division && divisionName(post.division), post.district, post.upazila].filter(Boolean);
const author = String(post.author || T("নিজস্ব প্রতিবেদক", "Staff Reporter")).trim();

/* শেয়ার — ফেসবুক, মেসেঞ্জার, হোয়াটসঅ্যাপ, এক্স, টেলিগ্রাম, লিংকডইন, ইমেইল, লিংক কপি।
   মেসেঞ্জারের ওয়েব-শেয়ার লিংক নেই: ফোনে মেসেঞ্জার অ্যাপ খোলে, কম্পিউটারে
   নিজস্ব শেয়ার মেনু (থাকলে) নয়তো লিংক কপি করে messenger.com খোলে।       */
const u = encodeURIComponent(location.href), t = encodeURIComponent(post.title);
const SHARES = [
  { key: "fb", name: T("ফেসবুক", "Facebook"),      href: `https://www.facebook.com/sharer/sharer.php?u=${u}` },
  { key: "ms", name: T("মেসেঞ্জার", "Messenger"),   href: `fb-messenger://share/?link=${u}`, messenger: true },
  { key: "wa", name: T("হোয়াটসঅ্যাপ", "WhatsApp"), href: `https://wa.me/?text=${t}%20${u}` },
  { key: "x",  name: T("এক্স", "X"),        href: `https://twitter.com/intent/tweet?url=${u}&text=${t}` },
  { key: "tg", name: T("টেলিগ্রাম", "Telegram"),   href: `https://t.me/share/url?url=${u}&text=${t}` },
  { key: "li", name: T("লিংকডইন", "LinkedIn"),    href: `https://www.linkedin.com/sharing/share-offsite/?url=${u}` },
  { key: "mail", name: T("ইমেইল", "Email"),     href: `mailto:?subject=${t}&body=${u}` }
];
/* খবর শেষের আলাদা "আরও পড়ুন" তালিকা নেই — লেখার ভেতরে খবরের লিংক বসালে সেখানেই কার্ড (embedNewsLinks) */
const others = POSTS.filter(a => String(a.id) !== String(post.id));

/* প্রিন্ট প্রিভিউ বোতামের ছোট প্রিন্টার আইকন */
const PRINT_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="1"/><path d="M7 14h10v7H7z"/></svg>';

const shareLink = s =>
  `<a class="sh sh--${s.key}${s.messenger ? " js-ms" : ""}" href="${s.href}"${s.key === "mail" || s.messenger ? "" : ' target="_blank" rel="noopener"'} aria-label="${T(`${s.name}-এ শেয়ার`, `Share on ${s.name}`)}" title="${s.name}">${ICON[s.key]}</a>`;

document.getElementById("article").innerHTML = `
  <header class="story__head">
    <nav class="crumbs" aria-label="${T("অবস্থান", "Breadcrumb")}"><a href="./">${T("প্রচ্ছদ", "Home")}</a>${ICON.chev}<a href="${topicLink(post.cat)}"${catAttr(post.cat)}>${catName(post.cat)}</a></nav>
    ${showSub(post) ? `<p class="story__sub">${esc(post.subHeadline)}</p>` : ""}
    <h1 class="story__title">${esc(post.title)}</h1>
    <div class="story__by">
      <span><b>${esc(author)}</b></span>
      ${published ? `<span title="${esc(when)}">${ICON.clock}${T("প্রকাশ", "Published")}: ${esc(published)}</span>` : `<span>${ICON.clock}${esc(when)}</span>`}
      ${edited ? `<span class="story__upd">${ICON.clock}${T("আপডেট", "Updated")}: ${esc(edited)}</span>` : ""}
      ${regionParts.length ? `<span>${ICON.pin}${esc(regionParts.join(", "))}</span>` : ""}
    </div>
  </header>

  <!-- ছবির ঠিক ওপরে এক সারিতে: শেয়ারের ছোট আইকন, লিংক কপি, তারপর লেখা ছোট/বড়,
       শেয়ার ও প্রিন্ট প্রিভিউ -->
  <div class="sharebar" id="share" aria-label="${T("শেয়ার", "Share")}">
    ${SHARES.map(shareLink).join("")}
    <button type="button" class="js-copy" aria-label="${T("লিংক কপি", "Copy link")}" title="${T("লিংক কপি", "Copy link")}">${ICON.copy}</button>
    <span class="sharebar__sep" aria-hidden="true"></span>
    <span class="story__tools">
      <button type="button" id="fontDown" aria-label="${T("লেখা ছোট করুন", "Smaller text")}" title="${T("লেখা ছোট করুন", "Smaller text")}">${T("অ−", "A−")}</button>
      <button type="button" id="fontUp" aria-label="${T("লেখা বড় করুন", "Larger text")}" title="${T("লেখা বড় করুন", "Larger text")}">${T("অ+", "A+")}</button>
      <button type="button" id="shareTop">${ICON.share}${T("শেয়ার", "Share")}</button>
      <button type="button" id="printBtn" class="story__print" aria-label="Print Preview" title="Print Preview">${PRINT_ICON}</button>
    </span>
  </div>

  <figure class="story__fig">
    <div class="st__img"><img src="${imgFor(post)}" alt="${esc(post.title)}" fetchpriority="high" decoding="async"></div>
    ${post.imgCaption ? `<figcaption>${esc(post.imgCaption)}</figcaption>` : ""}
  </figure>

  <div class="story__body">
    <div class="story__text">${bodyHtml}</div>
    <!-- খবর শেষ হতেই "বিষয়" — ওপরে ও নিচে একটি করে দাগ, মাঝে বিষয়গুলো -->
    <div class="story__tags"><span class="story__tags-label">${T("বিষয়", "Topics")}</span>${tagsFor(post).map(tg =>
      `<a href="search?q=${encodeURIComponent(tg)}">${esc(tg)}</a>`).join("")}</div>
  </div>`;

/* লিংক কপি — ছবির ওপরের আইকন সারিতে */
$$(".js-copy").forEach(btn => btn.addEventListener("click", () => {
  navigator.clipboard?.writeText(location.href).then(() => {
    const label = $("span", btn);
    if (label) {
      label.textContent = T("কপি হয়েছে ✓", "Copied ✓");
      setTimeout(() => (label.textContent = T("লিংক কপি", "Copy link")), 1800);
    } else {
      btn.innerHTML = ICON.check;
      setTimeout(() => (btn.innerHTML = ICON.copy), 1800);
    }
  });
}));

/* মেসেঞ্জার: ফোনে অ্যাপের লিংক নিজেই কাজ করে; কম্পিউটারে শেয়ার মেনু, নয়তো
   লিংক কপি করে messenger.com খোলা — সেখানে পেস্ট করে পাঠানো যায় */
const isPhone = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
$$(".js-ms").forEach(a => a.addEventListener("click", e => {
  if (isPhone) return;
  e.preventDefault();
  if (navigator.share) { navigator.share({ title: post.title, url: location.href }).catch(() => {}); return; }
  navigator.clipboard?.writeText(location.href).catch(() => {});
  window.open("https://www.messenger.com/", "_blank", "noopener");
}));

/* ওপরের শেয়ার বোতাম: ফোনে নিজস্ব শেয়ার মেনু, না থাকলে ছবির ওপরের আইকন সারিতে যাওয়া */
document.getElementById("shareTop").addEventListener("click", () => {
  if (navigator.share) navigator.share({ title: post.title, url: location.href }).catch(() => {});
  else document.getElementById("share").scrollIntoView({ behavior: "smooth", block: "center" });
});

/* প্রিন্ট প্রিভিউ — ব্রাউজারের প্রিন্ট পাতা খোলে (সেখানে আগে দেখে নিয়ে প্রিন্ট বা PDF);
   প্রিন্টে শুধু খবরটি থাকে, মেনু/বোতাম/নিচের অংশ বাদ (style.css-এর @media print) */
document.getElementById("printBtn").addEventListener("click", () => print());

document.getElementById("fontDown").addEventListener("click", () => {
  sizeIdx = Math.max(0, sizeIdx - 1); applySize(); safeStore.set("beda-read-size", String(sizeIdx));
});
document.getElementById("fontUp").addEventListener("click", () => {
  sizeIdx = Math.min(SIZES.length - 1, sizeIdx + 1); applySize(); safeStore.set("beda-read-size", String(sizeIdx));
});

/* খবরের নিচের তিন অংশ — একই খবর দুবার আসে না:
   ১. এই বিভাগের অন্যান্য খবর — একই বিভাগের ৬টি, ছোট ছবিসহ এক সারিতে
   ২. সর্বশেষ খবর — বাকিদের মধ্যে নতুন ৬টি, ছোট ছবিসহ এক সারিতে
   ৩. জনপ্রিয় খবর — বাকিদের মধ্যে সবচেয়ে বেশি পড়া ১টি (ভিউ না থাকলে নতুনটি) */
const used = new Set();
const take = list => { list.forEach(a => used.add(String(a.id))); return list; };
const fresh = a => !used.has(String(a.id));

const related = take(others.filter(a => a.cat === post.cat).slice(0, 6));
relatedWrap.hidden = !related.length;
const relGrid = document.getElementById("related");
relGrid.style.setProperty("--n", 6);   /* এক সারিতে ৬টি ছোট ছবি */
relGrid.innerHTML = related.map(a => story(a, { size: "md" })).join("");

const latest = take(others.filter(fresh).slice(0, 6));
moreWrap.hidden = !latest.length;
const moreGrid = document.getElementById("more");
moreGrid.style.setProperty("--n", 6);
moreGrid.innerHTML = latest.map(a => story(a, { size: "md" })).join("");

const popular = others.filter(fresh).sort((a, b) => (b.views || 0) - (a.views || 0))[0];
document.getElementById("popularWrap").hidden = !popular;
document.getElementById("popular").innerHTML = popular ? feature(popular) : "";

/* ফোনে: "সর্বশেষ | জনপ্রিয়" ট্যাব — প্রতিটিতে ১০টি খবর (এই খবরটি বাদে), বাঁয়ে ছবি, ডানে
   শিরোনাম। ফোনে ওপরের "সর্বশেষ খবর" ও "জনপ্রিয় খবর" অংশের বদলে এটি দেখায় (style.css)। */
const tabsWrap = document.getElementById("tabsWrap");
if (tabsWrap) {
  const row = a => `<a class="mt" href="${link(a)}"${NEWTAB}><span class="mt__img"><img src="${imgFor(a)}" alt="" loading="lazy" decoding="async"></span><span class="mt__h">${headHtml(a)}</span></a>`;
  const byViews = others.slice().sort((a, b) => (b.views || 0) - (a.views || 0));
  document.getElementById("tabLatest").innerHTML = others.slice(0, 10).map(row).join("");
  document.getElementById("tabPopular").innerHTML = byViews.slice(0, 10).map(row).join("");
  tabsWrap.hidden = !others.length;
  const tabs = $$(".mtabs__bar button", tabsWrap);
  tabs.forEach(btn => btn.onclick = () => tabs.forEach(t => {
    const on = t === btn;
    t.classList.toggle("is-on", on);
    t.setAttribute("aria-selected", String(on));
    document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
  }));
}

updateProgress();
}

render();

/* পড়ার সংখ্যা: প্রতিবার খবরটি খুললে ১ বাড়ে (দেখা যায় শুধু অ্যাডমিন প্যানেলে)। লিংকে
   মাউস রাখলে ব্রাউজার পেজটি আগেই তৈরি করে রাখে (prerender) — তখন গোনা হয় না,
   পাঠক সত্যিই খুললে তবেই গোনা হয়। */
if (post) {
  const count = () => recordView(post.id);
  if (document.prerendering) document.addEventListener("prerenderingchange", count, { once: true });
  else count();
}

/* পেছনে নতুন তালিকা এলে শুধু তখনই আবার আঁকা হয় যখন এই খবরটি নিজেই বদলেছে বা
   মুছে গেছে — নইলে পাঠক পড়তে পড়তে পেজ নড়ে যেত (শুধু পড়ার সংখ্যা বদলালে কিছু হয় না)। */
const sigOf = p => p ? JSON.stringify({ ...p, views: 0 }) : null;
let shown = sigOf(post);
watchPosts(() => {
  const now = find();
  const sig = sigOf(now);
  if (sig === shown) return;
  shown = sig;
  post = now;
  tidyUrl();
  render();
});

})();
