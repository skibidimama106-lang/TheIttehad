/* =====================================================================
   বিভাগ, এলাকা ও সার্চ পেজ — /dhaka · /search?q=শব্দ ·
   /area?division=dhaka&district=...
   ===================================================================== */
(async () => {
await initStore();
const qs   = new URLSearchParams(location.search);
/* বিভাগ: /dhaka (পরিষ্কার লিংক; পুরোনো /topic/dhaka ও category.html?cat=dhaka-ও চলে)।
   /search ও /area বিভাগ নয় — সার্চ ও এলাকার পাতা */
const topicMatch = SITE_PATH.match(/^\/(?:topic\/)?([A-Za-z0-9_-]+)\/?$/);
const pathSlug = topicMatch && !/^(search|area|category(\.html)?)$/.test(topicMatch[1]) ? topicMatch[1] : "";
const slug = pathSlug || qs.get("cat");
const term = (qs.get("q") || "").trim();
const division = qs.get("division") || "";
const district = qs.get("district") || "";
const upazila  = qs.get("upazila") || "";

mountShell(slug);

if (term) {
  /* খোঁজা শব্দটি সার্চ ঘরে লেখা থাকে (আইকনে চাপলে দেখা যায়); বাক্স নিজে থেকে খোলে না */
  $$(".js-search input").forEach(i => { i.value = term; });
}

const top = document.getElementById("catTop");
const col = document.getElementById("listCol");

/* পেজ আঁকা — প্রথমে সংরক্ষিত কপি দিয়ে সঙ্গে সঙ্গে; পেছনে নতুন খবর এলে আবার */
function render() {
  let list, heading, sub, kicker;

  if (term) {
    const t = term.toLowerCase();
    list = POSTS.filter(a => searchText(a).includes(t));
    kicker = T("অনুসন্ধান", "Search");
    heading = `“${term}”`;
    sub = T(`${bnNum(list.length)}টি খবরে শব্দটি পাওয়া গেছে।`, `Found in ${list.length} ${list.length === 1 ? "story" : "stories"}.`);
  } else if (division) {
    /* sameBn: দেখতে এক এমন বানান (যেমন "ড়" দুইভাবে লেখা) মিলে যায় */
    list = POSTS.filter(a =>
      a.division === division &&
      (!district || sameBn(a.district, district)) &&
      (!upazila  || sameBn(a.upazila, upazila)));
    kicker = T("আমার এলাকার খবর", "News from my area");
    heading = [upazila, district, divisionName(division)].filter(Boolean)[0];
    sub = `${[divisionName(division), district, upazila].filter(Boolean).join(" › ")} — ${T(`${bnNum(list.length)}টি প্রতিবেদন।`, `${list.length} ${list.length === 1 ? "story" : "stories"}.`)}`;
  } else if (slug) {
    list = inCat(slug);
    /* "latest" = সর্বশেষ (সব খবর, নতুনটা আগে); দল (সারাদেশ/অন্যান্য) = ভেতরের সব বিভাগের খবর */
    kicker = "";   /* ওপরের লাইনেই বিভাগের নাম থাকে (যেমন "সিলেট") — আলাদা "বিভাগ" লেখা লাগে না */
    heading = catName(slug);
    if (slug !== "latest") document.querySelector(".sheethead").dataset.cat = slug;   /* পাতার মাথা বিভাগের রঙে */
    sub = slug === "latest" ? T(`সব বিভাগের সর্বশেষ খবর — মোট ${bnNum(list.length)}টি প্রতিবেদন।`, `The latest from every section — ${list.length} ${list.length === 1 ? "story" : "stories"} in all.`)
      : isGroup(slug) ? `${catsInGroup(slug).map(c => c.name).join(", ")} — ${T(`${bnNum(list.length)}টি প্রতিবেদন।`, `${list.length} ${list.length === 1 ? "story" : "stories"}.`)}`
      : T(`এই বিভাগে এখন পর্যন্ত ${bnNum(list.length)}টি প্রতিবেদন।`, `${list.length} ${list.length === 1 ? "story" : "stories"} in this section so far.`);
  } else {
    list = POSTS;
    kicker = T("আর্কাইভ", "Archive");
    heading = T("সব খবর", "All news");
    sub = T(`মোট ${bnNum(list.length)}টি প্রতিবেদন।`, `${list.length} ${list.length === 1 ? "story" : "stories"} in all.`);
  }

  document.title = `${term ? `${term} — ${T("অনুসন্ধান", "Search")}` : heading} — ${SITE.name}`;
  const kick = document.getElementById("pageKicker");
  kick.textContent = kicker;
  kick.style.display = kicker ? "block" : "none";
  document.getElementById("pageTitle").textContent = heading;
  document.getElementById("pageSub").textContent = sub;
  /* বিভাগ/এলাকার পাতায় খবর থাকলে বড় নাম ও নিচের লাইন লুকানো — শুধু ওপরের ছোট নামের
     লাইন থাকে; খবর না থাকলে পুরো মাথা (বড় নাম, "এখনো কোনো খবর নেই" বাক্স) দেখায়।
     সার্চের পাতাতেও ফল থাকলে বড় অক্ষরে খোঁজা শব্দটি নয় — সরাসরি ফলাফল; ওপরের ছোট
     লাইনে শুধু "অনুসন্ধান: শব্দ"। কিছু না মিললে পুরো মাথা ও বার্তা দেখায়। */
  document.querySelector(".sheethead").classList.toggle("is-compact", list.length > 0);
  /* ওপরের ছোট লাইন: "প্রচ্ছদ › বিভাগ" নয় — যে বিভাগে আছেন তার নাম (যেমন সিলেট) */
  document.getElementById("crumbs").innerHTML =
    `<span>${esc(term ? `${T("অনুসন্ধান", "Search")}: ${term}` : division ? kicker : slug ? catName(slug) : kicker)}</span>`;

  /* ওপরে: বড় প্রধান খবর + পাশে "সর্বশেষ" (এক্সক্লুসিভ খবর আগে),
     তার নিচে পরের ৩টি কলামে, শেষে বাকিগুলো তারিখসহ আর্কাইভ তালিকায়      */
  if (!list.length) {
    top.hidden = true;
    /* সার্চে কিছু না মিললে আলাদা বার্তা; বিভাগ/এলাকার পাতায় প্রচ্ছদের মতো একই সবুজ বাক্স */
    col.innerHTML = term
      ? emptyBox(T("কোনো খবর পাওয়া যায়নি", "No stories found"), T("অন্য শব্দ দিয়ে খুঁজে দেখুন অথবা প্রচ্ছদে ফিরে যান।", "Try another word, or go back to the home page."), true)
      : emptyBox(T("এখনো কোনো খবর প্রকাশিত হয়নি", "No stories published yet"), T("নতুন প্রতিবেদন প্রকাশ হলে এখানে দেখা যাবে।", "New stories will appear here once published."));
  } else {
    const marked = list.filter(a => a.exclusive);
    const others = list.filter(a => !a.exclusive);
    const ordered = [...marked, ...others];
    const [lead, ...after] = ordered;
    const second = after.slice(0, 3);
    const rest = after.slice(3);

    top.hidden = false;
    top.innerHTML = `
      <div class="front__lead">${feature(lead, true)}</div>
      <aside class="front__latest">${recentList(after, 6)}</aside>`;

    col.innerHTML =
      (second.length ? `<section class="section">${deskHead(T("আরও প্রতিবেদন", "More stories"))}
        <div class="cols cols--media" style="--n:3">${second.map(a => story(a, { dek: true })).join("")}</div></section>` : "") +
      (rest.length ? `<section class="section">${deskHead(T("আর্কাইভ", "Archive"))}
        <div>${rest.map(indexRow).join("")}</div></section>` : "");
  }
}

render();
watchPosts(render);

})();
