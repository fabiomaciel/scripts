/*
  Reordena a playlist "Ja no pente" sem ler a playlist pela API.
  Rode no console com a playlist aberta em open.spotify.com/playlist/5OZbOrKUrx643ztPq8PgY4 (logado).
  1) captura o token da sessão; 2) rola a lista na tela e coleta os IDs das faixas;
  3) mostra a nova ordem e pede confirmação; 4) uma única chamada PUT grava a ordem.
  Mesmas 78 faixas, só muda a ordem (a data de adição é resetada).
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
    "padding:10px;border:2px solid #1db954;border-radius:8px;white-space:pre-wrap;pointer-events:none";
  document.body.appendChild(box);
  const log = (m) => { box.textContent += m + "\n"; box.scrollTop = box.scrollHeight; console.log(m); };
  const sleep = (ms) => new Promise((res) => setTimeout(res, ms));

  const norm = (s) => s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/'|\u2019/g, "").replace(/\s*\(.*?\)/g, "").replace(/\s+-\s+.*$/, "")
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

  const scrollableParent = (el) => {
    for (let p = el.parentElement; p; p = p.parentElement) {
      const oy = getComputedStyle(p).overflowY;
      if ((oy === "auto" || oy === "scroll") && p.scrollHeight > p.clientHeight + 10) return p;
    }
    return document.scrollingElement;
  };

  const collectFromDom = async () => {
    const grid = document.querySelector("[data-testid=\"playlist-tracklist\"]") || document.querySelector("[role=\"grid\"]");
    if (!grid) throw new Error("não achei a lista de faixas na tela. Abra a página da playlist.");
    const total = parseInt(grid.getAttribute("aria-rowcount") || "0", 10) - 1;
    const scroller = scrollableParent(grid);
    const byIndex = new Map();
    let stale = 0;
    scroller.scrollTop = 0;
    await sleep(800);
    while (stale < 6) {
      const before = byIndex.size;
      for (const row of grid.querySelectorAll("[role=\"row\"][aria-rowindex]")) {
        const idx = parseInt(row.getAttribute("aria-rowindex"), 10);
        if (idx < 2 || byIndex.has(idx)) continue;
        const a = row.querySelector("a[href*=\"/track/\"]");
        if (!a) throw new Error(`linha ${idx - 1} sem link de faixa (arquivo local ou indisponível?). Abortado.`);
        const id = a.getAttribute("href").split("/track/")[1].split(/[?#/]/)[0];
        byIndex.set(idx, { uri: "spotify:track:" + id, name: a.textContent.trim() });
      }
      if (total > 0 && byIndex.size >= total) break;
      stale = byIndex.size === before ? stale + 1 : 0;
      scroller.scrollTop += Math.max(200, scroller.clientHeight * 0.7);
      await sleep(500);
    }
    const list = [...byIndex.entries()].sort((a, b) => a[0] - b[0]).map((e) => e[1]);
    if (total > 0 && list.length !== total) throw new Error(`coletei ${list.length} de ${total} faixas. Role a lista até o fim manualmente e rode de novo.`);
    return list;
  };

  try {
    if (!location.pathname.includes(PLAYLIST_ID)) throw new Error("abra a playlist em open.spotify.com/playlist/" + PLAYLIST_ID + " e rode de novo.");

    let token = window.SPOTIFY_TOKEN || null;
    if (!token) {
      log("Capturando o token da sua sessão... se demorar, toque em algo no player.");
      token = await grabToken();
    }
    log("Token OK. Coletando faixas da tela (vai rolar a lista)...");

    const tracks = await collectFromDom();
    log(`Coletadas ${tracks.length} faixas.`);

    const byKey = new Map();
    for (const t of tracks) {
      const k = norm(t.name);
      if (byKey.has(k)) throw new Error("título repetido na playlist: " + t.name + ". Abortado.");
      byKey.set(k, t);
    }
    const ordered = [];
    const missing = [];
    for (const title of ORDER) {
      const k = norm(title);
      if (byKey.has(k)) { ordered.push(byKey.get(k)); byKey.delete(k); }
      else missing.push(title);
    }
    const finalList = ordered.concat([...byKey.values()]);
    if (missing.length) log("Não encontradas na tela:\n  - " + missing.join("\n  - "));
    if (byKey.size) log("Sem posição definida (vão pro final):\n  - " + [...byKey.values()].map((t) => t.name).join("\n  - "));

    const a = tracks.map((t) => t.uri).sort().join();
    const b = finalList.map((t) => t.uri).sort().join();
    if (a !== b) throw new Error("conjunto de faixas mudou; nada foi alterado.");
    if (finalList.length > 100) throw new Error("mais de 100 faixas; não suportado.");

    log("\nNova ordem:");
    finalList.forEach((t, i) => log(`${String(i + 1).padStart(2)}. ${t.name}`));

    const original = tracks.map((t) => t.uri);
    try { localStorage.setItem("backup_ja_no_pente", JSON.stringify(original)); } catch (e) { }
    console.log("BACKUP (ordem original):", JSON.stringify(original));

    if (!confirm(`Aplicar a nova ordem nas ${finalList.length} faixas? (mesmas faixas, só a ordem muda)`)) { log("\nCancelado. Nada foi alterado."); return; }

    const put = async (ep, attempt = 0) => {
      const r = await fetch(`https://api.spotify.com/v1/playlists/${PLAYLIST_ID}/${ep}`, {
        method: "PUT",
        headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
        body: JSON.stringify({ uris: finalList.map((t) => t.uri) })
      });
      if (r.status === 429 && attempt < 5) {
        const ra = parseInt(r.headers.get("retry-after") || "0", 10);
        const wait = Math.max(ra, 5 * 2 ** attempt);
        if (wait > 600) throw new Error(`429: Spotify pediu ${Math.round(ra / 60)} min de espera. Rode de novo depois.`);
        log(`429, esperando ${wait}s (tentativa ${attempt + 1}/5)...`);
        await sleep(wait * 1000);
        return put(ep, attempt + 1);
      }
      return r;
    };

    let r = await put("items");
    if (r.status === 404 || r.status === 410) { log("/items indisponível, usando /tracks..."); r = await put("tracks"); }
    if (!r.ok) throw new Error(r.status + " " + (await r.text()).slice(0, 200));
    log("\nPronto: playlist reordenada. Recarregue a página pra ver.");
  } catch (e) {
    log("\nERRO: " + e.message);
  }
})();
