/*
  Reordena a playlist "Ja no pente" usando a sessão do Spotify Web Player.
  Rode com open.spotify.com aberto e logado (versão desktop do site).
  Não precisa de app no developer dashboard.
  Fluxo: captura o token da sua sessão -> lê a playlist -> mostra a nova ordem
  -> pede confirmação -> salva backup -> regrava a ordem numa única chamada.
*/
(async () => {
  const PLAYLIST_ID = "5OZbOrKUrx643ztPq8PgY4";
  const ORDER = [
    "Them Bones", "Outshined", "Man in the Box", "Dam That River", "Spoonman",
    "Sex Type Thing", "Junkhead", "Pretty Noose", "We Die Young", "Breed",
    "Angry Chair", "Song For The Dead",
    "Would?", "Hunger Strike", "Again", "Jeremy", "Rooster", "Fell On Black Days",
    "Check My Brain", "Even Flow", "Sludge Factory", "Plush", "Hate To Feel",
    "Alive", "Grind", "Black Hole Sun",
    "Smells Like Teen Spirit", "Sunshine", "Heart-Shaped Box", "It Ain't Like That",
    "Vasoline", "Lithium", "Bleed The Freak", "Machinehead", "Real Thing", "In Bloom",
    "Big Empty", "Love, Hate, Love", "Interstate Love Song", "Hollow",
    "Come As You Are", "Stone",
    "Nutshell", "Black", "Down In A Hole", "Heaven Beside You", "Better Man",
    "I Stay Away", "Daughter", "No Excuses", "Over Now", "Last Kiss", "Creep",
    "Rearviewmirror", "Dead & Bloated", "Sea Of Sorrow", "You Know You're Right",
    "Crackerman", "Pretend We're Dead", "Nearly Lost You", "Died",
    "State of Love and Trust", "Israel's Son", "Acid Bubble", "School", "Freak",
    "Tomorrow", "Far Behind", "What the Hell Have I",
    "Trippin' on a Hole in a Paper Heart", "Shine", "Confusion", "Piece of Pie",
    "Miss You Love", "I Know Somethin (Bout You)", "The Greatest View",
    "I Can't Remember", "Foxey Lady"
  ];

  const box = document.createElement("div");
  box.style.cssText = "position:fixed;z-index:2147483647;left:8px;right:8px;bottom:8px;" +
    "max-height:60vh;overflow:auto;background:#111;color:#1db954;font:12px/1.4 monospace;" +
    "padding:10px;border:2px solid #1db954;border-radius:8px;white-space:pre-wrap";
  document.body.appendChild(box);
  const log = (m) => { box.textContent += m + "\n"; box.scrollTop = box.scrollHeight; console.log(m); };

  const violations = [];
  document.addEventListener("securitypolicyviolation", (e) => violations.push(`${e.violatedDirective} -> ${e.blockedURI}`));

  const norm = (s) => s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase()
    .replace(/\s*\(.*?\)/g, "").replace(/\s+-\s+.*$/, "")
    .replace(/[^a-z0-9]+/g, " ").trim();

  const grabToken = () => new Promise((resolve, reject) => {
    const origFetch = window.fetch;
    const origSet = XMLHttpRequest.prototype.setRequestHeader;
    let finished = false;
    const restore = () => { window.fetch = origFetch; XMLHttpRequest.prototype.setRequestHeader = origSet; };
    const done = (t) => { if (finished) return; finished = true; restore(); resolve(t); };
    const check = (v) => { if (v && /^Bearer /i.test(v)) done(v.slice(7)); };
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
    setTimeout(() => { if (!finished) { finished = true; restore(); reject(new Error("não capturei o token em 60s")); } }, 60000);
  });

  try {
    let token = window.SPOTIFY_TOKEN || null;
    if (!token) {
      log("Capturando o token da sua sessão...\nSe demorar, toque em algo no player (abrir uma playlist, buscar, dar play).");
      token = await grabToken();
    }
    log("Token OK.");

    const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
    const api = async (path, opts = {}, attempt = 0) => {
      const headers = { Authorization: "Bearer " + token };
      if (opts.body) headers["Content-Type"] = "application/json";
      const url = "https://api.spotify.com/v1" + path;
      let r;
      try {
        r = await fetch(url, { ...opts, headers });
      } catch (e1) {
        log(`fetch falhou (${e1.name}: ${e1.message}), tentando via XHR...`);
        try {
          r = await new Promise((resolve, reject) => {
            const x = new XMLHttpRequest();
            x.open(opts.method || "GET", url);
            for (const k in headers) x.setRequestHeader(k, headers[k]);
            x.onload = () => resolve({ ok: x.status >= 200 && x.status < 300, status: x.status,
              headers: { get: (h) => x.getResponseHeader(h) },
              text: async () => x.responseText, json: async () => JSON.parse(x.responseText) });
            x.onerror = () => reject(new Error("XHR network error"));
            x.send(opts.body || null);
          });
        } catch (e2) {
          await new Promise((res) => setTimeout(res, 300));
          throw new Error(`rede bloqueada em ${path}. fetch: ${e1.message} | xhr: ${e2.message}` +
            (violations.length ? ` | CSP: ${violations.join("; ")}` : " | nenhuma violação de CSP registrada"));
        }
      }
      if (r.status === 429 && attempt < 5) {
        const ra = parseInt((r.headers && r.headers.get && r.headers.get("retry-after")) || "0", 10);
        const wait = Math.max(ra, 5 * 2 ** attempt);
        if (wait > 600) throw new Error(`429 com Retry-After de ${ra}s (~${Math.round(ra / 60)} min). Espere e rode de novo.`);
        log(`429 (limite de requisições). Esperando ${wait}s... (tentativa ${attempt + 1}/5)`);
        await sleep(wait * 1000);
        return api(path, opts, attempt + 1);
      }
      if (!r.ok) throw new Error(r.status + " " + (await r.text()).slice(0, 200));
      return r.status === 204 ? null : r.json();
    };

    let base = null;
    let tracks = [];
    for (const ep of ["items", "tracks"]) {
      try {
        tracks = [];
        let url = `/playlists/${PLAYLIST_ID}/${ep}?limit=100`;
        while (url) {
          const page = await api(url);
          for (const it of page.items) {
            const t = it.item || it.track;
            if (t && t.uri) tracks.push(t);
          }
          url = page.next ? page.next.replace("https://api.spotify.com/v1", "") : null;
        }
        base = ep;
        break;
      } catch (e) { log(`/${ep} falhou: ${e.message}`); }
    }
    if (!base) throw new Error("não consegui ler a playlist.");
    log(`Playlist lida: ${tracks.length} faixas.`);

    const byKey = new Map();
    for (const t of tracks) {
      const k = norm(t.name);
      if (byKey.has(k)) { log("Aviso: título repetido, mantendo o 1º: " + t.name); continue; }
      byKey.set(k, t);
    }
    const ordered = [];
    const missing = [];
    for (const title of ORDER) {
      const k = norm(title);
      if (byKey.has(k)) { ordered.push(byKey.get(k)); byKey.delete(k); }
      else missing.push(title);
    }
    const leftovers = [...byKey.values()];
    const finalList = ordered.concat(leftovers);

    log("\nNova ordem:");
    finalList.forEach((t, i) => log(`${String(i + 1).padStart(2)}. ${t.name} - ${(t.artists && t.artists[0] && t.artists[0].name) || ""}`));
    if (missing.length) log("\nNão encontradas (ignoradas):\n  - " + missing.join("\n  - "));
    if (leftovers.length) log("\nFora da lista (vão pro final):\n  - " + leftovers.map((t) => t.name).join("\n  - "));

    if (finalList.length !== tracks.length) throw new Error("contagem diferente da original; nada foi alterado.");
    if (finalList.length > 100) throw new Error("mais de 100 faixas; este script só cobre até 100.");

    const original = tracks.map((t) => t.uri);
    try { localStorage.setItem("backup_ja_no_pente", JSON.stringify(original)); } catch (e) { }
    console.log("BACKUP (ordem original):", JSON.stringify(original));

    if (!confirm(`Aplicar a nova ordem nas ${finalList.length} faixas?`)) { log("\nCancelado. Nada foi alterado."); return; }

    await api(`/playlists/${PLAYLIST_ID}/${base}`, {
      method: "PUT",
      body: JSON.stringify({ uris: finalList.map((t) => t.uri) })
    });
    log("\nPronto: playlist reordenada. Recarregue a página pra ver.");
  } catch (e) {
    log("\nERRO: " + e.message);
  }
})();
