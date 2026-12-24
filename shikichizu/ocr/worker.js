// 画像の数字と住所を読む部分（Tesseract、Apache License 2.0）。画像は端末の外に出ない
let api = null, M = null;
onmessage = async e => { const d = e.data; try {
  if (d.init) { importScripts('core.js'); M = await TesseractCore({print() {}, printErr() {}}); const L = d.lang || 'eng'; M.FS.writeFile(L + '.traineddata', new Uint8Array(d.data)); api = new M.TessBaseAPI(); if (api.Init(null, L, 1)) throw new Error('init'); api.SetVariable('thresholding_method', '2'); if (L === 'eng') api.SetVariable('tessedit_char_whitelist', '0123456789.,-+ABCDEFGHIJKLMNOPQRSTUVWXYZ'); postMessage({id: d.id, ok: 1}); return; }
  M.FS.writeFile('/input', new Uint8Array(d.png)); api.SetVariable('tessedit_pageseg_mode', String(d.psm || 11)); api.SetVariable('user_defined_dpi', '200'); if (api.SetImageFile(1, 0) === 1) throw new Error('image'); api.Recognize(null); const t = api.GetTSVText(0); postMessage({id: d.id, ok: 1, words: t.split('\n').map(l => l.split('\t')).filter(c => c[0] === '5' && c[11] && c[11].trim()).map(c => ({x: +c[6], y: +c[7], w: +c[8], h: +c[9], c: +c[10], s: c[11].trim(), l: c.slice(1, 5).join()}))});
} catch (x) { postMessage({id: d.id, err: String(x && x.message || x)}); } };
