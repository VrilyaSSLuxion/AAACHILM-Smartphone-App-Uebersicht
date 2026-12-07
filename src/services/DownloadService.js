// @ts-check
/**
 * DownloadService.js – Dateien im Browser speichern („Download“) und Dateien auswählen („Upload“).
 *
 * Funktioniert auch bei file:// (lokale Offline-Datei). Der Browser legt die Datei im
 * Download-Ordner ab bzw. fragt nach dem Ort (je nach Browser-Einstellung, z. B. USB-Stick).
 *
 * Abhängigkeiten: nur Browser-APIs.
 * Verwendet von: SettingsController, SubscriptionsView (.ics), DevicesView (.ics).
 */
export class DownloadService {
  /**
   * Speichert Text oder Bytes als Datei.
   * @param {string} filename
   * @param {string|Uint8Array} content
   * @param {string} mime
   */
  save(filename, content, mime) {
    const blob = new Blob([/** @type {BlobPart} */ (content)], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  /**
   * Öffnet die Dateiauswahl und liefert den Text der gewählten Datei (oder null bei Abbruch).
   * @param {string} accept z. B. '.json,application/json'
   * @returns {Promise<{name:string, text:string}|null>}
   */
  pickText(accept) {
    return new Promise((resolve) => {
      const inp = document.createElement('input');
      inp.type = 'file';
      inp.accept = accept;
      inp.onchange = async () => {
        const f = inp.files?.[0];
        resolve(f ? { name: f.name, text: await f.text() } : null);
      };
      inp.click();
    });
  }
}
