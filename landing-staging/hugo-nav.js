/* ============================================================
   Hugo Landing — top navigation (HUGO-1872 burger, HUGO-2629 megamenu)

   Desktop (>= 1061px): each `.nav-item` owns a `<button data-nav-trigger
   aria-expanded>` and a `.nav-panel`. A panel opens on mouse hover and on
   click / Enter / Space of its button; ArrowDown on the button moves into the
   panel, ArrowUp / ArrowDown walk its links. It closes on Escape (focus returns
   to the button), on an outside click, when focus leaves the item, and when
   another item opens, so at most one is open.

   Below that the header hides `.nav-links` and `.nav-burger` opens it as a
   panel under the header; the same buttons then work as accordions. The burger
   closes on a link click, a second press or Escape.
   Without this script the CSS still opens panels on hover/focus (no `.nav-js`).
   ============================================================ */
(function () {
  'use strict';

  var CLOSE_DELAY = 140;

  function boot() {
    var header = document.querySelector('header.nav');
    var links = document.getElementById('navLinks');
    if (!header || !links) return;
    var burger = header.querySelector('.nav-burger');
    var items = [].slice.call(links.querySelectorAll('.nav-item'));
    var media = window.matchMedia ? window.matchMedia('(min-width: 1061px)') : null;
    var timer = null;

    header.classList.add('nav-js');

    function isDesktop() { return media ? media.matches : true; }
    function triggerOf(item) { return item.querySelector('[data-nav-trigger]'); }
    function panelLinks(item) { return [].slice.call(item.querySelectorAll('.nav-panel a')); }

    function setMenu(open) {
      header.classList.toggle('menu-open', open);
      if (burger) burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (!open) closeAll();
      fitMenu();
    }

    /* The open phone menu ends where the screen does: the header can sit below an announcement
       bar, and a page may keep a fixed CTA bar at the bottom. The CSS height knows neither. */
    function fitMenu() {
      links.style.maxHeight = '';
      if (!header.classList.contains('menu-open') || isDesktop()) return;
      var bar = document.querySelector('.mobilebar.show');
      var covered = bar && window.getComputedStyle(bar).display !== 'none' ? bar.offsetHeight : 0;
      links.style.maxHeight = Math.max(0, window.innerHeight - covered - links.getBoundingClientRect().top) + 'px';
    }
    /* A frame later, after the page's own handlers have moved or shown their bars. */
    function refitMenu() {
      if (header.classList.contains('menu-open')) window.requestAnimationFrame(fitMenu);
    }
    window.addEventListener('scroll', refitMenu, { passive: true });
    document.addEventListener('click', refitMenu);

    function clamp(item) {
      var panel = item.querySelector('.nav-panel');
      panel.style.marginLeft = '';
      if (!isDesktop()) return;
      var rect = panel.getBoundingClientRect();
      // Not window.innerWidth: on a touch screen it grows while the panel still overflows.
      var width = document.documentElement.clientWidth;
      var shift = 0;
      if (rect.right > width - 16) shift = width - 16 - rect.right;
      if (rect.left + shift < 16) shift = 16 - rect.left;
      if (shift) panel.style.marginLeft = Math.round(shift) + 'px';
    }

    function setItem(item, open) {
      item.classList.toggle('is-open', open);
      triggerOf(item).setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) clamp(item);
    }

    function closeAll(except) {
      items.forEach(function (item) { if (item !== except) setItem(item, false); });
    }

    /* `data-by` tells who opened an item: "hover" closes again when the mouse leaves, "click"
       (button press, Enter, ArrowDown) stays until Escape, an outside click or focus leaving. */
    function open(item, by) {
      window.clearTimeout(timer);
      closeAll(item);
      item.setAttribute('data-by', by);
      setItem(item, true);
    }

    items.forEach(function (item) {
      var trigger = triggerOf(item);

      trigger.addEventListener('click', function () {
        if (!item.classList.contains('is-open')) open(item, 'click');
        else if (item.getAttribute('data-by') === 'hover') item.setAttribute('data-by', 'click'); /* pin what hover opened */
        else setItem(item, false);
      });

      item.addEventListener('pointerenter', function (e) {
        if (e.pointerType === 'mouse' && isDesktop() && !item.classList.contains('is-open')) open(item, 'hover');
      });
      item.addEventListener('pointerleave', function (e) {
        if (e.pointerType !== 'mouse' || !isDesktop() || item.getAttribute('data-by') !== 'hover') return;
        window.clearTimeout(timer);
        timer = window.setTimeout(function () { setItem(item, false); }, CLOSE_DELAY);
      });

      item.addEventListener('focusout', function (e) {
        if (!isDesktop()) return;
        if (e.relatedTarget && item.contains(e.relatedTarget)) return;
        window.setTimeout(function () {
          if (!item.contains(document.activeElement)) setItem(item, false);
        }, 0);
      });

      item.addEventListener('keydown', function (e) {
        var list = panelLinks(item);
        var index = list.indexOf(document.activeElement);
        if (e.key === 'Escape' && item.classList.contains('is-open')) {
          e.stopPropagation();
          setItem(item, false);
          trigger.focus();
        } else if (e.key === 'ArrowDown') {
          if (document.activeElement === trigger) {
            e.preventDefault();
            open(item, 'click');
            if (list[0]) list[0].focus();
          } else if (index > -1) {
            e.preventDefault();
            list[(index + 1) % list.length].focus();
          }
        } else if (e.key === 'ArrowUp' && index > -1) {
          e.preventDefault();
          if (index === 0) trigger.focus();
          else list[index - 1].focus();
        }
      });
    });

    if (burger) {
      burger.addEventListener('click', function () {
        setMenu(burger.getAttribute('aria-expanded') !== 'true');
      });
    }
    links.addEventListener('click', function (e) {
      if (!e.target.closest('a')) return;
      closeAll();
      setMenu(false);
    });
    document.addEventListener('click', function (e) {
      if (isDesktop() && !links.contains(e.target)) closeAll();
    });

    /* Widening to desktop hides the burger; do not leave stale open state behind. */
    function reset() {
      closeAll();
      if (burger && burger.offsetParent === null && header.classList.contains('menu-open')) setMenu(false);
      else refitMenu();
    }
    window.addEventListener('resize', reset);
    if (media && media.addEventListener) media.addEventListener('change', reset);

    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (items.some(function (item) { return item.classList.contains('is-open'); })) {
        var current = items.filter(function (item) { return item.contains(document.activeElement); })[0];
        closeAll();
        if (current) triggerOf(current).focus();
      } else if (header.classList.contains('menu-open')) {
        setMenu(false);
        if (burger) burger.focus();
      }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
