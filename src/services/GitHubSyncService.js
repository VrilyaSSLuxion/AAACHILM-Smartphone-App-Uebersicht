// @ts-check
/**
 * GitHubSyncService.js – Abgleich über eine JSON-Datei in einem PRIVATEN GitHub-Repo.
 *
 * Ablauf: checkRepo() prüft, ob das Repo existiert und privat ist (öffentlich → Warnung, Upload
 * wird verweigert). upload() schreibt die Exportdatei (überschreibt nur diese eine Datei im Repo;
 * GitHub hebt jede Version in der Historie auf). download() holt den Inhalt.
 * Der Token liegt NUR lokal (SettingsService.local), nie in den Daten oder im Export.
 * Einzige Netzverbindung der App – nur wenn das Speicherziel „GitHub“ eingeschaltet ist.
 *
 * Abhängigkeiten: fetch (Browser).
 * Verwendet von: SettingsController (Knöpfe „Prüfen“, „Hochladen“, „Herunterladen“), Auto-Export.
 */

/** @typedef {{owner:string, repo:string, path:string, branch:string, token:string}} GitHubConfig */

/** UTF-8-Text → Base64 (GitHub-API erwartet Base64). @param {string} s @returns {string} */
export function utf8ToBase64(s) {
  const bytes = new TextEncoder().encode(s);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

/** Base64 → UTF-8-Text. @param {string} b @returns {string} */
export function base64ToUtf8(b) {
  const bin = atob(b.replace(/\s/g, ''));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

export class GitHubSyncService {
  /**
   * @param {GitHubConfig} c
   * @param {string} url
   * @param {RequestInit} [init]
   * @returns {Promise<Response>}
   */
  async req(c, url, init = {}) {
    if (!c.token) throw new Error('github.errNoToken');
    return fetch(`https://api.github.com${url}`, {
      ...init,
      headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${c.token}`, 'X-GitHub-Api-Version': '2022-11-28', ...(init.headers || {}) },
    });
  }

  /**
   * Prüft das Repo. Wirft Error mit i18n-Schlüssel bei Problemen.
   * @param {GitHubConfig} c
   * @returns {Promise<{private:boolean}>}
   */
  async checkRepo(c) {
    const r = await this.req(c, `/repos/${encodeURIComponent(c.owner)}/${encodeURIComponent(c.repo)}`);
    if (r.status === 401) throw new Error('github.errAuth');
    if (r.status === 404) throw new Error('github.errNotFound');
    if (!r.ok) throw new Error('github.errOther');
    const j = await r.json();
    return { private: !!j.private };
  }

  /** @param {GitHubConfig} c @returns {string} */
  contentUrl(c) {
    return `/repos/${encodeURIComponent(c.owner)}/${encodeURIComponent(c.repo)}/contents/${c.path.split('/').map(encodeURIComponent).join('/')}`;
  }

  /**
   * Lädt eine Datei hoch (legt sie an oder ersetzt die vorhandene). Nur bei privatem Repo.
   * @param {GitHubConfig} c
   * @param {string} text Dateiinhalt
   * @param {string} message Commit-Nachricht
   * @returns {Promise<void>}
   */
  async upload(c, text, message) {
    const info = await this.checkRepo(c);
    if (!info.private) throw new Error('github.errPublic');
    const head = await this.req(c, `${this.contentUrl(c)}?ref=${encodeURIComponent(c.branch)}`);
    const sha = head.ok ? (await head.json()).sha : undefined;
    const r = await this.req(c, this.contentUrl(c), {
      method: 'PUT',
      body: JSON.stringify({ message, content: utf8ToBase64(text), branch: c.branch, ...(sha ? { sha } : {}) }),
    });
    if (!r.ok) throw new Error('github.errUpload');
  }

  /**
   * Holt die Datei aus dem Repo.
   * @param {GitHubConfig} c
   * @returns {Promise<string>}
   */
  async download(c) {
    const r = await this.req(c, `${this.contentUrl(c)}?ref=${encodeURIComponent(c.branch)}`);
    if (r.status === 404) throw new Error('github.errNoFile');
    if (!r.ok) throw new Error('github.errOther');
    const j = await r.json();
    return base64ToUtf8(j.content || '');
  }
}
