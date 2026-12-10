/* =====================================================================
   ইত্তেহাদ — সাইটের সেটিংস
   ---------------------------------------------------------------------
   খবর অ্যাডমিন প্যানেল থেকে পোস্ট করা হয় (সাইটের ঠিকানা/admin)।
   এই ফাইলে শুধু সাইটের নাম, বিভাগ ও ঐচ্ছিক স্থায়ী খবর থাকে।
   ===================================================================== */

/* The Ittehad is published in Bengali. */
const LANG = "bn";
/* T("বাংলা", "English") — সাইটের ভাষায় লেখাটি */
const T = (bn, en) => (LANG === "en" ? en : bn);
document.documentElement.lang = LANG;
document.documentElement.setAttribute("data-lang", LANG);
/* ইংরেজি সাইটের ফন্ট (Noto Serif) — পাতায় আগে থেকে না থাকলে এখানে লোড */
if (LANG === "en" && !document.querySelector('link[href*="Noto+Serif"]')) {
  const fl = document.createElement("link");
  fl.rel = "stylesheet";
  fl.href = "https://fonts.googleapis.com/css2?family=Noto+Serif:ital,wght@0,400;0,600;0,700;0,800;1,400&display=swap";
  document.head.appendChild(fl);
}
const BANGLA_FOLDER = "";
/* এই সাইট কোন ফোল্ডারে চলছে — <base href> থেকে: মূলে "", বাংলা ফোল্ডারে "/bangla" */
const BASE_PATH = (() => {
  try { const b = document.querySelector("base"); return b ? new URL(b.href).pathname.replace(/\/+$/, "") : ""; }
  catch (e) { return ""; }
})();
/* ফোল্ডার বাদ দিয়ে পাতার ঠিকানা: /bangla/sports → /sports */
const SITE_PATH = BASE_PATH && location.pathname.startsWith(BASE_PATH + "/") ? location.pathname.slice(BASE_PATH.length) : location.pathname;
const SITE_URLS = { en: "https://theittehad.com", bn: "https://theittehad.com" };
const SITE = {
  name: "ইত্তেহাদ", englishName: "The Ittehad",
  editorName: "—", publisherName: "—", editor: "সম্পাদক ও প্রকাশক: —",
  address: "—", phone: "—", phones: [], email: "info@theittehad.com",
  facebook: "", x: "", youtube: ""
};

/* পোস্ট ফর্মের বিভাগ — এখানে যোগ/বাদ দিলে সব জায়গায় বদলে যাবে।
   group থাকা বিভাগগুলো মেনুর ড্রপডাউনের ভেতরে বসে (নিচের MENU দেখুন):
   "country" = সারাদেশ (দেশের ৮টি বিভাগ), "others" = অন্যান্য।
   slug একবার দিলে আর বদলাবেন না — পুরোনো খবর এই slug দিয়েই চেনা হয়। */
const CATEGORIES = [
  { slug: "bangladesh", name: T("জাতীয়", "National") },
  { slug: "country", name: T("সারাদেশ", "Countrywide") },
  { slug: "world", name: T("আন্তর্জাতিক", "International") },
  { slug: "politics", name: T("রাজনীতি", "Politics") },
  { slug: "economy", name: T("অর্থনীতি", "Economy") },
  { slug: "education", name: T("শিক্ষা", "Education") },
  { slug: "health", name: T("স্বাস্থ্য", "Health") },
  { slug: "sports", name: T("খেলা", "Sports") },
  { slug: "entertainment", name: T("শিল্প ও সংস্কৃতি", "Arts and Culture") },
  { slug: "technology", name: T("বিজ্ঞান ও প্রযুক্তি", "Science and Technology") },
  { slug: "lifestyle", name: T("লাইফস্টাইল", "Lifestyle") },
  { slug: "opinion", name: T("মতামত", "Opinion") },
  { slug: "column", name: T("কলাম", "Column") },
  { slug: "interview", name: T("সাক্ষাৎকার", "Interview") },
  { slug: "social-media", name: T("সোশ্যালমিডিয়া", "Social Media") },
  { slug: "investigation", name: T("অনিয়ম ও দুর্নীতি", "Irregularities and Corruption") },
  { slug: "law", name: T("আইন আদালত", "Law and Courts") }
];
const CAT_GROUPS = [];
const MENU = ["latest", ...CATEGORIES.map(c => c.slug)];

/* ঐচ্ছিক: কোড থেকে স্থায়ীভাবে বসানো খবর।
   সাধারণত খালি রাখুন — অ্যাডমিন প্যানেল থেকেই পোস্ট করুন।           */
const ARTICLES = [];

/* সাইডবারের "আলোচিত বিষয়" — যেগুলোর জন্য খবর আছে শুধু সেগুলোই দেখানো হয় */
const TAGS = T(["নির্বাচন", "পরিবেশ", "বাজেট", "শিক্ষা", "খেলা", "স্বাস্থ্য", "প্রযুক্তি", "ঢাকা"],
  ["Election", "Environment", "Budget", "Education", "Sports", "Health", "Technology", "Dhaka"]);

/* উপবিভাগ — অ্যাডমিন ফর্মে বিভাগ বাছাই করলে এখান থেকে "সাব ক্যাটাগরি"
   ড্রপডাউন ভরে যায়। যে বিভাগের নাম এখানে নেই (যেমন ৮টি বিভাগীয় ট্যাব),
   তার সাব ক্যাটাগরি ড্রপডাউন খালি/নিষ্ক্রিয় থাকবে — এটাই স্বাভাবিক। */
const SUBCATEGORIES = {};
