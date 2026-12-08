# Spotify — reordenar playlist "Ja no pente"

- `reordenar_ja_no_pente.js`: roda no open.spotify.com logado; captura o token da sessão, lê a playlist e regrava a nova ordem (PUT). Faz backup da ordem original no `localStorage` (`backup_ja_no_pente`).
- `bookmarklet_ja_no_pente.txt`: mesmo script em formato bookmarklet (`javascript:`), para Safari no iPhone.
- `reordenar_ja_no_pente.py`: versão Python (spotipy + PKCE). Exige app no Spotify Developer Dashboard. Dry-run por padrão; `--apply` aplica.

