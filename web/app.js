// All generation happens here, in the browser. Nothing is ever sent to the server.
(function () {
  'use strict';

  // Encode as real UTF-8 (the library's default truncates each char to one byte).
  var encoder = new TextEncoder();
  qrcode.stringToBytes = function (s) { return Array.from(encoder.encode(s)); };

  var MARGIN = 4; // quiet zone, in modules (the spec minimum)
  var $ = function (id) { return document.getElementById(id); };
  var els = {
    text: $('text'), ssid: $('ssid'), sec: $('wifi-sec'), pass: $('wifi-pass'), hidden: $('wifi-hidden'),
    ecc: $('ecc'), size: $('size'), sizeOut: $('size-out'), fg: $('fg'), bg: $('bg'),
    canvas: $('canvas'), placeholder: $('placeholder'), status: $('status'),
    png: $('dl-png'), svg: $('dl-svg'), copy: $('copy'),
    tabText: $('tab-text'), tabWifi: $('tab-wifi'), panelText: $('panel-text'), panelWifi: $('panel-wifi')
  };
  var mode = 'text';
  var current = null; // the last successfully built qrcode object
  var copiedTimer = null;

  // WIFI: payload escaping per the ZXing spec: \ ; , : " are backslash-escaped.
  function wifiEscape(s) { return s.replace(/([\\;,:"])/g, '\\$1'); }

  function payload() {
    if (mode === 'text') return els.text.value;
    var ssid = els.ssid.value;
    if (!ssid) return '';
    var sec = els.sec.value;
    var out = 'WIFI:T:' + sec + ';S:' + wifiEscape(ssid) + ';';
    if (sec !== 'nopass') out += 'P:' + wifiEscape(els.pass.value) + ';';
    if (els.hidden.checked) out += 'H:true;';
    return out + ';';
  }

  function build(data) {
    var qr = qrcode(0, els.ecc.value); // 0 = smallest version that fits
    qr.addData(data, 'Byte');
    qr.make();
    return qr;
  }

  function draw(canvas, qr, px) {
    var n = qr.getModuleCount() + MARGIN * 2;
    var scale = Math.max(1, Math.floor(px / n));
    var size = n * scale;
    canvas.width = size;
    canvas.height = size;
    var ctx = canvas.getContext('2d');
    ctx.fillStyle = els.bg.value;
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = els.fg.value;
    var count = qr.getModuleCount();
    for (var r = 0; r < count; r++) {
      for (var c = 0; c < count; c++) {
        if (qr.isDark(r, c)) ctx.fillRect((c + MARGIN) * scale, (r + MARGIN) * scale, scale, scale);
      }
    }
  }

  function svgString(qr) {
    var count = qr.getModuleCount();
    var n = count + MARGIN * 2;
    var d = '';
    for (var r = 0; r < count; r++) {
      for (var c = 0; c < count; c++) {
        if (qr.isDark(r, c)) d += 'M' + (c + MARGIN) + ' ' + (r + MARGIN) + 'h1v1h-1z';
      }
    }
    return '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + n + ' ' + n + '" shape-rendering="crispEdges">' +
      '<rect width="100%" height="100%" fill="' + els.bg.value + '"/>' +
      '<path fill="' + els.fg.value + '" d="' + d + '"/></svg>\n';
  }

  function setEnabled(on) {
    els.png.disabled = els.svg.disabled = !on;
    els.copy.disabled = !on || !(native || (navigator.clipboard && window.ClipboardItem));
  }

  function render() {
    var data = payload();
    els.status.textContent = '';
    current = null;
    if (!data) {
      els.canvas.hidden = true;
      els.placeholder.hidden = false;
      setEnabled(false);
      return;
    }
    try {
      current = build(data);
    } catch (e) {
      els.canvas.hidden = true;
      els.placeholder.hidden = false;
      els.status.textContent = 'Too much text for a QR code at this error-correction level. Shorten it or choose a lower level.';
      setEnabled(false);
      return;
    }
    draw(els.canvas, current, 512);
    els.canvas.hidden = false;
    els.placeholder.hidden = true;
    setEnabled(true);
  }

  function filename(ext) { return 'qr-code.' + ext; }

  // Android app (Capacitor): <a download> and image clipboard writes don't work in a
  // WebView, so files go to the app's private cache and out through the system share
  // sheet ("Save to Files", Photos, messaging apps...). No storage permission needed.
  var native = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());

  function blobToBase64(blob) {
    return new Promise(function (resolve, reject) {
      var r = new FileReader();
      r.onload = function () { resolve(String(r.result).split(',')[1]); };
      r.onerror = reject;
      r.readAsDataURL(blob);
    });
  }

  function shareNative(blob, name) {
    var P = window.Capacitor.Plugins;
    return blobToBase64(blob).then(function (data) {
      return P.Filesystem.writeFile({ path: name, data: data, directory: 'CACHE' });
    }).then(function (res) {
      return P.Share.share({ title: 'QR code', files: [res.uri] });
    }).catch(function (e) {
      // Dismissing the share sheet rejects with "Share canceled"; that isn't an error.
      if (!/cancel/i.test(String(e && e.message))) els.status.textContent = 'Could not share the file.';
    });
  }

  function output(blob, name) {
    if (native) shareNative(blob, name);
    else save(blob, name);
  }

  function save(blob, name) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function pngBlob(cb) {
    var c = document.createElement('canvas');
    draw(c, current, +els.size.value);
    c.toBlob(cb, 'image/png');
  }

  els.png.addEventListener('click', function () {
    if (current) pngBlob(function (b) { output(b, filename('png')); });
  });
  els.svg.addEventListener('click', function () {
    if (current) output(new Blob([svgString(current)], { type: 'image/svg+xml' }), filename('svg'));
  });
  function copied() {
    els.status.textContent = 'Copied to clipboard.';
    // Swap the icon to a checkmark for 2s; restart the timer on repeat clicks.
    els.copy.classList.add('copied');
    clearTimeout(copiedTimer);
    copiedTimer = setTimeout(function () { els.copy.classList.remove('copied'); }, 2000);
  }

  // Android app: the WebView can't put images on the clipboard, so the PNG goes to the
  // app cache and a small native plugin (ImageClipboardPlugin.java) copies it as a real image.
  function copyNative(blob) {
    var P = window.Capacitor.Plugins;
    var name = 'clipboard-' + filename('png');
    blobToBase64(blob).then(function (data) {
      return P.Filesystem.writeFile({ path: name, data: data, directory: 'CACHE' });
    }).then(function () {
      return P.ImageClipboard.copy({ path: name });
    }).then(copied, function () {
      els.status.textContent = 'Could not copy. Use Share instead.';
    });
  }

  els.copy.addEventListener('click', function () {
    if (!current) return;
    pngBlob(function (b) {
      if (native) { copyNative(b); return; }
      navigator.clipboard.write([new ClipboardItem({ 'image/png': b })]).then(
        copied,
        function () { els.status.textContent = 'Your browser blocked the copy. Use Download instead.'; }
      );
    });
  });

  function selectTab(which) {
    mode = which;
    var text = which === 'text';
    els.tabText.setAttribute('aria-selected', text);
    els.tabWifi.setAttribute('aria-selected', !text);
    els.panelText.hidden = !text;
    els.panelWifi.hidden = text;
    (text ? els.text : els.ssid).focus();
    render();
  }
  els.tabText.addEventListener('click', function () { selectTab('text'); });
  els.tabWifi.addEventListener('click', function () { selectTab('wifi'); });

  els.size.addEventListener('input', function () { els.sizeOut.textContent = els.size.value; });
  [els.text, els.ssid, els.pass, els.sec, els.hidden, els.ecc, els.fg, els.bg].forEach(function (el) {
    el.addEventListener('input', render);
  });
  els.sec.addEventListener('change', function () {
    els.pass.disabled = els.sec.value === 'nopass';
    render();
  });

  if (native) {
    document.documentElement.classList.add('native');
    els.png.title = 'Share PNG'; els.png.setAttribute('aria-label', 'Share PNG');
    els.svg.title = 'Share SVG'; els.svg.setAttribute('aria-label', 'Share SVG');
    var privacy = document.querySelector('.privacy');
    if (privacy) privacy.textContent = 'Your QR code is made on this device. This app has no internet access, so nothing you type can leave your phone.';
  }

  render();
})();
