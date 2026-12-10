<?php
/* =====================================================================
   ফেসবুক/হোয়াটসঅ্যাপ/টুইটারে খবরের লিংক শেয়ার করলে সঠিক ছবি+শিরোনাম
   দেখানোর জন্য এই ফাইলটি ব্যবহৃত হয়।
   ---------------------------------------------------------------------
   কেন দরকার: article.html-এর শিরোনাম/ছবি জাভাস্ক্রিপ্ট দিয়ে বসে, কিন্তু
   ফেসবুকের ক্রলার জাভাস্ক্রিপ্ট চালায় না — তাই সে খালি/ভুল তথ্য পায়।
   .htaccess-এর নিয়ম অনুযায়ী /article.html?id=... রিকোয়েস্ট আসলে ভেতরে
   ভেতরে এই ফাইলটিই আসল কাজ করে (ইউআরএল একই থাকে, পাঠক কিছু বোঝেন না)।
   এই ফাইল প্রথমে সঠিক <meta> ট্যাগ বসিয়ে দেয়, তারপর ঠিক article.html-এর
   মতোই বাকি পাতা দেখায় — সাধারণ পাঠকের অভিজ্ঞতা অপরিবর্তিত থাকে।
   ===================================================================== */

$postFile = __DIR__ . '/data/posts.json';
$id = isset($_GET['id']) ? (string)$_GET['id'] : '';
/* সাইটের ভাষা — build.ps1 ইংরেজি সাইটের জন্য 'en' করে দেয় */
$SITE_LANG = 'bn';
$n  = isset($_GET['n'])  ? (string)$_GET['n']  : '';   /* /বিভাগ/article/১৫ থেকে আসা নম্বর */

$post = null;
if (($id !== '' || $n !== '') && is_file($postFile)) {
    $raw = @file_get_contents($postFile);
    $list = $raw ? json_decode($raw, true) : null;
    if (is_array($list)) {
        foreach ($list as $p) {
            $match = ($id !== '' && isset($p['id']) && (string)$p['id'] === $id)
                  || ($n !== '' && isset($p['no']) && (string)$p['no'] === $n);
            if ($match && (!isset($p['status']) || $p['status'] !== 'draft') && empty($p['trashed'])) {
                $post = $p;
                break;
            }
        }
    }
}

/* https কি না — অনেক হোস্টে (Cloudflare/প্রক্সির পেছনে) $_SERVER['HTTPS'] খালি থাকে,
   তখন ছবির ঠিকানা http:// হয়ে যেত আর ফেসবুক অনেক সময় ছবিটি আনতে পারত না */
$https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
      || (isset($_SERVER['SERVER_PORT']) && (string)$_SERVER['SERVER_PORT'] === '443')
      || (isset($_SERVER['HTTP_X_FORWARDED_PROTO']) && stripos($_SERVER['HTTP_X_FORWARDED_PROTO'], 'https') !== false)
      || (isset($_SERVER['HTTP_CF_VISITOR']) && stripos($_SERVER['HTTP_CF_VISITOR'], 'https') !== false);
$scheme = $https ? 'https://' : 'http://';
$host = isset($_SERVER['HTTP_HOST']) ? $_SERVER['HTTP_HOST'] : '';
/* সাইট কোন ফোল্ডারে — মূলে '' ; বাংলা সাইট /bangla ফোল্ডারে থাকলে build.ps1 '/bangla' করে দেয় */
$BASE_PATH = '';
$origin = $scheme . $host . $BASE_PATH;
$canonical = $origin . ($id !== '' ? ('/article.html?id=' . rawurlencode($id)) : ($n !== '' ? ('/article/' . (int)$n) : '/'));
if ($post && isset($post['no'])) {
    $canonical = $origin . '/article/' . (int)$post['no'];
}

