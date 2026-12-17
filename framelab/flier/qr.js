/* Tiny QR code maker for the flier page: byte mode, error correction level M,
   versions 1-6 (up to 106 bytes, plenty for a FrameLab link). Follows the QR
   spec (ISO/IEC 18004) the same way Nayuki's reference encoder does.
   FrameQR.encode(text) returns { size, dark(x, y) }. */
(function (root) {
  "use strict";
  // Level M, per version: [error correction bytes per block, [data bytes of each block]]
  var BLOCKS = [null,
    [10, [16]], [16, [28]], [26, [44]], [18, [32, 32]], [24, [43, 43]], [16, [27, 27, 27, 27]]];

  function gfMul(x, y) {
    var z = 0;
    for (var i = 7; i >= 0; i--) {
      z = (z << 1) ^ ((z >>> 7) * 0x11d);
      z ^= ((y >>> i) & 1) * x;
    }
    return z;
  }
  function rsDivisor(degree) {
    var r = [];
    for (var i = 0; i < degree - 1; i++) r.push(0);
    r.push(1);
    var rootVal = 1;
    for (i = 0; i < degree; i++) {
      for (var j = 0; j < r.length; j++) {
        r[j] = gfMul(r[j], rootVal);
        if (j + 1 < r.length) r[j] ^= r[j + 1];
      }
      rootVal = gfMul(rootVal, 2);
    }
    return r;
  }
  function rsRemainder(data, divisor) {
    var r = divisor.map(function () { return 0; });
    data.forEach(function (b) {
      var factor = b ^ r.shift();
      r.push(0);
      divisor.forEach(function (c, i) { r[i] ^= gfMul(c, factor); });
    });
    return r;
  }
  function utf8(text) {
    var s = unescape(encodeURIComponent(text)), out = [];
    for (var i = 0; i < s.length; i++) out.push(s.charCodeAt(i));
    return out;
  }

  function encode(text) {
    var bytes = utf8(text), ver = 0;
    for (var v = 1; v <= 6; v++) {
      var cap = BLOCKS[v][1].reduce(function (a, b) { return a + b; }, 0);
      if (4 + 8 + bytes.length * 8 <= cap * 8) { ver = v; break; }
    }
    if (!ver) throw new Error("Text too long for this QR maker");
    var ecLen = BLOCKS[ver][0], dataLens = BLOCKS[ver][1];
    var capBytes = dataLens.reduce(function (a, b) { return a + b; }, 0);

    // Bit stream: mode, length, data, terminator, padding.
    var bits = [];
    function put(val, n) { for (var i = n - 1; i >= 0; i--) bits.push((val >>> i) & 1); }
    put(4, 4); put(bytes.length, 8);
    bytes.forEach(function (b) { put(b, 8); });
    put(0, Math.min(4, capBytes * 8 - bits.length));
    while (bits.length % 8) bits.push(0);
    var data = [];
    for (var i = 0; i < bits.length; i += 8) {
      var b = 0;
      for (var k = 0; k < 8; k++) b = (b << 1) | bits[i + k];
      data.push(b);
    }
    for (var pad = 0xec; data.length < capBytes; pad ^= 0xec ^ 0x11) data.push(pad);

    // Split into blocks, add error correction, interleave.
    var div = rsDivisor(ecLen), blocks = [], ecs = [], at = 0;
    dataLens.forEach(function (n) {
      var blk = data.slice(at, at + n); at += n;
      blocks.push(blk); ecs.push(rsRemainder(blk, div));
    });
    var codewords = [], maxLen = Math.max.apply(null, dataLens);
    for (i = 0; i < maxLen; i++) blocks.forEach(function (blk) { if (i < blk.length) codewords.push(blk[i]); });
    for (i = 0; i < ecLen; i++) ecs.forEach(function (ec) { codewords.push(ec[i]); });

    // Function patterns.
    var size = ver * 4 + 17, mods = [], fn = [];
    for (var y = 0; y < size; y++) { mods.push([]); fn.push([]); for (var x = 0; x < size; x++) { mods[y].push(false); fn[y].push(false); } }
    function setF(x, y, d) { mods[y][x] = d; fn[y][x] = true; }
    for (i = 0; i < size; i++) { setF(6, i, i % 2 === 0); setF(i, 6, i % 2 === 0); }
    [[3, 3], [size - 4, 3], [3, size - 4]].forEach(function (c) {
      for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) {
        var xx = c[0] + dx, yy = c[1] + dy;
        if (xx < 0 || yy < 0 || xx >= size || yy >= size) continue;
        var d = Math.max(Math.abs(dx), Math.abs(dy));
        setF(xx, yy, d !== 2 && d !== 4);
      }
    });
    if (ver >= 2) {
      var a = size - 7;
      for (var dy2 = -2; dy2 <= 2; dy2++) for (var dx2 = -2; dx2 <= 2; dx2++)
        setF(a + dx2, a + dy2, Math.max(Math.abs(dx2), Math.abs(dy2)) !== 1);
    }
    function drawFormat(mask) {
      var d = (0 << 3) | mask, rem = d; // level M is 00
      for (var j = 0; j < 10; j++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
      var f = ((d << 10) | rem) ^ 0x5412;
      function bit(n) { return ((f >>> n) & 1) !== 0; }
      for (j = 0; j <= 5; j++) setF(8, j, bit(j));
      setF(8, 7, bit(6)); setF(8, 8, bit(7)); setF(7, 8, bit(8));
      for (j = 9; j < 15; j++) setF(14 - j, 8, bit(j));
      for (j = 0; j < 8; j++) setF(size - 1 - j, 8, bit(j));
      for (j = 8; j < 15; j++) setF(8, size - 15 + j, bit(j));
      setF(8, size - 8, true);
    }
    drawFormat(0); // reserve the format areas

    // Data in the zigzag.
    var n = 0;
    for (var right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (var vert = 0; vert < size; vert++) for (var j2 = 0; j2 < 2; j2++) {
        var cx = right - j2, up = ((right + 1) & 2) === 0, cy = up ? size - 1 - vert : vert;
        if (!fn[cy][cx] && n < codewords.length * 8) {
          mods[cy][cx] = ((codewords[n >>> 3] >>> (7 - (n & 7))) & 1) !== 0;
          n++;
        }
      }
    }

    var MASKS = [
      function (x, y) { return (x + y) % 2 === 0; },
      function (x, y) { return y % 2 === 0; },
      function (x) { return x % 3 === 0; },
      function (x, y) { return (x + y) % 3 === 0; },
      function (x, y) { return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0; },
      function (x, y) { return x * y % 2 + x * y % 3 === 0; },
      function (x, y) { return (x * y % 2 + x * y % 3) % 2 === 0; },
      function (x, y) { return ((x + y) % 2 + x * y % 3) % 2 === 0; }
    ];
    function applyMask(m) {
      for (var yy = 0; yy < size; yy++) for (var xx = 0; xx < size; xx++)
        if (!fn[yy][xx] && MASKS[m](xx, yy)) mods[yy][xx] = !mods[yy][xx];
    }
    function penalty() {
      var p = 0, dark = 0, yy, xx;
      function lines(get) {
        for (var a2 = 0; a2 < size; a2++) {
          var run = 1, s = "";
          for (var b2 = 0; b2 < size; b2++) {
            var c = get(a2, b2);
            s += c ? "1" : "0";
            if (b2 > 0) {
              if (c === get(a2, b2 - 1)) run++;
              else { if (run >= 5) p += run - 2; run = 1; }
            }
          }
          if (run >= 5) p += run - 2;
          var re = /(?=(10111010000|00001011101))/g;
          while (re.exec(s)) { p += 40; re.lastIndex++; }
        }
      }
      lines(function (r, c) { return mods[r][c]; });
      lines(function (r, c) { return mods[c][r]; });
      for (yy = 0; yy < size - 1; yy++) for (xx = 0; xx < size - 1; xx++) {
        var c0 = mods[yy][xx];
        if (c0 === mods[yy][xx + 1] && c0 === mods[yy + 1][xx] && c0 === mods[yy + 1][xx + 1]) p += 3;
      }
      for (yy = 0; yy < size; yy++) for (xx = 0; xx < size; xx++) if (mods[yy][xx]) dark++;
      p += Math.floor(Math.abs(dark * 20 - size * size * 10) / (size * size)) * 10;
      return p;
    }
    var best = 0, bestP = Infinity;
    for (var m = 0; m < 8; m++) {
      applyMask(m); drawFormat(m);
      var pen = penalty();
      if (pen < bestP) { bestP = pen; best = m; }
      applyMask(m); // undo
    }
    applyMask(best); drawFormat(best);
    return { size: size, version: ver, dark: function (x, y) { return mods[y][x]; } };
  }

  // An SVG string with a 4-module quiet zone, for crisp printing at any size.
  function svg(text, color) {
    var q = encode(text), d = "", s = q.size + 8;
    for (var y = 0; y < q.size; y++) for (var x = 0; x < q.size; x++)
      if (q.dark(x, y)) d += "M" + (x + 4) + " " + (y + 4) + "h1v1h-1z";
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + s + " " + s + '" shape-rendering="crispEdges">' +
      '<rect width="' + s + '" height="' + s + '" fill="#fff"/><path d="' + d + '" fill="' + (color || "#000") + '"/></svg>';
  }

  root.FrameQR = { encode: encode, svg: svg };
})(typeof window !== "undefined" ? window : this);
