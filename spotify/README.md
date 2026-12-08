# Spotify — reordenar playlist "Ja no pente"

- `reordenar_ja_no_pente.js`: roda no open.spotify.com logado; captura o token da sessão, lê a playlist e regrava a nova ordem (PUT). Faz backup da ordem original no `localStorage` (`backup_ja_no_pente`).
- `bookmarklet_ja_no_pente.txt`: mesmo script em formato bookmarklet (`javascript:`), para Safari no iPhone.
- `reordenar_ja_no_pente.py`: versão Python (spotipy + PKCE). Exige app no Spotify Developer Dashboard. Dry-run por padrão; `--apply` aplica.

## Se der "Failed to fetch" / "Load failed"
O open.spotify.com pode bloquear chamadas à Web API (CSP). Fluxo em 2 passos:
1. Em open.spotify.com logado, rode `bookmarklet_pegar_token.txt` e copie o token.
2. Abra https://example.com, rode `bookmarklet_ja_no_pente.txt` e cole o token quando pedir.
