(function (root) {
  'use strict';

  // What a HANDOFF cart line may carry when the storefront sends the basket into the
  // Admin, and what a restored cart (localStorage / ?cart=) may hold. A line whose id is
  // missing here is silently dropped, so this list must track the storefront's orderable
  // set — the printer was invisible on the storefront for the same class of reason
  // (HUGO-1583). The 0 Kč lines that ride along (`terminal_case`, the tablet stands) are
  // deliberately absent: each side re-derives them from the terminal / tablet (HUGO-2182).
  // The withdrawn Lenovo is absent too (HUGO-2252): a localStorage line for it is dropped, and a
  // stale handoff or ?cart= link that names it is refused whole, like any unknown id.
  var CART_IDS = [
    'pax_a920', 'belt_holster', 'terminal_case_extra', 'charging_base_a920',
    'printer_zj5809', 'paper_roll_57', 'printer_rp110', 'paper_roll_80',
    'android_tap_to_pay', 'tablet_ipad_11', 'tablet_galaxy_tab_a11_plus',
    'network_install_service'
  ];
  var CASE_VARIANTS = ['red_impulse', 'mint_current', 'sage_calm', 'sun_spark', 'lagoon_breeze', 'electric_blue', 'modra_indigo', 'midnight_black'];
  // HUGO-2599 — a handoff that names no (or an unknown) colour gets the colour the shop
  // offers by default; pinned equal to shop-data's DEFAULT_CASE_VARIANT by a test.
  var DEFAULT_CASE_VARIANT = 'sun_spark';
  var DELIVERY_METHODS = ['dpd', 'pickup'];

  function deliveryMethod(value) {
    return DELIVERY_METHODS.includes(value) ? value : 'dpd';
  }

  function serializeCartHandoff(lines, caseVariant, extraCaseVariant, selectedDeliveryMethod) {
    var allowedVariant = CASE_VARIANTS.includes(caseVariant) ? caseVariant : DEFAULT_CASE_VARIANT;
    var allowedExtraVariant = CASE_VARIANTS.includes(extraCaseVariant) ? extraCaseVariant : allowedVariant;
    var seen = {};
    var safeCart = (Array.isArray(lines) ? lines : []).filter(function (line) {
      if (!line || !CART_IDS.includes(line.id) || seen[line.id]) return false;
      seen[line.id] = true;
      return true;
    }).map(function (line) {
      var qty = Number.isInteger(line.qty) && line.qty >= 1 && line.qty <= 99 ? line.qty : 1;
      return { id: line.id, qty: qty };
    });
    return JSON.stringify({
      version: 1,
      caseVariant: allowedVariant,
      extraCaseVariant: allowedExtraVariant,
      deliveryMethod: deliveryMethod(selectedDeliveryMethod),
      cart: safeCart
    });
  }

  function parseCartHandoff(value) {
    if (typeof value !== 'string' || value.length === 0 || value.length > 1000) return null;
    try {
      var parsed = JSON.parse(value);
      if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.cart) || parsed.cart.length > CART_IDS.length) return null;
      var seen = {};
      var safeCart = [];
      for (var i = 0; i < parsed.cart.length; i += 1) {
        var line = parsed.cart[i];
        if (!line || !CART_IDS.includes(line.id) || seen[line.id]) return null;
        var qty = line.qty === undefined ? 1 : line.qty;
        if (!Number.isInteger(qty) || qty < 1 || qty > 99) return null;
        seen[line.id] = true;
        safeCart.push({ id: line.id, qty: qty });
      }
      var caseVariant = CASE_VARIANTS.includes(parsed.caseVariant) ? parsed.caseVariant : DEFAULT_CASE_VARIANT;
      var extraCaseVariant = CASE_VARIANTS.includes(parsed.extraCaseVariant) ? parsed.extraCaseVariant : caseVariant;
      return {
        caseVariant: caseVariant,
        extraCaseVariant: extraCaseVariant,
        deliveryMethod: deliveryMethod(parsed.deliveryMethod),
        cart: safeCart
      };
    } catch (_error) {
      return null;
    }
  }

  var api = {
    CART_IDS: CART_IDS,
    DEFAULT_CASE_VARIANT: DEFAULT_CASE_VARIANT,
    deliveryMethod: deliveryMethod,
    parseCartHandoff: parseCartHandoff,
    serializeCartHandoff: serializeCartHandoff
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.HugoEshopHandoff = api;
}(typeof window !== 'undefined' ? window : globalThis));
