// Radiosender für das Ausklapp-Menü, nach Genre gruppiert.
// Jeder Sender wurde am 13.12.2026 auf Meisters Mac von der https-Demo-Seite aus geprüft:
// er lädt in einer fremden Webseite (Freigabe für fremde Seiten, CORS) und liefert
// Signal in die Web-Audio-Analyse. Adressen aus dem Verzeichnis radio-browser.info.
// urls: erste Adresse zuerst, weitere springen ein, wenn sie nicht lädt.
const STATIONS = [
  { genre: 'Acid Jazz', name: '181.FM Acid Jazz', urls: ['https://listen.181fm.com/181-acidjazz_128k.mp3'] },
  { genre: 'Acid Jazz', name: '100% Acid Jazz', urls: ['https://mpc1.mediacp.eu:8356/stream'] },
  { genre: 'Acid Jazz', name: '0nlineradio Jazz', urls: ['https://stream.0nlineradio.com/jazz'] },

  { genre: 'Drum & Bass', name: 'Bassdrive', urls: ['https://ice.bassdrive.net/stream', 'https://bassdrive.radioca.st/stream'] },
  { genre: 'Drum & Bass', name: 'jungletrain.net', urls: ['https://stream.josh-hill.nl:8000/'] },
  { genre: 'Drum & Bass', name: 'Liquid DnB', urls: ['https://antares.dribbcast.com/proxy/dave1/stream/'] },
  { genre: 'Drum & Bass', name: 'Jungle Planet', urls: ['https://phoebe.streamerr.co:3650/;'] },
  { genre: 'Drum & Bass', name: 'rautemusik Bass', urls: ['https://bass-high.rautemusik.fm/'] },

  // Aus Berlin: die beiden FluxFM-Kanäle. Die übrigen spielen Techno im Berliner Sinn
  // (Deep, Dub, Minimal), senden aber von anderswo.
  { genre: 'Techno Berlin', name: 'FluxFM Techno Underground', urls: ['https://fluxmusic.api.radiosphere.io/channels/techno-underground/stream.mp3?quality=10'] },
  { genre: 'Techno Berlin', name: 'FluxFM Sound of Berlin', urls: ['https://fluxmusic.api.radiosphere.io/channels/sound-of-berlin/stream.mp3?quality=10'] },
  { genre: 'Techno Berlin', name: 'rautemusik Techno', urls: ['https://streams.rautemusik.fm/techno/mp3-192/?ref=radiobrowser'] },
  { genre: 'Techno Berlin', name: 'Euphonic Moments (Dub Techno)', urls: ['https://radio.euphonicmoments.com/listen/euphonic-moments/Euphonicmoments_radio256kbps.mp3'] },
  { genre: 'Techno Berlin', name: 'The Void (Dub/Minimal)', urls: ['https://thevoidrad.io/stream320'] }
]

const START_STATION = 0   // läuft nach dem ersten Klick
