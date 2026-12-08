#!/usr/bin/env python3
"""
Reordena a playlist "Ja no pente" no Spotify para a ordem combinada.

Uso:
  pip install spotipy
  export SPOTIPY_CLIENT_ID="seu_client_id"
  python reordenar_ja_no_pente.py            # dry-run: só mostra o que faria
  python reordenar_ja_no_pente.py --apply    # aplica a nova ordem

Setup (uma vez):
  1. https://developer.spotify.com/dashboard -> Create app
  2. Redirect URI: http://127.0.0.1:8888/callback
  3. Marque "Web API", salve e copie o Client ID
  (em modo de desenvolvimento só contas liberadas no app funcionam; a sua já é a dona)

Antes de aplicar, o script salva a ordem atual em backup_ja_no_pente.txt (URIs),
para você poder reverter.
"""
import re
import sys
import unicodedata

import spotipy
from spotipy.oauth2 import SpotifyPKCE

PLAYLIST_ID = "5OZbOrKUrx643ztPq8PgY4"
REDIRECT_URI = "http://127.0.0.1:8888/callback"
SCOPE = "playlist-read-private playlist-read-collaborative playlist-modify-public playlist-modify-private"

NEW_ORDER = [
    # 1. Abertura pesada
    "Them Bones", "Outshined", "Man in the Box", "Dam That River", "Spoonman",
    "Sex Type Thing", "Junkhead", "Pretty Noose", "We Die Young", "Breed",
    "Angry Chair", "Song For The Dead",
    # 2. Riff e groove
    "Would?", "Hunger Strike", "Again", "Jeremy", "Rooster", "Fell On Black Days",
    "Check My Brain", "Even Flow", "Sludge Factory", "Plush", "Hate To Feel",
    "Alive", "Grind", "Black Hole Sun",
    # 3. Hinos
    "Smells Like Teen Spirit", "Sunshine", "Heart-Shaped Box", "It Ain't Like That",
    "Vasoline", "Lithium", "Bleed The Freak", "Machinehead", "Real Thing", "In Bloom",
    "Big Empty", "Love, Hate, Love", "Interstate Love Song", "Hollow",
    "Come As You Are", "Stone",
    # 4. Respiro
    "Nutshell", "Black", "Down In A Hole", "Heaven Beside You", "Better Man",
    "I Stay Away", "Daughter", "No Excuses", "Over Now", "Last Kiss", "Creep",
    # 5. Retomada
    "Rearviewmirror", "Dead & Bloated", "Sea Of Sorrow", "You Know You're Right",
    "Crackerman", "Pretend We're Dead", "Nearly Lost You", "Died",
    "State of Love and Trust", "Israel's Son", "Acid Bubble", "School", "Freak",
    # 6. Lado B e saída
    "Tomorrow", "Far Behind", "What the Hell Have I",
    "Trippin' on a Hole in a Paper Heart", "Shine", "Confusion", "Piece of Pie",
    "Miss You Love", "I Know Somethin (Bout You)", "The Greatest View",
    "I Can't Remember", "Foxey Lady",
]


def norm(title: str) -> str:
    """Normaliza o título: remove '- Remastered 2014', '(2022 Remaster)', pontuação etc."""
    s = unicodedata.normalize("NFKD", title).encode("ascii", "ignore").decode().lower()
    s = re.sub(r"\s*\(.*?\)", "", s)      # (2022 Remaster), (Bout You)
    s = re.sub(r"\s+-\s+.*$", "", s)      # - Remastered 2014
    s = re.sub(r"[^a-z0-9]+", " ", s).strip()
    return s


def fetch_tracks(sp, playlist_id):
    tracks = []
    page = sp.playlist_items(
        playlist_id,
        fields="items(track(uri,name,artists(name))),next",
        additional_types=["track"],
    )
    while page:
        for it in page["items"]:
            t = it.get("track")
            if t and t.get("uri"):
                tracks.append(t)
        page = sp.next(page) if page.get("next") else None
    return tracks


def main():
    apply = "--apply" in sys.argv

    keys = [norm(t) for t in NEW_ORDER]
    if len(set(keys)) != len(keys):
        sys.exit("Erro: títulos duplicados na NEW_ORDER após normalização.")

    # open_browser=False: imprime o link de login e pede pra colar a URL de retorno
    # (funciona no iPhone via a-Shell, sem servidor local)
    sp = spotipy.Spotify(auth_manager=SpotifyPKCE(
        redirect_uri=REDIRECT_URI, scope=SCOPE, open_browser=False))
    current = fetch_tracks(sp, PLAYLIST_ID)
    print(f"Faixas atuais na playlist: {len(current)}")

    by_key = {}
    for t in current:
        k = norm(t["name"])
        if k in by_key:
            print(f"Aviso: título repetido na playlist: {t['name']} (mantendo a 1ª ocorrência)")
            continue
        by_key[k] = t

    ordered, missing = [], []
    for title, k in zip(NEW_ORDER, keys):
        if k in by_key:
            ordered.append(by_key.pop(k))
        else:
            missing.append(title)

    leftovers = list(by_key.values())  # estavam na playlist mas não na lista -> vão pro fim
    final = ordered + leftovers

    for i, t in enumerate(final, 1):
        print(f"{i:2d}. {t['name']} - {t['artists'][0]['name']}")
    if missing:
        print("\nNão encontradas na playlist (ignoradas):", *missing, sep="\n  - ")
    if leftovers:
        print("\nNão estavam na ordem combinada (foram pro final):",
              *[t["name"] for t in leftovers], sep="\n  - ")

    if len(final) != len(current):
        sys.exit("\nErro: contagem final difere da original. Nada foi alterado.")

    if not apply:
        print("\nDry-run. Rode com --apply para aplicar.")
        return

    with open("backup_ja_no_pente.txt", "w") as f:
        f.write("\n".join(t["uri"] for t in current))
    print("\nBackup da ordem atual salvo em backup_ja_no_pente.txt")

    uris = [t["uri"] for t in final]
    sp.playlist_replace_items(PLAYLIST_ID, uris[:100])  # 78 faixas: cabe numa chamada
    for i in range(100, len(uris), 100):
        sp.playlist_add_items(PLAYLIST_ID, uris[i:i + 100])
    print("Pronto: playlist reordenada.")


if __name__ == "__main__":
    main()