$siteName = 'ইত্তেহাদ';
$title = $post ? $post['title'] : $siteName;
$desc  = $post ? (!empty($post['excerpt']) ? $post['excerpt'] : $post['title'])
               : ($SITE_LANG === 'en' ? 'Full story on ইত্তেহাদ.' : 'ইত্তেহাদ-এর বিস্তারিত সংবাদ।');

/* শেয়ারের ছবি — খবরের নিজের ছবিটিই, কোনো পট্টি বা দাগ ছাড়া। অ্যাডমিনে "Site card"
   বাছলে বা খবরে ছবি না থাকলে সাইটের শেয়ার-কার্ড (img/share.png)।
   (আগে অ্যাডমিনে বানানো "ব্যানার" — ছবির নিচে সাইটের নামের পট্টি — ব্যবহার হতো; পুরোনো
   ব্যানারে সবুজ পট্টি ছিল, তাই এখন আর ব্যানার নয়, সব খবরে সরাসরি আসল ছবি।)
   অটো-জেনারেটেড পটভূমির ছবিটি (SVG data URL) ফেসবুক দেখাতে পারে না। ছবির মাপ
   (width/height) ও ধরন বলে দেওয়া জরুরি — না দিলে ফেসবুক প্রথমবার শেয়ারের সময় ছবি
   ছাড়াই শুধু লেখা দেখায়। */
$upload = function ($f) {
    return is_string($f) && strpos($f, 'uploads/') === 0 && strpos($f, '..') === false && is_file(__DIR__ . '/' . $f);
};
$mode = $post && isset($post['shareMode']) ? $post['shareMode'] : 'photo';
$imgPath = 'img/share.png';
if ($post && $mode !== 'site' && $upload($post['img'] ?? '')) $imgPath = $post['img'];
$image = '';
$imgW = 0; $imgH = 0; $imgType = '';
if (is_file(__DIR__ . '/' . $imgPath)) {
    $image = $origin . '/' . implode('/', array_map('rawurlencode', explode('/', $imgPath)));
    $info = @getimagesize(__DIR__ . '/' . $imgPath);
    if ($info) { $imgW = (int)$info[0]; $imgH = (int)$info[1]; $imgType = (string)$info['mime']; }
}

