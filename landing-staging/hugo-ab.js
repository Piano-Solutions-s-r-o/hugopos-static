/* ============================================================
   Hugo Landing — Admin link mapping (HUGO-2166)
   Loaded synchronously in <head> on every templated page.

   The audience A/B test of the hero (HUGO-1860) ended in HUGO-2629: this file no
   longer assigns, stores or reports an arm. What remains is the environment mapping:
   the website's Admin links and the hero's „Týká se tě EET?" form go to the Admin of
   the environment the page runs on. The file keeps its name because every page
   already loads `/hugo-ab.js`.
   ============================================================ */
(function () {
  'use strict';

  /* staging.hugopos.eu → staging.admin, localhost → the local Admin dev server
     (`pnpm --dir Admin dev`, port 4470); production keeps admin.hugopos.eu.
     The same mapping as the e-shop's `adminBaseFor` (eshop/shop-rules.js), which
     does not load this script — keep the two identical. */
  var PROD_ADMIN = 'https://admin.hugopos.eu';
  function adminOrigin() {
    var host = location.hostname;
    if (host === 'staging.hugopos.eu') return 'https://staging.admin.hugopos.eu';
    if (host === 'localhost' || host === '127.0.0.1') return 'http://' + host + ':4470';
    return PROD_ADMIN;
  }

  function decorate() {
    var origin = adminOrigin();
    /* Sign-in links and „Registrovat zdarma" (Admin's /eet-check). */
    var links = document.querySelectorAll('a[href^="' + PROD_ADMIN + '/login"], a[href^="' + PROD_ADMIN + '/eet-check"]');
    for (var i = 0; i < links.length; i++) {
      try {
        var u = new URL(links[i].href);
        links[i].href = origin + u.pathname + u.search + u.hash;
      } catch (e) {}
    }
    /* The hero's „Týká se tě EET?" form: the same Admin. */
    var forms = document.querySelectorAll('form[data-admin-form]');
    for (var j = 0; j < forms.length; j++) forms[j].action = origin + '/eet-check';
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', decorate);
  else decorate();
})();
