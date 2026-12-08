(() => {
  const show = (t) => prompt("Token capturado. Copie tudo e cole no outro bookmarklet:", t);
  const origFetch = window.fetch;
  const origSet = XMLHttpRequest.prototype.setRequestHeader;
  let done = false;
  const restore = () => { window.fetch = origFetch; XMLHttpRequest.prototype.setRequestHeader = origSet; };
  const check = (v) => { if (!done && v && /^Bearer /i.test(v)) { done = true; restore(); setTimeout(() => show(v.slice(7)), 0); } };
  window.fetch = function (input, init) {
    try {
      const h = init && init.headers;
      if (h instanceof Headers) check(h.get("authorization"));
      else if (Array.isArray(h)) { const p = h.find((x) => /^authorization$/i.test(x[0])); if (p) check(p[1]); }
      else if (h) check(h.authorization || h.Authorization);
      if (input instanceof Request) check(input.headers.get("authorization"));
    } catch (e) { }
    return origFetch.apply(this, arguments);
  };
  XMLHttpRequest.prototype.setRequestHeader = function (k, v) {
    if (/^authorization$/i.test(k)) check(v);
    return origSet.apply(this, arguments);
  };
  alert("Capturando token: feche este aviso e toque em algo no player (abrir playlist, buscar).");
  setTimeout(() => { if (!done) { done = true; restore(); alert("Não capturei o token em 60s."); } }, 60000);
})();
