/* ============================================================
   MyShopza prototype — Round 36 (2026-12-01)
   SMS wording is fixed: every SMS must match, word for word, a template
   registered with TRAI (India), so a shop switches an SMS on or off but can
   no longer change its words. The SMS tab of Message templates shows the
   text read-only (r23); the 16 SMS texts are the new ones; the slot
   reminder says "today" or "tomorrow"; Customers ▸ Send a message has a
   hint on SMS (r12) — by SMS the customer gets one fixed line.
   ============================================================ */
WHATS_NEW.unshift({ area: "Round 36 — SMS wording is fixed (2026-12-01)", items: [
  ["Message templates ▸ SMS", "The SMS tab shows its text read-only with a Fixed label — every SMS must match its template registered with TRAI. Only On / Off can change; no text box, placeholders, Reset or History on SMS. Push, email and WhatsApp stay editable."],
  ["New SMS texts", "Each fits in one SMS and uses only short values — the shop, the order number, an amount, the slot. Reasons, item names and refund details stay in push and WhatsApp; the SMS says \"Open the app for details\". The login code names the shop."],
  ["Delivery slot reminder", "Says \"today\" or \"tomorrow\" — it said today for a slot next morning. A new placeholder, {{when}}, for push."],
  ["Customers ▸ Send a message", "SMS stays a choice; hover ⓘ: by SMS the customer gets one fixed line (\"we have a message for you … Please contact us\"). What you type goes by push and email."],
] });
