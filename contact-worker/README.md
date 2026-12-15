# Weltcup-Helferkontakt

Eigenständiger Cloudflare Worker. Die Clubwebsite bleibt auf GitHub Pages und verlinkt als «E-Mail-Adresse anzeigen» auf den Worker. Kein DNS-Umzug nötig. Die Adresse wird weder im Quellcode noch vor der Bot-Prüfung ausgeliefert. Die heutige Agenda-Verbindung wird erst in einer separaten Änderung ersetzt, sobald der neue Kontakt live getestet ist.

1. Im Cloudflare-Konto des Clubs einen Worker und ein Turnstile-Widget (Managed) mit dem exakten Worker-Hostname einrichten.
2. Das Beispiel als lokale Wrangler-Konfiguration kopieren, Hostname und **öffentlichen** Site Key setzen. Die lokale Datei nicht committen.
3. TURNSTILE_SECRET und CONTACT_EMAIL über die Cloudflare-Secret-Verwaltung hinterlegen. Keine echten Werte in Git speichern. Worker anhand der lokalen Konfiguration veröffentlichen.
4. GET ohne Adresse, ungültiges Token ohne Adresse und echte erfolgreiche Prüfung testen. Erst danach Agenda-Link umstellen und die bisherige Kontaktangabe aus dem aktuellen öffentlichen Paket entfernen.

Die zuvor publizierte Adresse kann in alten Git-Revisionen oder Kopien verbleiben. Eine neue, nur im Worker gespeicherte Weiterleitungsadresse beseitigt dieses Erbe für die neue Adresse.

Tests: `node --test contact-worker/index.test.mjs`.
