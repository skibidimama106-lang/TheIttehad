# The Ittehad · ইত্তেহাদ

Bengali news website for [theittehad.com](https://theittehad.com). The public pages use HTML, CSS and JavaScript. PHP serves the news API, article share metadata and RSS. The admin dashboard is at `/admin71`.

## Deploy on Hostinger

1. Back up any live files and content first. Point `theittehad.com` at the Hostinger website and enable HTTPS.
2. Select PHP 8.4 in hPanel and enable the DOM and mbstring extensions. Allow the PHP worker to write to `data/` and `uploads/`. Posts, galleries, sessions, view counts and uploaded media are stored in files. A new installation starts with empty news and gallery lists.
3. Upload the website files to the domain's `public_html/`, including the root, `data/` and `uploads/` copies of `.htaccess`. Keep Git metadata outside the web root. On an update, preserve existing runtime content in `data/` and `uploads/`. Migrate any approved editorial content and images privately.
4. Generate a fresh admin password using a password manager and hash it with PHP's `password_hash` using `PASSWORD_DEFAULT`. Set `ITTEHAD_ADMIN_PASSWORD_HASH` in the PHP process environment or save the single-line hash as `theittehad-admin.hash` in the directory immediately above `public_html/`. That file needs to be readable by PHP and kept outside the web root. If deploying over an existing installation, invalidate its old admin sessions after switching credentials.
5. Verify the homepage, categories, `/article/<number>`, `/rss` and admin sign-in and publishing. Confirm that requesting `/data/posts.json` returns an access-denied response, and that published image URLs in `/uploads/` load. Verify the site on mobile and desktop using its production domain.

Hostinger references

- [Select the PHP version](https://www.hostinger.com/support/1575755-how-to-change-the-php-version-of-your-hostinger-hosting-plan/)
- [Manage PHP extensions](https://www.hostinger.com/support/4667515-how-to-manage-php-extensions-and-options-in-hostinger/)
- [Manage .htaccess in hPanel](https://www.hostinger.com/support/1583307-how-to-create-a-htaccess-file-at-hostinger/)

For local development, use a PHP-enabled server with Apache-compatible rewrites to exercise the clean URLs and ignore rules. The admin uses server-side authentication in local development and production.
