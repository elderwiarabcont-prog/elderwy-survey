/* ============================================================
   capacitor-bridge.js — جسر التطبيق الأصلي (يعمل داخل الـ APK فقط)
   - يفعّل GPS عبر إضافة Capacitor Geolocation مع طلب الإذن وقت التشغيل
   - يوجّه التنزيلات (KMZ / DXF / CSV / KML) لمجلد المستندات عبر Filesystem
   - ينبّه المستخدم داخل التطبيق لو الـ GPS مطفي أو الإذن مرفوض
   خارج التطبيق (المعاينة في المتصفح) الملف ده خامل تماماً ولا يغيّر أي حاجة.
   ============================================================ */
(function () {
  'use strict';
  if (!window.Capacitor || !window.Capacitor.Plugins) return; // لسنا داخل التطبيق

  var Plugins = window.Capacitor.Plugins;
  var Geo = Plugins.Geolocation;
  var FS = Plugins.Filesystem;

  /* ---------- تنبيه داخل التطبيق (Modal) ---------- */
  var lastAlertAt = {};
  function showAppAlert(kind, title, body) {
    var now = Date.now();
    if (lastAlertAt[kind] && now - lastAlertAt[kind] < 60000) return; // مرة واحدة في الدقيقة
    lastAlertAt[kind] = now;
    var old = document.getElementById('cap-alert');
    if (old) old.remove();
    var box = document.createElement('div');
    box.id = 'cap-alert';
    box.setAttribute('dir', 'rtl');
    box.style.cssText = 'position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.55);padding:20px;box-sizing:border-box';
    box.innerHTML =
      '<div style="background:#fff;color:#111;border-radius:14px;max-width:340px;width:100%;padding:20px 18px;text-align:center;font-family:inherit;box-shadow:0 8px 30px rgba(0,0,0,.35)">' +
      '<div style="font-size:34px;line-height:1">📍</div>' +
      '<div style="font-size:17px;font-weight:800;margin:10px 0 6px">' + title + '</div>' +
      '<div style="font-size:14px;line-height:1.8;color:#333">' + body + '</div>' +
      '<button id="cap-alert-ok" style="margin-top:14px;background:#0b5d2e;color:#fff;border:0;border-radius:10px;padding:10px 26px;font-size:15px;font-weight:700;cursor:pointer">فهمت</button>' +
      '</div>';
    document.body.appendChild(box);
    document.getElementById('cap-alert-ok').addEventListener('click', function () { box.remove(); });
    box.addEventListener('click', function (e) { if (e.target === box) box.remove(); });
  }

  /* ---------- رسالة Toast صغيرة ---------- */
  function showToast(msg) {
    var old = document.getElementById('cap-toast');
    if (old) old.remove();
    var t = document.createElement('div');
    t.id = 'cap-toast';
    t.setAttribute('dir', 'rtl');
    t.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:99999;background:#0b5d2e;color:#fff;border-radius:10px;padding:10px 16px;font-size:14px;font-weight:700;box-shadow:0 4px 16px rgba(0,0,0,.3);max-width:90vw;text-align:center';
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 4500);
  }

  /* ---------- جسر GPS ---------- */
  if (Geo && navigator.geolocation) {
    var nativeGeo = navigator.geolocation;
    var watchMap = {}; // id المحلي -> id الخاص بالإضافة
    var watchSeq = 0;

    function toPosition(res) {
      return {
        coords: {
          latitude: res.coords.latitude,
          longitude: res.coords.longitude,
          accuracy: res.coords.accuracy,
          altitude: (res.coords.altitude == null ? null : res.coords.altitude),
          altitudeAccuracy: (res.coords.altitudeAccuracy == null ? null : res.coords.altitudeAccuracy),
          heading: (res.coords.heading == null ? null : res.coords.heading),
          speed: (res.coords.speed == null ? null : res.coords.speed)
        },
        timestamp: res.timestamp || Date.now()
      };
    }
    function toError(err, fallbackCode) {
      var msg = (err && err.message) ? String(err.message) : '';
      var code = fallbackCode || 2; // POSITION_UNAVAILABLE افتراضياً
      var lower = msg.toLowerCase();
      if (lower.indexOf('permission') !== -1 || lower.indexOf('denied') !== -1 || lower.indexOf('not authorized') !== -1) code = 1;
      else if (lower.indexOf('timeout') !== -1 || lower.indexOf('timed out') !== -1) code = 3;
      var e = { code: code, message: msg, PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 };
      return e;
    }
    function handleGeoError(err, errCb) {
      var e = toError(err);
      if (e.code === 1) {
        showAppAlert('perm', 'إذن الموقع مرفوض',
          'التطبيق محتاج إذن الموقع عشان يشغّل الـ GPS.<br>افتح إعدادات الموبايل ← التطبيقات ← Elderwy Survey ← الأذونات ← الموقع ← اسمح بالوصول أثناء استخدام التطبيق، وبعدين جرّب تاني.');
      } else {
        showAppAlert('gpsoff', 'الـ GPS مطفي أو الإشارة ضعيفة',
          'شغّل الـ GPS من إعدادات الموبايل:<br>الإعدادات ← الموقع ← فعّل «الموقع»، واختار دقة عالية.<br>وبعدين اخرج لمكان مفتوح تحت السما واستنى الإشارة تستقر.');
      }
      if (typeof errCb === 'function') { try { errCb(e); } catch (_) {} }
    }
    function ensurePermission() {
      // يطلب إذن الموقع وقت التشغيل عند أول استخدام لأداة GPS
      return Geo.checkPermissions().then(function (st) {
        if (st && (st.location === 'granted' || st.coarseLocation === 'granted')) return true;
        return Geo.requestPermissions().then(function (r) {
          return !!(r && (r.location === 'granted' || r.coarseLocation === 'granted'));
        });
      }).catch(function () {
        return Geo.requestPermissions().then(function (r) {
          return !!(r && (r.location === 'granted' || r.coarseLocation === 'granted'));
        });
      });
    }

    var wrappedGeo = {
      getCurrentPosition: function (okCb, errCb, options) {
        ensurePermission().then(function (granted) {
          if (!granted) { handleGeoError({ message: 'permission denied' }, errCb); return; }
          Geo.getCurrentPosition({ enableHighAccuracy: true, timeout: (options && options.timeout) || 30000, maximumAge: 0 })
            .then(function (res) { if (typeof okCb === 'function') okCb(toPosition(res)); })
            .catch(function (err) { handleGeoError(err, errCb); });
        }).catch(function (err) { handleGeoError(err, errCb); });
      },
      watchPosition: function (okCb, errCb, options) {
        var localId = ++watchSeq;
        ensurePermission().then(function (granted) {
          if (!granted) { handleGeoError({ message: 'permission denied' }, errCb); return; }
          Geo.watchPosition({ enableHighAccuracy: true, timeout: (options && options.timeout) || 30000, maximumAge: 0 }, function (res, err) {
            if (err) { handleGeoError(err, errCb); return; }
            if (res && typeof okCb === 'function') okCb(toPosition(res));
          }).then(function (id) { watchMap[localId] = id; })
            .catch(function (err) { handleGeoError(err, errCb); });
        }).catch(function (err) { handleGeoError(err, errCb); });
        return localId;
      },
      clearWatch: function (localId) {
        var id = watchMap[localId];
        if (id !== undefined) {
          try { Geo.clearWatch({ id: id }); } catch (_) {}
          delete watchMap[localId];
        }
        try { nativeGeo.clearWatch(localId); } catch (_) {}
      }
    };

    try {
      Object.defineProperty(navigator, 'geolocation', { value: wrappedGeo, configurable: true, writable: true });
    } catch (_) {
      try { navigator.geolocation = wrappedGeo; } catch (_) {}
    }
  }

  /* ---------- جسر التنزيلات (KMZ / DXF / CSV / KML) ---------- */
  if (FS) {
    var origClick = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function () {
      try {
        var dl = this.getAttribute('download');
        var href = this.getAttribute('href') || '';
        if (dl && href.indexOf('blob:') === 0) {
          var a = this;
          fetch(href).then(function (r) { return r.arrayBuffer(); }).then(function (buf) {
            var bytes = new Uint8Array(buf);
            var bin = '';
            var chunk = 0x8000;
            for (var i = 0; i < bytes.length; i += chunk) {
              bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
            }
            var b64 = btoa(bin);
            return FS.writeFile({ path: dl, data: b64, directory: 'DOCUMENTS' });
          }).then(function () {
            showToast('تم حفظ الملف «' + dl + '» في مجلد المستندات');
          }).catch(function () {
            origClick.call(a); // لو فشل الحفظ، جرّب الطريقة العادية
          });
          return;
        }
      } catch (_) {}
      return origClick.call(this);
    };
  }

  /* ---------- حالة جاهزية الجسر ---------- */
  window.SurveyAppNative = {
    isNative: true,
    hasGeolocation: !!Geo,
    hasFilesystem: !!FS
  };
})();