function ogesc($s) { return htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8'); }
?>
<!DOCTYPE html>
<html lang="bn">
<head>
<meta charset="UTF-8">
<base href="/">
<title><?php echo ogesc($title); ?> — ইত্তেহাদ</title>
<meta name="description" content="<?php echo ogesc($desc); ?>">

<meta property="og:type" content="article">
<meta property="og:site_name" content="<?php echo ogesc($siteName); ?>">
<meta property="og:title" content="<?php echo ogesc($title); ?>">
<meta property="og:description" content="<?php echo ogesc($desc); ?>">
<link rel="canonical" href="<?php echo ogesc($canonical); ?>">
<meta property="og:url" content="<?php echo ogesc($canonical); ?>">
<?php if ($image !== ''): ?>
<meta property="og:image" content="<?php echo ogesc($image); ?>">
<?php if ($https): ?><meta property="og:image:secure_url" content="<?php echo ogesc($image); ?>">
<?php endif; ?>
<?php if ($imgType !== ''): ?><meta property="og:image:type" content="<?php echo ogesc($imgType); ?>">
<?php endif; ?>
<?php if ($imgW > 0): ?><meta property="og:image:width" content="<?php echo $imgW; ?>">
<meta property="og:image:height" content="<?php echo $imgH; ?>">
<?php endif; ?>
<meta property="og:image:alt" content="<?php echo ogesc($title); ?>">
<?php endif; ?>
<meta property="og:locale" content="bn_BD">

<meta name="twitter:card" content="<?php echo $image !== '' ? 'summary_large_image' : 'summary'; ?>">
<meta name="twitter:title" content="<?php echo ogesc($title); ?>">
<meta name="twitter:description" content="<?php echo ogesc($desc); ?>">
<?php if ($image !== ''): ?><meta name="twitter:image" content="<?php echo ogesc($image); ?>"><?php endif; ?>

<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#ffffff">
<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 32 32%27%3E%3Crect width=%2732%27 height=%2732%27 rx=%276%27 fill=%27%231d4ed8%27/%3E%3Cpath d=%27M8 10h16M8 16h16M8 22h10%27 stroke=%27white%27 stroke-width=%273%27 stroke-linecap=%27round%27/%3E%3C/svg%3E">
<link rel="icon" type="image/png" sizes="32x32" href="img/favicon-32.png">
<link rel="icon" type="image/png" sizes="192x192" href="img/icon-192.png">
<link rel="apple-touch-icon" sizes="180x180" href="img/apple-touch-icon.png">
<script>!function(){try{document.documentElement.setAttribute("data-theme","light")}catch(e){}if(location.protocol==="file:")return;var r=fetch("api/posts.php",{cache:"no-cache",headers:{Accept:"application/json"}});r.catch(function(){});window.__postsReq=r}()</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Tiro+Bangla:ital@0;1&display=swap" media="print" onload="this.media='all'">
<noscript><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Tiro+Bangla:ital@0;1&display=swap"></noscript>
<link rel="stylesheet" href="css/style.css?v=118">
</head>
<body>

<div id="siteHeader"><div class="skel-head"><div class="wrap"><img class="site-logo" src="img/ittehad-logo.png" width="1600" height="715" alt="ইত্তেহাদ"></div></div></div>

<main class="wrap">
  <article class="story" id="article">
    <div class="sk" style="height:48px;width:90%;margin:30px auto 0"></div>
    <div class="sk" style="height:48px;width:60%;margin:12px auto 0"></div>
    <div class="sk sk-img" style="margin-top:28px;aspect-ratio:16/9"></div>
    <div class="sk sk-line"></div><div class="sk sk-line" style="width:90%"></div>
  </article>
</main>

<!-- খবরের নিচে: এই বিভাগের ৬টি, সর্বশেষ ৪টি, জনপ্রিয় ১টি -->
<!-- ফোনে: খবরের নিচে "সর্বশেষ | জনপ্রিয়" ট্যাব — ছবিসহ শিরোনামের তালিকা, ভেতরে স্ক্রল হয় -->
<section class="wrap after mtabs" id="tabsWrap" hidden>
  <div class="mtabs__bar" role="tablist">
    <button type="button" role="tab" class="is-on" aria-selected="true" aria-controls="tabLatest" data-en="Latest">সর্বশেষ</button>
    <button type="button" role="tab" aria-selected="false" aria-controls="tabPopular" data-en="Popular">জনপ্রিয়</button>
  </div>
  <div class="mtabs__list" id="tabLatest" role="tabpanel"></div>
  <div class="mtabs__list" id="tabPopular" role="tabpanel" hidden></div>
</section>

<section class="wrap after" id="relatedWrap" hidden>
  <div class="desk"><h2 data-en="More from this section">এই বিভাগের অন্যান্য খবর</h2></div>
  <div class="cols cols--media cols--grid" id="related"></div>
</section>

<section class="wrap after" id="moreWrap" hidden>
  <div class="desk"><h2 data-en="Latest news">সর্বশেষ খবর</h2><a class="desk__more" href="latest" data-en="All news">সব খবর</a></div>
  <div class="cols cols--media cols--grid" id="more"></div>
</section>

<section class="wrap after" id="popularWrap" hidden>
  <div class="desk"><h2 data-en="Popular news">জনপ্রিয় খবর</h2></div>
  <div id="popular"></div>
</section>

<div id="siteFooter"></div>

<script src="js/data.js?v=101"></script>
<script src="js/geo.js?v=101"></script>
<script src="js/store.js?v=101"></script>
<script src="js/main.js?v=104"></script>
<script src="js/article.js?v=101"></script>
</body>
</html>
