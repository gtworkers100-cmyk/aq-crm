/* כתובות השרת של המערכת (מסבב 16). זה המקום היחיד שמשנים כדי לעבור בין השרתים.
   - cf: כתובת ה-Worker ב-Cloudflare (מתקבלת אחרי הפריסה, למשל https://aq-crm-api.air-qualitee.workers.dev/)
   - gas: כתובת ה-exec של Apps Script (השרת הקודם, נשאר לחזרה)
   - mode: 'cf' או 'gas'. הדפים עוברים לבד גם כשהשרת עונה "moved" (בזמן המעבר או בחזרה), כך שאין צורך לחכות לרענון. */
(function () {
  var C = window.AQ_API = {
    cf: 'https://aq-crm-api.airq369.workers.dev/',
    gas: 'https://script.google.com/macros/s/AKfycbx_sA_GZgVjG0hWXtdSyHPxZX0jen5uoShJ0lNecy14khBFbma-xnTmku1V7-O13fFmFA/exec',
    mode: 'gas'
  };
  function ok(u) { return /^https:\/\/[^\s"'<>]+$/.test(u || ''); }
  function rd() { try { return localStorage.getItem('aq_api_mode') || ''; } catch (e) { return ''; } }
  /* כתובת השרת לבקשה הבאה. מעבר שנשמר במכשיר חל רק כל עוד mode כאן לא השתנה. */
  window.aqApi = function () {
    var p = rd().split('|'), m = p.length === 2 && p[1] === C.mode ? p[0] : C.mode;
    return m === 'cf' && ok(C.cf) ? C.cf : C.gas;
  };
  /* השרת ענה "moved": עוברים לשרת השני, רק אם הוא אחד משני השרתים שמוגדרים כאן */
  window.aqApiSwitch = function (to) {
    if ((to !== 'cf' && to !== 'gas') || (to === 'cf' && !ok(C.cf)) || window.aqApi() === C[to]) return false;
    try { localStorage.setItem('aq_api_mode', to + '|' + C.mode); } catch (e) { return false; }
    return true;
  };
})();
