/* סבב 25: סריקת מדבקות QR במצלמת הטלפון. משותף למערכת ולדף הטכנאי. ES5.
   BarcodeDetector כשהדפדפן תומך (Chrome באנדרואיד), ואחרת jsQR מקומי (vendor/jsqr.min.js, נטען רק כשצריך).
   תמיד יש גם הקלדה ידנית של הקוד. */
var AQScan = (function () {
  var S = null;
  var CODE_RE = /AQ-\d{5,7}/i;
  function parse(text) { var m = CODE_RE.exec(String(text || '')); return m ? m[0].toUpperCase() : ''; }
  function esc(s) { return String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function loadJsQR(cb) {
    if (window.jsQR) { cb(); return; }
    var s = document.createElement('script');
    s.src = 'vendor/jsqr.min.js';
    s.onload = function () { cb(); };
    s.onerror = function () { cb(new Error('load')); };
    document.head.appendChild(s);
  }
  function msg(t, bad) { if (S && S.msg) { S.msg.textContent = t; S.msg.style.color = bad ? '#fca5a5' : '#e2e8f0'; } }
  function stop() {
    if (!S) return;
    S.done = true;
    if (S.timer) clearTimeout(S.timer);
    if (S.stream) { try { S.stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {} }
    if (S.box && S.box.parentNode) S.box.parentNode.removeChild(S.box);
    document.removeEventListener('keydown', S.onKey, true);
    S = null;
  }
  function emit(text) {
    if (!S || S.done) return;
    var code = parse(text), cb = S.cb, raw = String(text || '').trim();
    if (!code) {
      if (S.any && raw) { stop(); cb(raw); return; }
      msg('הקוד שנסרק אינו מדבקה של Air-Qualitee. ניתן לנסות שוב או להקליד את הקוד.', true);
      return;
    }
    if (navigator.vibrate) try { navigator.vibrate(80); } catch (e) {}
    stop();
    cb(code);
  }
  function tick() {
    if (!S || S.done) return;
    var v = S.video;
    if (v.readyState >= 2 && v.videoWidth) {
      if (S.detector) {
        S.detector.detect(v).then(function (list) {
          if (list && list.length) emit(list[0].rawValue);
          if (S && !S.done) S.timer = setTimeout(tick, 180);
        }).catch(function () { if (S && !S.done) S.timer = setTimeout(tick, 400); });
        return;
      }
      if (window.jsQR) {
        var w = Math.min(720, v.videoWidth), h = Math.round(v.videoHeight * w / v.videoWidth);
        S.canvas.width = w; S.canvas.height = h;
        var ctx = S.canvas.getContext('2d');
        ctx.drawImage(v, 0, 0, w, h);
        var r = null;
        try { r = window.jsQR(ctx.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: 'dontInvert' }); } catch (e) {}
        if (r && r.data) { emit(r.data); return; }
      }
    }
    S.timer = setTimeout(tick, 200);
  }
  /* open(onCode, { title, any }): פותח חלון סריקה. onCode מקבל את הקוד (AQ-00012). any: מחזיר גם טקסט שאינו מדבקה. */
  function open(onCode, opts) {
    stop();
    opts = opts || {};
    var box = document.createElement('div');
    box.className = 'aqscan';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', 'סריקת מדבקה');
    box.style.cssText = 'position:fixed;inset:0;z-index:9999;background:#0b1220;color:#fff;display:flex;flex-direction:column;direction:rtl;font-family:inherit';
    box.innerHTML = '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 16px">' +
      '<b style="font-size:18px">' + esc(opts.title || 'סריקת מדבקה') + '</b>' +
      '<button type="button" data-scan="close" style="min-height:44px;padding:0 16px;border-radius:10px;border:1px solid #475569;background:#1e293b;color:#fff;font:inherit;cursor:pointer">סגירה</button></div>' +
      '<div style="position:relative;flex:1;min-height:0;display:flex;align-items:center;justify-content:center;overflow:hidden;background:#000">' +
      '<video playsinline muted autoplay style="width:100%;height:100%;object-fit:cover"></video>' +
      '<div aria-hidden="true" style="position:absolute;width:62vmin;height:62vmin;max-width:340px;max-height:340px;border:3px solid #2dd4bf;border-radius:18px;box-shadow:0 0 0 2000px rgba(0,0,0,.35)"></div></div>' +
      '<div style="padding:12px 16px 18px">' +
      '<p data-scan="msg" role="status" aria-live="polite" style="margin:0 0 10px;font-size:15px;line-height:1.5">מכוונים את המצלמה אל קוד ה-QR שעל המדבקה.</p>' +
      '<form data-scan="form" style="display:flex;gap:8px" autocomplete="off"><input data-scan="input" dir="ltr" inputmode="text" autocapitalize="characters" placeholder="AQ-00012" aria-label="הקלדת קוד המדבקה" ' +
      'style="flex:1;min-width:0;min-height:48px;border-radius:10px;border:1px solid #475569;background:#fff;color:#0f172a;font:inherit;font-size:18px;padding:0 12px;text-align:left">' +
      '<button type="submit" style="min-height:48px;padding:0 18px;border-radius:10px;border:0;background:#0d9488;color:#fff;font:inherit;font-weight:700;cursor:pointer">אישור</button></form></div>';
    document.body.appendChild(box);
    S = { box: box, cb: onCode, any: !!opts.any, video: box.querySelector('video'), msg: box.querySelector('[data-scan="msg"]'), canvas: document.createElement('canvas'), done: false };
    S.onKey = function (e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); stop(); } };
    document.addEventListener('keydown', S.onKey, true);
    box.querySelector('[data-scan="close"]').onclick = function () { stop(); };
    box.querySelector('[data-scan="form"]').onsubmit = function (e) {
      e.preventDefault();
      var v = box.querySelector('[data-scan="input"]').value;
      var code = parse(v) || (/^\d{1,7}$/.test(String(v).trim()) ? 'AQ-' + ('0000' + String(v).trim()).slice(-Math.max(5, String(v).trim().length)) : '');
      if (code) emit(code); else if (S && S.any && String(v).trim()) emit(v); else msg('יש להקליד קוד כמו AQ-00012, או רק את המספר.', true);
    };
    var s = S;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { msg('המצלמה אינה זמינה בדפדפן הזה. ניתן להקליד את הקוד שעל המדבקה.', true); return; }
    try { if (window.BarcodeDetector) s.detector = new window.BarcodeDetector({ formats: ['qr_code'] }); } catch (e) { s.detector = null; }
    var go = function () {
      navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false }).then(function (stream) {
        if (s.done) { stream.getTracks().forEach(function (t) { t.stop(); }); return; }
        s.stream = stream;
        s.video.srcObject = stream;
        var p = s.video.play();
        if (p && p.catch) p.catch(function () {});
        tick();
      }).catch(function () { msg('אין גישה למצלמה. יש לאשר גישה למצלמה בדפדפן, או להקליד את הקוד שעל המדבקה.', true); });
    };
    if (s.detector) go(); else loadJsQR(function (err) { if (err) msg('רכיב הסריקה לא נטען. ניתן להקליד את הקוד שעל המדבקה.', true); else go(); });
  }
  return { open: open, close: stop, parse: parse, _emit: emit };
})();
