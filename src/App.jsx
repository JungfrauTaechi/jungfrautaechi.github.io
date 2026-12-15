import { relatedNews } from "./related-news.js";
import { upcomingEvents } from "./club-events.js";
import { FullscreenFrame } from "./FullscreenFrame.jsx";
import { PanoramaPositionPicker } from "./PanoramaPositionPicker.jsx";
import { ProtocolPdfViewer } from "./ProtocolPdfViewer.jsx";
import { panoramaWebcams, panoramaMarkerOverrides, subscribeMarkerConfig } from "./panorama-marker-config.js";
import { applyMarkerPosition } from "./marker-position.js";
import { groupPanoramaMarkers, watchNearbyLocations, visibleLocationGroups } from "./panorama-locations.js";
import { Imprint } from "./Imprint.jsx";
import { WeatherForecast } from "./WeatherForecast.jsx";
import { useId, useCallback, useEffect, useRef, useState } from "react";
import { FileText } from "@phosphor-icons/react";
import { CONFIG, boardMembers, chronology, clubPortrait, clubProgramme, clubPurposes, clubStories, flightFacts, flightSceneGroups, flightScenes, images, membershipFormUrl, meteoWebcams, news, photoReports, routes, safetyAreas, shvAirspaceUrl, shvGrindelwaldDocument, utilityLinks } from "./data.js";
import { protocolYears, statuteSections } from "./club-documents.js";
import { WindStationCard } from "./WindStationCard.jsx";
import { useWindFeed } from "./useWindFeed.js";
import { appPath, routeFromPathname } from "./site-paths.js";
const navItems = [routes.news, routes.meteo, routes.flightArea, routes.club, routes.photos]; const routeList = Object.values(routes);
const siteBase = import.meta.env.BASE_URL;
const protocolYearForPath = (path) => { const match = path.match(/^\/club\/protokoll-hv-(\d{4})$/); const year = Number(match?.[1]); return protocolYears.includes(year) ? year : null; };
function AppLink({ to, children, className = "", onNavigate }) { const href = appPath(to, siteBase); const go = (event) => { if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return; event.preventDefault(); history.pushState({}, "", href); dispatchEvent(new PopStateEvent("popstate")); onNavigate?.(); }; return <a className={className} href={href} onClick={go}>{children}</a>; }
function ExternalLink({ href, children, className = "" }) { return <a className={className} href={href} target="_blank" rel="noreferrer">{children}<span className="sr-only"> (öffnet in neuem Fenster)</span></a>; }
function titleForPath(path) { const protocolYear = protocolYearForPath(path); if (protocolYear) return `Protokoll HV ${protocolYear}`; if (path.startsWith("/news/")) return news.find((item) => item.path === path)?.title; if (path.startsWith("/fotos/")) return photoReports.find((item) => item.path === path)?.title; return routeList.find((item) => item.path === path)?.label; }
function Shell({ children, currentPath }) { const [menuOpen, setMenuOpen] = useState(false); useEffect(() => { setMenuOpen(false); const title = titleForPath(currentPath); document.title = title ? `${title} | Jungfrau-Tächi Grindelwald` : "Jungfrau-Tächi Grindelwald"; }, [currentPath]); return <><a className="skip-link" href="#inhalt">Zum Inhalt springen</a><header><div className="utility"><div className="shell utility-inner">{utilityLinks.map((item) => item.to ? <AppLink key={item.label} to={item.to} className={item.className}>{item.label}</AppLink> : <ExternalLink key={item.label} href={item.href}>{item.label}</ExternalLink>)}<AppLink className="utility-alert" to={routes.safety.path}>Bitte beachte die lokalen Hinweise im Fluggebiet →</AppLink></div></div><div className="shell primary-nav"><AppLink to="/" className="wordmark">{CONFIG.showAnniversary ? <img className="anniversary-logo" src={`${siteBase}assets/brand/jungfrau-taechi-50.png`} alt="Jungfrau-Tächi Grindelwald – 50 Jahre, seit 1976" width="2731" height="1347" /> : <><span>Jungfrau-Tächi</span><small>GRINDELWALD</small></>}</AppLink>{CONFIG.showAnniversary && <AppLink className="header-anniversary" to={routes.chronology.path}><small>1976–2026</small>Jubiläum entdecken →</AppLink>}<button className="menu-button" aria-expanded={menuOpen} aria-controls="site-navigation" onClick={() => setMenuOpen(!menuOpen)}>Menü</button><nav id="site-navigation" className={menuOpen ? "is-open" : ""} aria-label="Hauptnavigation">{navItems.map((item) => <AppLink key={item.path} to={item.path} className={currentPath === item.path || currentPath.startsWith(`${item.path}/`) ? "active" : ""} onNavigate={() => setMenuOpen(false)}>{item.label}</AppLink>)}<AppLink to={routes.chronology.path} onNavigate={() => setMenuOpen(false)}>Chronik</AppLink><AppLink to={routes.contact.path} onNavigate={() => setMenuOpen(false)}>Kontakt</AppLink><AppLink to={routes.membership.path} className="join-link" onNavigate={() => setMenuOpen(false)}>Mitglied werden</AppLink></nav></div></header><main id="inhalt" tabIndex="-1">{children}</main><footer><div className="shell footer-grid"><div><strong>Jungfrau-Tächi Grindelwald</strong><p>Gut Flug und immer Happy Landing!</p></div><div><AppLink to={routes.news.path}>News</AppLink><AppLink to={routes.flightArea.path}>Fluggebiet</AppLink><AppLink to={routes.meteo.path}>Meteo</AppLink><AppLink to={routes.membership.path}>Mitglied werden</AppLink></div><div><AppLink to={routes.imprint.path}>Impressum</AppLink><AppLink to={routes.contact.path}>Kontakt</AppLink></div></div></footer></>; }
function SectionIntro({ eyebrow, title, body, image = images.flightAreaHero, position = "center" }) { return <section className="page-banner" style={{ "--page-banner-image": `url("${image}")`, "--page-banner-position": position }}><header className="page-intro shell"><p className="eyebrow">{eyebrow}</p><h1 tabIndex="-1">{title}</h1>{body && <p>{body}</p>}</header></section>; }
function DetailIntro({ backTo, backLabel, eyebrow, title, body, image }) { return <section className="page-banner detail-banner" style={{ "--page-banner-image": `url("${image || images.hero}")`, "--page-banner-position": "center 42%" }}><header className="article-header shell"><AppLink className="back-link" to={backTo}>← {backLabel}</AppLink><p className="eyebrow">{eyebrow}</p><h1 tabIndex="-1">{title}</h1>{body && <p className="article-summary">{body}</p>}</header></section>; }
function Card({ item }) { const content = <><img src={item.image} alt={item.alt} loading="lazy" /><div><p className="eyebrow">{item.category || item.detail}</p><h3>{item.title}</h3>{item.dateLabel && <p>{item.dateLabel}</p>}</div></>; return <article className="story-card">{item.path ? <AppLink className="story-card-link" to={item.path}>{content}<span className="sr-only"> öffnen</span></AppLink> : content}</article>; }
function AnniversaryModule() { if (!CONFIG.showAnniversary) return null; return <section className="anniversary-module"><div className="shell anniversary-grid"><img src={images.challenge} alt="Karte der Jubiläums-Challenge in der Jungfrau-Region" /><div><p className="eyebrow">50 Jahre Jungfrau-Tächi</p><h2>Ein Sommer voller Flugerlebnisse</h2><p>Die Jubiläums-Challenge vom 1. Mai bis 31. August 2026 ist abgeschlossen. Entdecke die Idee hinter der Challenge und 50 Jahre Clubgeschichte.</p><div className="button-row"><AppLink className="text-link" to="/news/50challenge">Zur Challenge →</AppLink><AppLink className="text-link" to={routes.chronology.path}>Unsere Geschichte →</AppLink></div></div></div></section>; }
function Home() {
  const nextEvent = upcomingEvents(clubProgramme)[0];
  const leadNews = news[0];
  const moreNews = news.slice(1, 4);
  const latestPhotos = photoReports[0];
  return <>
    <section className="page-banner home-banner" style={{ "--page-banner-image": `url("${images.homeHero}")`, "--page-banner-position": "center 30%" }}><div className="shell home-banner-content"><p className="eyebrow">Jungfrau-Tächi Grindelwald</p><h1 tabIndex="-1"><span className="home-title-wide">Fliegen zwischen Eiger, Mönch und Jungfrau</span><span className="home-title-small">Dein Fluggebiet.<br />Grindelwald.</span></h1><p>Dein Start in die Jungfrauregion: Fluggebiet, Flugwetter und Clubleben.</p><div className="button-row"><AppLink className="button primary" to={routes.flightArea.path}>Fluggebiet entdecken</AppLink><AppLink className="button secondary" to={`${routes.flightArea.path}#flugvorbereitung`}>Zum ersten Mal hier?</AppLink></div></div></section>
    <section className="home-flightdesk" aria-label="Flugvorbereitung"><div className="shell home-flightdesk-grid"><AppLink to={routes.meteo.path}><span>01</span><strong>Wind &amp; Meteo</strong><small>Messwerte und Verlauf</small></AppLink><AppLink to={routes.flightArea.path}><span>02</span><strong>Start- &amp; Landeplätze</strong><small>Panoramen und Platzinfos</small></AppLink><AppLink to={routes.safety.path}><span>03</span><strong>Sicherheit</strong><small>Lokale Regeln und Lufträume</small></AppLink><ExternalLink href="https://www.skybriefing.com/de/"><span>04</span><strong>DABS öffnen</strong><small>Aktuelle Luftraumhinweise</small></ExternalLink></div></section>
    <section className="home-next-event"><div className="shell home-next-event-grid"><div><p className="eyebrow">{nextEvent ? "Nächster Clubtermin" : "Clubleben"}</p>{nextEvent && <time dateTime={nextEvent.startDate}>{nextEvent.date}</time>}</div><div><h2>{nextEvent?.title || "Gemeinsam in die nächste Saison"}</h2><p>{nextEvent?.text || "Neue Termine findest du im Jahresprogramm."}</p><AgendaEmail key={nextEvent?.startDate} contact={nextEvent?.contactEmail} />{nextEvent?.path && <AppLink className="text-link" to={nextEvent.path}>Infos zum Anlass →</AppLink>}</div><AppLink className="text-link" to={`${routes.club.path}#clubleben`}>Ganzes Jahresprogramm →</AppLink></div></section>
    <section className="shell home-news"><header className="home-section-heading"><div><p className="eyebrow">Newsfeed Jungfrau-Tächi</p><h2>Aktuell aus dem Club</h2></div><AppLink className="text-link" to={routes.news.path}>Alle {news.length} Beiträge</AppLink></header><div className="home-news-grid">{leadNews && <Card item={leadNews} />}{moreNews.length > 0 && <div className="home-news-list">{moreNews.map((item) => <AppLink to={item.path} key={item.slug}><img src={item.image} alt={item.alt} loading="lazy" /><span><small>{item.category} · {item.dateLabel}</small><strong>{item.title}</strong><em>Lesen →</em></span></AppLink>)}</div>}</div></section>
    <section className="home-discover"><div className="shell"><header className="home-section-heading"><div><p className="eyebrow">Mehr entdecken</p><h2>Erlebnisse und Clubgeschichte</h2></div><AppLink className="text-link" to={routes.photos.path}>Alle Fotoreports →</AppLink></header><div className="home-discover-grid">{latestPhotos && <AppLink className="home-discover-card" to={latestPhotos.path}><img src={latestPhotos.image} alt={latestPhotos.alt} loading="lazy" /><span><small>Fotoreports</small><strong>{latestPhotos.title}</strong><em>Fotoreport ansehen →</em></span></AppLink>}<AppLink className="home-discover-card" to={routes.club.path}><img src={images.clubCommunity} alt="Jungfrau-Tächi beim Clubfliegen auf First" loading="lazy" /><span><small>Seit 1976</small><strong>Gemeinsam in der Luft</strong><em>Den Club kennenlernen →</em></span></AppLink></div></div></section>
    <section className="shell home-welcome"><div><p className="eyebrow">Gemeinsam in der Luft</p><h2>Dein Club. Dein Fluggebiet.</h2><p>Mit deinem Beitrag unterstützen wir den Erhalt unserer Start- und Landeplätze. Dazu kommen gemeinsame Flüge, Ausflüge und Begegnungen.</p></div><AppLink className="button primary" to={routes.membership.path}>Mitglied werden</AppLink></section>
    <AnniversaryModule />
  </>;
}



function WebcamCard({ camera, refreshToken, index, total, onPrevious, onNext }) {
  const [capturedAt, setCapturedAt] = useState("");
  const [imageFailed, setImageFailed] = useState(false);
  const viewportRef = useRef(null);
  const dragRef = useRef(null);
  const imageUrl = camera.image ? `${camera.image}${refreshToken ? `${camera.image.includes("?") ? "&" : "?"}refresh=${refreshToken}` : ""}` : null;
  const focusPanorama = () => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    viewport.scrollLeft = Math.max(0, (viewport.scrollWidth - viewport.clientWidth) * camera.focus);
  };
  useEffect(() => {
    const controller = new AbortController();
    setCapturedAt("");
    setImageFailed(false);
    if (!imageUrl) return () => controller.abort();
    if (camera.still) { setCapturedAt("Aufnahmezeit im Bild"); return () => controller.abort(); }
    fetch(imageUrl, { method: "HEAD", cache: "no-store", signal: controller.signal })
      .then((response) => response.ok ? response.headers.get("Last-Modified") : null)
      .then((value) => {
        if (!value) return setCapturedAt("Zeit nicht verfügbar");
        const date = new Date(value);
        const label = new Intl.DateTimeFormat("de-CH", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Zurich" }).format(date);
        setCapturedAt(`Stand ${label}`);
      })
      .catch((error) => { if (error.name !== "AbortError") setCapturedAt("Zeit nicht verfügbar"); });
    return () => controller.abort();
  }, [imageUrl]);
  const startDrag = (event) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const viewport = viewportRef.current;
    if (!viewport) return;
    dragRef.current = { pointerId: event.pointerId, startX: event.clientX, scrollLeft: viewport.scrollLeft };
    viewport.setPointerCapture(event.pointerId);
    viewport.classList.add("is-dragging");
  };
  const moveDrag = (event) => {
    const viewport = viewportRef.current;
    const drag = dragRef.current;
    if (!viewport || !drag || drag.pointerId !== event.pointerId) return;
    viewport.scrollLeft = drag.scrollLeft - (event.clientX - drag.startX);
    event.preventDefault();
  };
  const endDrag = (event) => {
    const viewport = viewportRef.current;
    if (!viewport || dragRef.current?.pointerId !== event.pointerId) return;
    if (viewport.hasPointerCapture(event.pointerId)) viewport.releasePointerCapture(event.pointerId);
    viewport.classList.remove("is-dragging");
    dragRef.current = null;
  };
  const moveWithKeyboard = (event) => {
    if (!viewportRef.current || !["ArrowLeft", "ArrowRight"].includes(event.key)) return;
    viewportRef.current.scrollBy({ left: (event.key === "ArrowLeft" ? -1 : 1) * viewportRef.current.clientWidth * 0.65, behavior: "smooth" });
    event.preventDefault();
  };
  return <article className="webcam-gallery">
    {camera.embedUrl ? <FullscreenFrame className="webcam-fullscreen webcam-feratel-fullscreen" label={camera.title}>
      <div className="webcam-feratel-frame"><iframe src={camera.embedUrl} title={camera.alt} loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" /></div>
      <span className="fullscreen-credit">{camera.credit}</span>
    </FullscreenFrame> : <FullscreenFrame className="webcam-fullscreen" label={camera.title}>
    <div className={`webcam-panorama-viewport${camera.still ? " is-still" : ""}`} ref={viewportRef} tabIndex="0" role="region" aria-label={camera.still ? `Webcambild ${camera.title}` : `Panorama ${camera.title}; ziehen oder mit Pfeiltasten horizontal verschieben`} onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={endDrag} onKeyDown={moveWithKeyboard}>
      {imageFailed ? <p role="status">Webcambild momentan nicht verfügbar. Die Original-Webcam ist unten verlinkt.</p> : <img src={imageUrl} alt={camera.alt} loading="lazy" draggable="false" onLoad={focusPanorama} onError={() => setImageFailed(true)} />}
    </div>
    <span className="fullscreen-credit">{camera.credit || "© Jungfraubahnen · Roundshot"}</span></FullscreenFrame>}
    <div className="webcam-gallery-nav">
      <button type="button" onClick={onPrevious} aria-label="Vorherige Webcam">←</button>
      <div className="webcam-gallery-meta"><small>{index + 1} / {total}</small><span><strong>{camera.title}</strong><em aria-live="polite">{camera.embedUrl ? "Live-Player von Feratel" : capturedAt || "Stand wird geladen…"}</em></span></div>
      <button type="button" onClick={onNext} aria-label="Nächste Webcam">→</button>
    </div>
    <div className="webcam-gallery-links"><span>{camera.embedUrl ? "Video, 360°-Panorama und Archiv im eingebetteten Player" : camera.still ? "Aufnahmezeit im Bild · Originalansicht für Video und Archiv" : "Bild ziehen oder Scrollbalken nutzen"}</span><ExternalLink className="webcam-original-link" href={camera.viewerUrl}>Original-Webcam im Vollbild ↗</ExternalLink></div>
  </article>;
}

function MeteoPage() {
  const windFeed = useWindFeed();
  const [showRegionalStations, setShowRegionalStations] = useState(false);
  const [webcamRefresh, setWebcamRefresh] = useState(0);
  const [activeWebcamIndex, setActiveWebcamIndex] = useState(0);
  const activeWebcam = meteoWebcams[activeWebcamIndex];
  const primaryStations = windFeed.stations.filter((station) => station.primary).sort((a, b) => (a.id === "windline-4104" ? -1 : b.id === "windline-4104" ? 1 : 0));
  const regionalStations = windFeed.stations.filter((station) => !station.primary);
  const moveWebcam = (step) => setActiveWebcamIndex((current) => (current + step + meteoWebcams.length) % meteoWebcams.length);
  return <div className="meteo-page">
    <section className="page-banner meteo-intro" style={{ "--page-banner-image": `url("${images.meteoHeader}")`, "--page-banner-position": "center 48%" }}>
      <div className="shell meteo-intro-grid">
        <div><p className="eyebrow">Meteo Jungfrau · Prototyp</p><h1 tabIndex="-1">Wind und Flugwetter auf einen Blick</h1><p>Aktuelle Messwerte, Verlauf und Webcams aus der Region</p></div>
      </div>
    </section>
    <section className="shell meteo-overview" aria-labelledby="wind-heading">
      <div className="meteo-section-head"><div><h2 className="eyebrow" id="wind-heading">Messstationen rund um Grindelwald</h2></div><div className="meteo-section-tools"><div className="meteo-legend"><span><i className="legend-good" />Ruhig</span><span><i className="legend-watch" />Beobachten</span><span><i className="legend-strong" />Stark</span></div></div></div>

      <div className="wind-grid" aria-label="Nahe Windstationen">{primaryStations.map((station) => <WindStationCard key={station.id} station={station} />)}</div>
      <button className="station-expand" type="button" aria-expanded={showRegionalStations} aria-controls="regional-wind-stations" onClick={() => setShowRegionalStations((visible) => !visible)}><span><strong>{showRegionalStations ? "Regionale Stationen ausblenden" : `${regionalStations.length} weitere Stationen anzeigen`}</strong><small>Interlaken · Lauterbrunnen · Meiringen und Umgebung</small></span><span className="station-expand-icon" aria-hidden="true">{showRegionalStations ? "−" : "+"}</span></button>
      {showRegionalStations && <section className="regional-stations" id="regional-wind-stations" aria-labelledby="regional-stations-title"><header><div><p className="eyebrow">Erweiterte Region</p><h3 id="regional-stations-title">Alle weiteren Stationen</h3></div><p>Sortiert nach Entfernung zu Grindelwald. Aktuelle Werte und Verlauf direkt in jeder Karte.</p></header><div className="wind-grid is-regional" aria-label="Regionale Windstationen">{regionalStations.map((station) => <WindStationCard key={station.id} station={station} />)}</div></section>}
    </section>
    <WeatherForecast />
    <section className="meteo-secondary"><div className="shell meteo-secondary-grid">
      <div className="webcam-panel" id="webcams" tabIndex="-1"><div className="meteo-section-head"><div><p className="eyebrow">Sicht vor Ort</p><h2>Live-Webcams</h2></div><button className="webcam-refresh" type="button" onClick={() => setWebcamRefresh(Date.now())}>Bilder neu laden</button></div><label className="webcam-select">Webcam auswählen <select value={activeWebcamIndex} onChange={(event) => setActiveWebcamIndex(Number(event.target.value))}>{meteoWebcams.map((camera, index) => <option key={camera.id} value={index}>{camera.title}</option>)}</select></label><WebcamCard key={activeWebcam.id} camera={activeWebcam} refreshToken={webcamRefresh} index={activeWebcamIndex} total={meteoWebcams.length} onPrevious={() => moveWebcam(-1)} onNext={() => moveWebcam(1)} /><p className="webcam-credit">{activeWebcam.credit || "© Jungfraubahnen · Roundshot"}</p></div>
      <aside className="dabs-panel"><div className="dabs-heading"><p className="eyebrow">Luftraum · vor jedem Flug</p><h2>DABS</h2></div><div className="dabs-status"><span>!</span><div><strong>Aktuelle Luftraumhinweise prüfen</strong><p>Aktivierungen von LS-R6 und temporäre Einschränkungen im offiziellen Daily Airspace Bulletin prüfen. Hier wird kein Live-Status angezeigt.</p></div></div><div className="dabs-actions"><ExternalLink className="button dabs-button" href="https://www.skybriefing.com/de/">Offizielles DABS öffnen</ExternalLink><p className="dabs-footnote">Externer Link · Skybriefing</p></div></aside>
    </div></section>
  </div>;
}
function NewsPage() { const years = [...new Set(news.map((item) => item.date?.slice(0, 4)).filter((year) => year && year !== "1970"))]; const [year, setYear] = useState("alle"); const visible = year === "alle" ? news : news.filter((item) => item.date?.startsWith(year)); return <><SectionIntro eyebrow="Newsfeed" title="Newsarchiv Jungfrau-Tächi Grindelwald" body={`${news.length} Beiträge aus dem Clubarchiv – vollständig auf der neuen Website lesbar.`} image={news[0]?.image || images.hero} position="center 42%" /><section className="shell archive-toolbar" aria-label="News filtern"><label htmlFor="news-year">Jahr</label><select id="news-year" value={year} onChange={(event) => setYear(event.target.value)}><option value="alle">Alle Jahre</option>{years.map((item) => <option key={item} value={item}>{item}</option>)}</select><span>{visible.length} Beiträge</span></section><section className="shell cards listing news-grid">{visible.map((item) => <Card key={item.slug} item={item} />)}</section></>; }
function GalleryViewer({ images, title, className = "" }) {
  const [selected, setSelected] = useState(0);
  const [fullscreenActive, setFullscreenActive] = useState(false);
  const [loadedPhoto, setLoadedPhoto] = useState({ src: null, ratio: null });
  const galleryRef = useRef(null);
  const thumbnailStripRef = useRef(null);
  const thumbnailRefs = useRef([]);
  useEffect(() => setSelected(0), [title]);
  const current = images[selected] || images[0];
  const photoAspect = loadedPhoto.src === current?.src ? loadedPhoto.ratio : null;
  const move = (step) => setSelected((value) => (value + step + images.length) % images.length);
  const onKeyDown = (event) => {
    const target = event.target;
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || target?.isContentEditable || target?.closest?.("input,textarea,select,[contenteditable]")) return;
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    if (event.key === "Home") setSelected(0);
    else if (event.key === "End") setSelected(images.length - 1);
    else move(event.key === "ArrowLeft" ? -1 : 1);
  };
  const keepThumbnailVisible = useCallback(() => {
    const strip = thumbnailStripRef.current;
    const thumbnail = thumbnailRefs.current[selected];
    if (!strip || !thumbnail) return;
    const stripRect = strip.getBoundingClientRect();
    const thumbnailRect = thumbnail.getBoundingClientRect();
    const thumbnailStart = strip.scrollLeft + thumbnailRect.left - stripRect.left;
    const thumbnailEnd = thumbnailStart + thumbnailRect.width;
    const visibleStart = strip.scrollLeft;
    const visibleEnd = visibleStart + strip.clientWidth;
    if (thumbnailStart < visibleStart) strip.scrollLeft = Math.max(0, thumbnailStart - 8);
    else if (thumbnailEnd > visibleEnd) strip.scrollLeft = thumbnailEnd - strip.clientWidth + 8;
  }, [selected]);
  useEffect(() => {
    const frame = requestAnimationFrame(keepThumbnailVisible);
    return () => cancelAnimationFrame(frame);
  }, [keepThumbnailVisible, fullscreenActive]);
  useEffect(() => {
    if (!fullscreenActive || !thumbnailStripRef.current || typeof ResizeObserver === "undefined") return undefined;
    const strip = thumbnailStripRef.current;
    const observer = new ResizeObserver(keepThumbnailVisible);
    observer.observe(strip);
    return () => observer.disconnect();
  }, [fullscreenActive, keepThumbnailVisible]);
  if (!images.length) return null;
  const focusGallery = (event) => {
    if (event.target === event.currentTarget || event.target.tagName === "IMG") galleryRef.current?.focus({ preventScroll: true });
  };
  const onImageLoad = (event) => {
    const { naturalWidth, naturalHeight } = event.currentTarget;
    if (naturalWidth > 0 && naturalHeight > 0) setLoadedPhoto({ src: current.src, ratio: naturalWidth / naturalHeight });
  };
  return <FullscreenFrame className="photo-gallery-fullscreen" label={`Bildergalerie ${title}`} onKeyDown={onKeyDown} onActiveChange={setFullscreenActive}>
    <div ref={galleryRef} className={`photo-viewer ${className}`} tabIndex="0" role="region" aria-roledescription="carousel" aria-label={`Bildergalerie ${title}. Mit linker und rechter Pfeiltaste blättern.`}>
      <div className="photo-stage" style={photoAspect ? { "--photo-aspect": photoAspect } : undefined} onClick={focusGallery}><img src={current.src} alt={current.alt} onLoad={onImageLoad} />{images.length > 1 && <><button className="photo-prev" type="button" onClick={() => move(-1)} aria-label="Vorheriges Bild">←</button><button className="photo-next" type="button" onClick={() => move(1)} aria-label="Nächstes Bild">→</button></>}</div>
      <div className="photo-meta"><p className="photo-caption" title={current.alt || title}>{current.alt || title}</p><span className="photo-count" aria-live="polite">{selected + 1} / {images.length}</span>{images.length > 1 && <div className="photo-keyboard-help" aria-label="Galerienavigation per Tastatur"><button type="button" onClick={() => move(-1)} aria-label="Vorheriges Bild (Pfeiltaste links)" aria-keyshortcuts="ArrowLeft" title="Pfeiltaste links">←</button><button type="button" onClick={() => move(1)} aria-label="Nächstes Bild (Pfeiltaste rechts)" aria-keyshortcuts="ArrowRight" title="Pfeiltaste rechts">→</button><button type="button" onClick={() => setSelected(0)} aria-label="Erstes Bild (Home)" aria-keyshortcuts="Home" title="Home">Home</button><button type="button" onClick={() => setSelected(images.length - 1)} aria-label="Letztes Bild (Ende)" aria-keyshortcuts="End" title="Ende">Ende</button></div>}</div>
      <div className="photo-thumbnails" ref={thumbnailStripRef} aria-label="Galerieauswahl">{images.map((image, index) => <button ref={(element) => { thumbnailRefs.current[index] = element; }} key={`${image.src}-${index}`} type="button" className={index === selected ? "is-selected" : ""} aria-label={`Bild ${index + 1} anzeigen`} aria-pressed={index === selected} onClick={() => setSelected(index)}><img src={image.src} alt="" loading="lazy" /><span aria-hidden="true">{index + 1}</span></button>)}</div>
    </div>
  </FullscreenFrame>;
}
function NewsArticlePage({ article }) { if (!article) return <NotFound />; const gallery = [...new Map([...(article.coverImage ? [{ src: article.image, alt: article.alt }] : []), ...(article.gallery || [])].map(image => [image.src, image])).values()]; const related = relatedNews(news, article); return <article className="content-detail"><DetailIntro backTo={routes.news.path} backLabel="Newsarchiv" eyebrow={`${article.category} · ${article.dateLabel}`} title={article.title} body={article.summary} image={article.image} /><div className="article-body news-article-body shell" dangerouslySetInnerHTML={{ __html: article.bodyHtml }} />{gallery.length > 0 && <section className="news-gallery-module shell" aria-labelledby="article-gallery-title"><div className="section-heading"><p className="eyebrow">Impressionen</p><h2 id="article-gallery-title">Bilder zum Beitrag</h2><p>{gallery.length} {gallery.length === 1 ? "Aufnahme" : "Aufnahmen"}</p></div><GalleryViewer images={gallery} title={article.title} /></section>}{related.length > 0 && <section className="related-stories shell"><div className="section-heading"><p className="eyebrow">Weiterlesen</p><h2>Weitere Beiträge</h2></div><div className="cards news-grid">{related.map((item) => <Card key={item.slug} item={item} />)}</div></section>}</article>; }
function ClubDocuments() {
  const [openPanel, setOpenPanel] = useState("");
  const togglePanel = (panel) => setOpenPanel((current) => current === panel ? "" : panel);
  const latestProtocolYear = protocolYears[0];
  const protocolPath = (year) => appPath(`/club/protokoll-hv-${year}`, siteBase);
  return <section className="club-documents" id="dokumente" aria-labelledby="club-documents-title">
    <div className="shell">
      <header><p className="eyebrow">Vereinsdokumente</p><h2 id="club-documents-title">Dokumente</h2><p>Statuten und Protokolle der Hauptversammlungen.</p></header>
      <div className="club-document-cards">
        <article><FileText size={64} weight="light" aria-hidden="true" /><div><h3>Statuten</h3><p>Die Grundlagen unseres Vereins.</p><button type="button" onClick={() => togglePanel("statuten")} aria-expanded={openPanel === "statuten"} aria-controls="club-statutes">Statuten lesen <span aria-hidden="true">→</span></button></div></article>
        <article><FileText size={64} weight="light" aria-hidden="true" /><div><h3>Protokoll HV {latestProtocolYear}</h3><p>Das Protokoll der letzten publizierten Hauptversammlung.</p><div className="club-document-actions"><a href={protocolPath(latestProtocolYear)} target="_blank" rel="noreferrer">Protokoll öffnen →</a><button type="button" onClick={() => togglePanel("protokolle")} aria-expanded={openPanel === "protokolle"} aria-controls="club-protocols">Alle Protokolle <span aria-hidden="true">{openPanel === "protokolle" ? "–" : "+"}</span></button></div></div></article>
      </div>
      {openPanel === "protokolle" && <div className="club-document-panel club-protocol-panel" id="club-protocols"><div><p className="eyebrow">Archiv 2001–2025</p><h3>Protokolle der Hauptversammlungen</h3></div><div className="club-protocol-grid">{protocolYears.map((year) => <a key={year} href={protocolPath(year)} target="_blank" rel="noreferrer"><span>HV</span><strong>{year}</strong><em>PDF öffnen →</em></a>)}</div></div>}
      {openPanel === "statuten" && <div className="club-document-panel club-statutes" id="club-statutes"><header><div><p className="eyebrow">Genehmigt am 30. Januar 2016</p><h3>Statuten Jungfrau-Tächi Grindelwald</h3></div><button type="button" onClick={() => setOpenPanel("")}>Schliessen</button></header><div className="club-statutes-grid">{statuteSections.map((section) => <section key={section.title}><h4>{section.title}</h4>{section.paragraphs?.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}{section.items && <ol>{section.items.map((item) => <li key={item}>{item}</li>)}</ol>}{section.groups?.map((group) => <div key={group.title}><h5>{group.title}</h5>{group.paragraphs?.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}{group.items && <ul>{group.items.map((item) => <li key={item}>{item}</li>)}</ul>}</div>)}</section>)}</div></div>}
    </div>
  </section>;
}
function AgendaEmail({ contact }) {
  const [visible, setVisible] = useState(false);
  const id = useId();
  if (!contact) return null;
  const email = visible ? contact.replace(" [at] ", "@") : "";
  return <div className="agenda-email">
    <button type="button" aria-expanded={visible} aria-controls={id} onClick={() => setVisible(!visible)}>
      {visible ? "E-Mail-Adresse ausblenden" : "E-Mail-Adresse anzeigen"}
    </button>
    <div id={id} hidden={!visible}>
      {visible && <a href={"mailto:" + email}>{email}</a>}
    </div>
  </div>;
}
function ClubPage() {
  const milestoneYears = new Set(["1976", "1986", "1992", "1996", "2000", "2003", "2006", "2009"]);
  const milestones = chronology.filter((entry) => milestoneYears.has(entry.year));
  const storyCount = clubStories.reduce((total, chapter) => total + chapter.stories.length, 0);
  const links = [routes.membership, routes.contact, routes.photos, routes.flightArea];
  return <div className="club-page">
    <section className="page-banner club-intro" style={{ "--page-banner-image": `url("${images.clubHeader}")`, "--page-banner-position": "center 46%" }}><div className="shell club-intro-grid"><div><p className="eyebrow">Gemeinsam in der Luft · seit 1976</p><h1 tabIndex="-1">Jungfrau-Tächi Grindelwald</h1><p>Aus 13 Flugenthusiasten entstand ein Club mit 361 Mitgliedern und einem der bekanntesten gebührenfreien Fluggebiete der Schweiz.</p><AppLink className="button primary" to={routes.membership.path}>Mitglied werden</AppLink></div><div className="club-numbers"><span><strong>1976</strong><small>gegründet</small></span><span><strong>361</strong><small>Mitglieder</small></span><span><strong>50</strong><small>Jahre Clubgeschichte</small></span></div></div></section>
    <section className="club-agenda" id="clubleben" tabIndex="-1"><div className="shell"><header className="club-agenda-heading"><div><p className="eyebrow">Jahresprogramm</p><h2>Als Nächstes im Club</h2></div><p>Fliegen, feiern und gemeinsam unterwegs sein: die kommenden Termine auf einen Blick.</p></header><div className="club-agenda-grid">{upcomingEvents(clubProgramme).map((event) => <article key={`${event.date}-${event.title}`}><time dateTime={event.startDate}>{event.date}</time><h3>{event.title}</h3><p>{event.text}</p><AgendaEmail contact={event.contactEmail} /></article>)}</div></div></section>
    <nav className="shell club-section-nav" aria-label="Clubthemen"><a href="#clubleben">Agenda</a><a href="#portrait">Portrait</a><a href="#auftrag">Unser Auftrag</a><a href="#geschichte">Geschichte</a><a href="#stories">Stories</a></nav>
    <section className="shell club-portrait" id="portrait"><div className="club-portrait-media"><img src={images.clubCommunity} alt="Jungfrau-Tächi beim Clubfliegen auf First" loading="lazy" /><span>Clubfliegen auf First</span></div><div className="club-portrait-copy"><p className="eyebrow">Portrait · von Urs Dubach</p><h2>Von 13 Pionieren zu 361 Tächi</h2>{clubPortrait.slice(0, 2).map((paragraph) => <p key={paragraph}>{paragraph}</p>)}<details className="club-portrait-more"><summary>Vollständiges Portrait lesen</summary><div>{clubPortrait.slice(2).map((paragraph) => <p key={paragraph}>{paragraph}</p>)}</div></details></div></section>
    <section className="club-purpose" id="auftrag"><div className="shell"><header className="club-section-heading"><p className="eyebrow">Seit der Gründung</p><h2>Wofür sich der Club einsetzt</h2><p>Die drei Vereinszwecke aus den Statuten in kompakter Form.</p></header><div className="club-purpose-grid">{clubPurposes.map((purpose) => <article key={purpose.number}><span>{purpose.number}</span><h3>{purpose.title}</h3><p>{purpose.text}</p></article>)}</div></div></section>
    <section className="shell club-history" id="geschichte"><header className="club-section-heading"><div><p className="eyebrow">Aus der Chronik</p><h2>Ein halbes Jahrhundert in der Luft</h2></div><div><p>{chronology.length} dokumentierte Stationen erzählen von Pionierflügen, Clubarbeit, Weltcups und X-Alps-Siegen.</p><AppLink className="text-link" to={routes.chronology.path}>Vollständige Chronik</AppLink></div></header><div className="club-milestones">{milestones.map((entry) => <article key={entry.year}><time>{entry.year}</time><p>{entry.text}</p></article>)}</div></section>
    <section className="club-archive-stories" id="stories"><div className="shell"><header className="club-section-heading"><div><p className="eyebrow">Stimmen aus dem Archiv</p><h2>{storyCount} Geschichten in drei Kapiteln</h2></div><p>Alle Geschichten der ursprünglichen Clubseiten sind vollständig hier versammelt und direkt lesbar.</p></header><div className="club-story-chapters">{clubStories.map((chapter) => <section className="club-story-chapter" key={chapter.period}><header><img src={chapter.image} alt="" loading="lazy" /><div><small>{chapter.period}</small><h3>{chapter.title}</h3><span>{chapter.stories.length} {chapter.stories.length === 1 ? "Geschichte" : "Geschichten"}</span></div></header><div className="club-story-list">{chapter.stories.map((story) => <details className="club-story-card" key={story.title}><summary><span><small>Von {story.author}</small><strong>{story.title}</strong></span><em>Lesen</em></summary><div>{story.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}</div></details>)}</div></section>)}</div></div></section>
    <section className="club-support-band"><aside className="shell club-support"><div><p className="eyebrow">Fluggebiet erhalten</p><h2>Gönner werden</h2></div><div><p>Seit den Anfängen ist der Club für Erstellung und Unterhalt der Start- und Landeplätze rund um Grindelwald verantwortlich. Das Fluggebiet soll allen Flugbegeisterten gratis zur Verfügung stehen.</p><p>Vereine, Flugschulen, Firmen und Privatpersonen können diese ehrenamtliche und finanzielle Aufgabe mit einer Gönnermitgliedschaft unterstützen.</p><AppLink className="button primary" to={routes.contact.path}>Vorstand kontaktieren</AppLink></div></aside></section>
    <ClubDocuments />
    <section className="shell club-link-grid">{links.map((item) => <AppLink key={item.path} to={item.path}><span>{item.label}</span><strong>Entdecken →</strong></AppLink>)}</section>
  </div>;
}
function ChronologyPage() { return <><SectionIntro eyebrow="Seit 1976" title="Chronik" body={`${chronology.length} Stationen aus der Chronik Jungfrau-Tächi Grindelwald von Urs Dubach.`} image={images.clubXAlps} position="center 42%" /><section className="shell timeline">{chronology.map((entry) => <article key={entry.year}><time>{entry.year}</time><p>{entry.text}</p></article>)}</section></>; }
function MembershipPage() { const embedUrl = `${membershipFormUrl}?embedded=true`; return <><SectionIntro eyebrow="Club" title="Werde Teil der Jungfrau-Tächi" body="Ob aktiv in der Luft oder verbunden mit dem Club: Wir freuen uns über neue Mitglieder." image={images.hero} position="center 42%" /><section className="shell membership-layout"><div className="membership-steps"><p className="eyebrow">So funktioniert es</p><h2>In wenigen Schritten dabei</h2><ol><li><strong>Anmeldeformular ausfüllen</strong><span>Persönliche Angaben und gewünschte Mitgliedschaft eintragen.</span></li><li><strong>Formular absenden</strong><span>Der Vorstand prüft deine Anmeldung und meldet sich bei dir.</span></li><li><strong>Willkommen im Club</strong><span>Informiere dich auf unserer Webseite über die nächsten Anlässe.</span></li></ol></div><div className="membership-form"><header><p className="eyebrow">Anmeldung</p><h2>Mitgliedschaft beantragen</h2><p>Fülle das Google-Formular direkt hier aus. Pflichtfelder sind mit einem Stern gekennzeichnet.</p></header><iframe src={embedUrl} title="Anmeldeformular Clubmitgliedschaft Jungfrau-Tächi Grindelwald" loading="lazy">Anmeldeformular wird geladen.</iframe><p className="membership-form-fallback">Formular nicht sichtbar? <ExternalLink href={membershipFormUrl}>In Google Forms öffnen</ExternalLink></p></div></section></>; }
function FlightAreaPage() { return <div className="flight-area-page"><section className="flight-explorer-intro"><div className="shell"><div><p className="eyebrow">Fluggebiet Jungfrauregion · 360°</p><h1 tabIndex="-1">Das Fluggebiet aus der Luft und am Boden</h1><p>Wechsle direkt zwischen vier Übersichten, drei Startplätzen und zwei Landeplätzen im Grindelwaldtal. Die Panoramen erleichtern die Orientierung vor dem Flug.</p></div><div className="flight-intro-actions"><AppLink to={routes.meteo.path}>Meteo prüfen</AppLink><AppLink className="safety-link" to={routes.safety.path}>Sicherheit</AppLink><ExternalLink href="https://www.skybriefing.com/de/">DABS öffnen</ExternalLink></div></div></section><FlightExplorer /><section className="shell flight-overview" id="flugvorbereitung" tabIndex="-1"><header className="home-section-heading"><div><p className="eyebrow">Gut vorbereitet starten</p><h2>Zum ersten Mal in Grindelwald?</h2><p>Orientiere dich an Start- und Landeplätzen, prüfe die lokalen Regeln und hole vor dem Flug aktuelle Wetter- und Luftrauminformationen ein.</p></div></header><div className="flight-fact-grid">{flightFacts.map((fact, index) => <AppLink key={fact.title} to={fact.path}><span>0{index + 1}</span><h3>{fact.title}</h3><p>{fact.body}</p><strong>Öffnen →</strong></AppLink>)}</div></section></div>; }
function SiteFacts({ site }) { const facts = site.shv; if (!facts) return <aside className="site-facts is-club"><div><p className="eyebrow">Jungfrau-Tächi Fluggebiet</p><h3>Lokale Platzinformationen</h3><p>Für diesen Platz zeigt der Rundgang die Orientierung vor Ort. Beachte zusätzlich die publizierten lokalen Hinweise und die Beschilderung am Platz.</p></div></aside>; const rows = [["Höhe", facts.altitude], ["Koordinaten", facts.coordinates], ["Kategorie", facts.category], [facts.wind ? "Windrichtung" : "Schwierigkeit", facts.wind || facts.difficulty], ...(facts.wind ? [["Schwierigkeit", facts.difficulty]] : []), ["Zugang", facts.access], ["Betrieb", facts.status]]; return <aside className="site-facts"><div className="site-facts-heading"><div><p className="eyebrow">SHV Infotafel Grindelwald · 06/2024</p><h3>Offizielle Platzangaben</h3></div><ExternalLink href={shvGrindelwaldDocument}>Infotafel als PDF</ExternalLink></div><dl>{rows.map(([term, value]) => <div className={term === "Zugang" ? "site-fact-wide" : ""} key={term}><dt>{term}</dt><dd>{value}</dd></div>)}</dl>{facts.notes?.length > 0 && <div className="site-hazards"><strong>Besonderheiten</strong><ul>{facts.notes.map((note) => <li key={note}>{note}</li>)}</ul></div>}</aside>; }
function createSceneLinkHotspot(element, link) { element.setAttribute("role", "button"); element.setAttribute("tabindex", "0"); element.setAttribute("aria-label", `Panorama ${link.label} öffnen`); const marker = document.createElement("span"); marker.textContent = "↗"; const label = document.createElement("strong"); label.textContent = link.label; element.append(marker, label); element.addEventListener("keydown", (event) => { if (["Enter", " "].includes(event.key)) { event.preventDefault(); element.click(); } }); }
function createLandmarkHotspot(element, landmark) { element.setAttribute("role", "note"); element.setAttribute("aria-label", landmark.label); element.textContent = landmark.label; }
function createAreaLabelHotspot(element, area) { element.setAttribute("role", "note"); element.setAttribute("aria-label", area.label); element.textContent = area.label; }
function createInfoHotspot(element, marker) {
  element.setAttribute("role", "button");
  element.setAttribute("tabindex", "0");
  element.setAttribute("aria-label", marker.ariaLabel);
  const symbol = document.createElement("span");
  symbol.className = "pano-info-symbol";
  symbol.setAttribute("aria-hidden", "true");
  const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  icon.setAttribute("viewBox", "0 0 24 24");
  icon.setAttribute("fill", "none");
  icon.setAttribute("stroke", "currentColor");
  icon.setAttribute("stroke-width", "1.8");
  icon.setAttribute("stroke-linecap", "round");
  icon.setAttribute("stroke-linejoin", "round");
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", marker.kind === "webcam" ? "M8 5l1-2h6l1 2h4a2 2 0 0 1 2 2v12H2V7a2 2 0 0 1 2-2h4Z M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z" : "M2 8h11a3 3 0 1 0-3-3 M2 12h17a3 3 0 1 0-3-3 M2 16h10a3 3 0 1 1-3 3");
  icon.append(path);
  symbol.append(icon);
  const popover = document.createElement("span");
  popover.className = "pano-info-popover";
  const eyebrow = document.createElement("small");
  eyebrow.textContent = marker.eyebrow;
  const title = document.createElement("strong");
  title.textContent = marker.title;
  const detail = document.createElement("span");
  detail.textContent = marker.detail;
  popover.append(eyebrow, title, detail);
  element.append(symbol, popover);
  element.addEventListener("keydown", (event) => { if (["Enter", " "].includes(event.key)) { event.preventDefault(); element.click(); } });
}
function createLocationHotspot(element, { group, onSelectScene, onOpenMeteo }) {
  element.setAttribute("role", "group");
  element.setAttribute("aria-label", group.link?.label || group.title || group.markers[0]?.title || group.locationId);
  if (group.link) {
    const link = document.createElement("button");
    link.type = "button";
    link.className = "pano-link-hotspot pano-location-link";
    createSceneLinkHotspot(link, group.link);
    link.addEventListener("click", (event) => { event.stopPropagation(); onSelectScene(group.link.targetId); });
    element.append(link);
  }
  for (const marker of group.markers) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `pano-info-hotspot is-${marker.kind}`;
    createInfoHotspot(button, marker);
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      if (marker.kind === "webcam") window.open(marker.camera.viewerUrl, "_blank", "noopener,noreferrer");
      else onOpenMeteo();
    });
    element.append(button);
  }
}
function locationMarkers(site, windStations, includeHidden = false) {
  const links = site.links.map(link => ({ ...applyMarkerPosition(link, panoramaMarkerOverrides[site.id]?.panoramas?.[link.targetId]), label: flightScenes.find(scene => scene.id === link.targetId)?.label || link.targetId }));
  links.forEach(link => { link.hidden = panoramaMarkerOverrides[site.id]?.panoramas?.[link.targetId]?.hidden === true; });
  const markers = panoramaInfoMarkers(site, windStations).map(marker => ({ ...marker, hidden: (marker.kind === 'webcam' ? panoramaWebcams[site.id]?.[marker.camera.id] : panoramaMarkerOverrides[site.id]?.wind?.[marker.station.id])?.hidden === true }));
  const groups = groupPanoramaMarkers(links, markers);
  return includeHidden ? groups : visibleLocationGroups(groups);
}
function areaCentre(vertices) { const radians = vertices.map((vertex) => vertex.yaw * Math.PI / 180); return { yaw: Math.atan2(radians.reduce((sum, value) => sum + Math.sin(value), 0), radians.reduce((sum, value) => sum + Math.cos(value), 0)) * 180 / Math.PI, pitch: vertices.reduce((sum, vertex) => sum + vertex.pitch, 0) / vertices.length }; }
function clipPolygon(points, inside, intersect) {
  const clipped = [];
  for (let index = 0; index < points.length; index += 1) {
    const start = points[index];
    const end = points[(index + 1) % points.length];
    const startInside = inside(start);
    const endInside = inside(end);
    if (startInside && endInside) clipped.push(end);
    else if (startInside) clipped.push(intersect(start, end));
    else if (endInside) clipped.push(intersect(start, end), end);
  }
  return clipped;
}
function projectSphericalPolygon(vertices, viewer, width, height) {
  const degrees = Math.PI / 180;
  const viewYaw = viewer.getYaw() * degrees;
  const viewPitch = viewer.getPitch() * degrees;
  const pitchSin = Math.sin(viewPitch);
  const pitchCos = Math.cos(viewPitch);
  const cameraPoints = vertices.map((vertex) => {
    const pointPitch = vertex.pitch * degrees;
    const deltaYaw = viewYaw - vertex.yaw * degrees;
    const pointPitchSin = Math.sin(pointPitch);
    const pointPitchCos = Math.cos(pointPitch);
    const deltaYawCos = Math.cos(deltaYaw);
    return {
      x: -Math.sin(deltaYaw) * pointPitchCos,
      y: pointPitchSin * pitchCos - pointPitchCos * deltaYawCos * pitchSin,
      z: pointPitchSin * pitchSin + pointPitchCos * deltaYawCos * pitchCos,
    };
  });
  const near = 0.02;
  const front = clipPolygon(cameraPoints, (point) => point.z >= near, (start, end) => {
    const ratio = (near - start.z) / (end.z - start.z);
    return { x: start.x + (end.x - start.x) * ratio, y: start.y + (end.y - start.y) * ratio, z: near };
  });
  if (front.length < 3) return [];
  const scale = width / (2 * Math.tan(viewer.getHfov() * degrees / 2));
  let projected = front.map((point) => ({ x: width / 2 + scale * point.x / point.z, y: height / 2 - scale * point.y / point.z }));
  const boundaries = [
    { inside: (point) => point.x >= 0, intersect: (start, end) => { const ratio = -start.x / (end.x - start.x); return { x: 0, y: start.y + (end.y - start.y) * ratio }; } },
    { inside: (point) => point.x <= width, intersect: (start, end) => { const ratio = (width - start.x) / (end.x - start.x); return { x: width, y: start.y + (end.y - start.y) * ratio }; } },
    { inside: (point) => point.y >= 0, intersect: (start, end) => { const ratio = -start.y / (end.y - start.y); return { x: start.x + (end.x - start.x) * ratio, y: 0 }; } },
    { inside: (point) => point.y <= height, intersect: (start, end) => { const ratio = (height - start.y) / (end.y - start.y); return { x: start.x + (end.x - start.x) * ratio, y: height }; } },
  ];
  for (const boundary of boundaries) {
    if (projected.length < 3) return [];
    projected = clipPolygon(projected, boundary.inside, boundary.intersect);
  }
  return projected.filter((point) => Number.isFinite(point.x) && Number.isFinite(point.y));
}

const stationSceneIds = { first: "windline-4104", maennlichen: "slf-MAN1", stechelberg: "holfuy-1989" };
function panoramaInfoMarkers(site, windStations) {
  const markers = [];
  const addMarkers = (targetId, yaw, pitch, prefix) => {
    const stationId = targetId === "grund" ? "fanet-BA-4" : stationSceneIds[targetId];
    const station = windStations.find((item) => item.id === stationId);
    if (!station) return;
    const hasMeasurement = station.liveState === "ready";
    const detail = hasMeasurement
      ? `${station.average === null ? "–" : Math.round(station.average)} km/h Ø · ${station.gust === null ? "–" : Math.round(station.gust)} km/h Böen · ${station.directionLabel}${station.values[0]?.time ? ` · ${station.values[0].time}` : ""}`
      : station.trend;
    const source = station.attribution || station.source || "ThermalBase";
    markers.push({ id: `${prefix}-station-${station.id}`, kind: "meteo", yaw: yaw + 2.2, pitch: pitch + 4, eyebrow: `${station.statusLabel} · ${source}`, title: station.name, detail, ariaLabel: `Windstation ${station.name}: ${station.statusLabel}. ${hasMeasurement ? `${station.average === null ? "kein Mittelwert" : `${Math.round(station.average)} Kilometer pro Stunde`}, ${station.gust === null ? "keine Böenangabe" : `Böen ${Math.round(station.gust)} Kilometer pro Stunde`}` : station.trend}. Meteo-Seite öffnen`, station });
  };
  site.links.forEach((link, index) => addMarkers(link.targetId, link.yaw, link.pitch, `${site.id}-link-${index}`));
  if (site.id === "first") {
    const anchor = site.landmarks.find((item) => item.label.includes("Bergstation Firstbahn"));
    if (anchor) addMarkers("first", anchor.yaw, anchor.pitch, "local-first");
  }
  if (site.id === "stechelberg") {
    const anchor = site.landmarks.find((item) => item.label.includes("Schilthornbahn"));
    if (anchor) addMarkers("stechelberg", anchor.yaw, anchor.pitch, "local-stechelberg");
  }
  if (site.id === "grund") {
    const landingArea = site.areas.find((area) => area.kind === "landing");
    if (landingArea) { const anchor = areaCentre(landingArea.vertices); addMarkers("grund", anchor.yaw, anchor.pitch, "local-grund"); }
  }
  for (const camera of meteoWebcams) {
    const position = panoramaWebcams[site.id]?.[camera.id];
    if (!position) continue;
    markers.push({ id: `${site.id}-webcam-${camera.id}`, kind: "webcam", yaw: position.yaw, pitch: position.pitch, eyebrow: "Live-Webcam", title: camera.title, detail: "Original-Webcam öffnen ↗", ariaLabel: `Live-Webcam ${camera.title} öffnen`, camera });
  }
  return markers.map((marker) => marker.kind === "meteo" ? applyMarkerPosition(marker, panoramaMarkerOverrides[site.id]?.wind?.[marker.station.id]) : marker);
}
function LocalPanorama({ site, reloadKey, onSelectScene, onOpenMeteo, showAreas, windStations }) {
  const containerRef = useRef(null);
  const areaOverlayRef = useRef(null);
  const viewerRef = useRef(null);
  const savedView = useRef(null);
  const editingMarkers = useRef(false);
  const windStationsRef = useRef(windStations);
  const refreshLocationsRef = useRef(null);
  const [selectingPosition, setSelectingPosition] = useState(false);
  const [pickedPosition, setPickedPosition] = useState(null);
  const [, updateMarkerConfig] = useState(0);
  const editableMarkers = [
    ...meteoWebcams.filter((camera) => panoramaWebcams[site.id]?.[camera.id]).map((camera) => ({ key: `webcam:${camera.id}`, id: camera.id, label: camera.title, group: "Webcams", file: "src/panorama-webcams.json" })),
    ...[...new Map(panoramaInfoMarkers(site, windStations).filter((marker) => marker.kind === "meteo").map((marker) => [marker.station.id, marker])).values()].map((marker) => ({ key: `wind:${marker.station.id}`, id: marker.station.id, label: marker.title, group: "Wind", section: "wind", file: "src/panorama-marker-overrides.json" })),
    ...site.links.map((link) => ({ key: `panorama:${link.targetId}`, id: link.targetId, label: flightScenes.find((scene) => scene.id === link.targetId)?.label || link.targetId, group: "Andere Panoramen", section: "panoramas", file: "src/panorama-marker-overrides.json" })),
  ].map(marker => ({ ...marker, hidden: (marker.section ? panoramaMarkerOverrides[site.id]?.[marker.section]?.[marker.id] : panoramaWebcams[site.id]?.[marker.id])?.hidden === true, canPosition: locationMarkers(site, windStations, true).some(group => group.link ? marker.key === `panorama:${group.link.targetId}` : marker.key === `${group.kind === "webcam" ? "webcam" : "wind"}:${group.camera?.id || group.station?.id}`) }));
  const resetPickedPosition = () => { setPickedPosition(null); setSelectingPosition(false); viewerRef.current?.removeHotSpot("marker-position-preview"); };
  const pickPosition = (event) => {
    if (!selectingPosition || event.target.closest(".pano-marker-editor") || !viewerRef.current) return;
    event.preventDefault();
    event.stopPropagation();
    const [pitch, yaw] = viewerRef.current.mouseEventToCoords(event.nativeEvent);
    const position = { yaw: Number(yaw.toFixed(3)), pitch: Number(pitch.toFixed(3)), provisional: false };
    setPickedPosition(position);
    setSelectingPosition(false);
    viewerRef.current.removeHotSpot("marker-position-preview");
    viewerRef.current.addHotSpot({ id: "marker-position-preview", yaw, pitch, cssClass: "pano-position-preview", createTooltipFunc: (element) => { element.textContent = "+"; element.setAttribute("aria-hidden", "true"); } });
  };
  useEffect(() => {
    windStationsRef.current = windStations;
    refreshLocationsRef.current?.();
  }, [windStations]);
  useEffect(() => {
    let viewer;
    let areaFrame;
    let stopNearbyLocations;
    let unsubscribeMarkers;
    let cancelled = false;
    const mountViewer = async () => {
      await import("pannellum");
      if (cancelled || !containerRef.current || !window.pannellum) return;
      const areaHotSpots = showAreas ? site.areas.flatMap((area) => {
        const centre = areaCentre(area.vertices);
        return site.sceneType === "overview" ? [] : [{ pitch: centre.pitch, yaw: centre.yaw, cssClass: `pano-area-label is-${area.kind}`, createTooltipFunc: createAreaLabelHotspot, createTooltipArgs: area }];
      }) : [];
      let groups = locationMarkers(site, windStationsRef.current);
      let elements = new Map();
      const makeLocationHotspots = () => groups.map(group => ({ id: `location-${group.locationId}`, pitch: group.pitch, yaw: group.yaw, cssClass: "pano-location-hotspot", createTooltipFunc: (element, args) => { createLocationHotspot(element, args); elements.set(group.locationId, element); }, createTooltipArgs: { group, onSelectScene, onOpenMeteo } }));
      const sceneHotSpots = makeLocationHotspots();
      const landmarkHotSpots = site.landmarks.map((landmark) => ({ pitch: landmark.pitch, yaw: landmark.yaw, cssClass: "pano-landmark-hotspot", createTooltipFunc: createLandmarkHotspot, createTooltipArgs: landmark }));
      const infoHotSpots = [];
      viewer = window.pannellum.viewer(containerRef.current, { type: "multires", multiRes: site.panorama.multiRes, minPitch: site.panorama.minPitch, maxPitch: site.panorama.maxPitch, avoidShowingBackground: true, multiResMinHfov: false, preview: site.panorama.preview, hotSpots: [...areaHotSpots, ...sceneHotSpots, ...landmarkHotSpots, ...infoHotSpots], autoLoad: true, yaw: site.panorama.yaw, pitch: site.panorama.pitch, hfov: site.panorama.hfov, minHfov: 45, maxHfov: 115, showFullscreenCtrl: false, compass: false, escapeHTML: true, strings: { loadButtonLabel: "Panorama laden", loadingLabel: "Panorama wird geladen …", bylineLabel: "von %s", noPanoramaError: "Panorama konnte nicht geladen werden.", fileAccessError: "Das Panorama muss über den Webserver geöffnet werden.", malformedURLError: "Ungültige Panorama-Adresse.", iOS8WebGLError: "Der Browser unterstützt die 360°-Ansicht nicht.", genericWebGLError: "Der Browser unterstützt die 360°-Ansicht nicht.", textureSizeError: "Das Panorama ist für dieses Gerät zu gross.", unknownError: "Unbekannter Fehler.", twoTouchActivate: "Mit zwei Fingern bewegen", twoTouchXActivate: "Mit zwei Fingern seitlich bewegen", twoTouchYActivate: "Mit zwei Fingern vertikal bewegen", ctrlZoomActivate: "Strg + Scrollen zum Zoomen" } });
      viewerRef.current = viewer;
      if (savedView.current) viewer.lookAt(savedView.current.pitch, savedView.current.yaw, savedView.current.hfov, false);
      stopNearbyLocations = watchNearbyLocations(groups, elements, viewer, containerRef.current, () => editingMarkers.current);
      const refreshLocations = () => {
        if (cancelled) return;
        stopNearbyLocations?.();
        groups.forEach(group => viewer.removeHotSpot(`location-${group.locationId}`));
        groups = locationMarkers(site, windStationsRef.current);
        elements = new Map();
        makeLocationHotspots().forEach(hotspot => viewer.addHotSpot(hotspot));
        stopNearbyLocations = watchNearbyLocations(groups, elements, viewer, containerRef.current, () => editingMarkers.current);
      };
      refreshLocationsRef.current = refreshLocations;
      unsubscribeMarkers = subscribeMarkerConfig(() => {
        updateMarkerConfig(value => value + 1);
        refreshLocations();
      });
      if (showAreas) {
        const overlay = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        overlay.classList.add("pano-area-overlay");
        overlay.setAttribute("aria-hidden", "true");
        for (const area of site.areas) {
          const polygon = document.createElementNS("http://www.w3.org/2000/svg", "polygon");
          polygon.dataset.areaShape = area.id;
          polygon.classList.add(`is-${area.kind}`);
          polygon.setAttribute("hidden", "");
          overlay.appendChild(polygon);
        }
        containerRef.current.appendChild(overlay);
        areaOverlayRef.current = overlay;
      }
      const updateAreas = () => {
        if (cancelled || !showAreas || !containerRef.current || !areaOverlayRef.current) return;
        const containerBounds = containerRef.current.getBoundingClientRect();
        for (const area of site.areas) {
          const shape = areaOverlayRef.current.querySelector(`[data-area-shape="${area.id}"]`);
          const points = projectSphericalPolygon(area.vertices, viewer, containerBounds.width, containerBounds.height);
          const xValues = points.map((point) => point.x);
          const yValues = points.map((point) => point.y);
          const hasVisibleSurface = points.length >= 3 && Math.max(...xValues) - Math.min(...xValues) >= 5 && Math.max(...yValues) - Math.min(...yValues) >= 5;
          shape?.toggleAttribute("hidden", !hasVisibleSurface);
          if (hasVisibleSurface) shape?.setAttribute("points", points.map((point) => `${point.x.toFixed(1)},${point.y.toFixed(1)}`).join(" "));
        }
        areaFrame = requestAnimationFrame(updateAreas);
      };
      if (showAreas) areaFrame = requestAnimationFrame(updateAreas);
    };
    mountViewer();
    return () => { cancelled = true; refreshLocationsRef.current = null; unsubscribeMarkers?.(); stopNearbyLocations?.(); if (areaFrame) cancelAnimationFrame(areaFrame); if (viewer) savedView.current = { yaw: viewer.getYaw(), pitch: viewer.getPitch(), hfov: viewer.getHfov() }; viewer?.destroy(); viewerRef.current = null; areaOverlayRef.current = null; };
  }, [site, reloadKey, onSelectScene, onOpenMeteo, showAreas]);
  return <div className={`panorama-layer${selectingPosition ? " is-picking" : ""}`} onClickCapture={pickPosition}><div className="panorama-canvas" ref={containerRef} role="region" aria-label={`Interaktives 360°-Panorama: ${site.label}`} />{import.meta.env.DEV && ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname) && <PanoramaPositionPicker site={site} markers={editableMarkers} point={pickedPosition} selecting={selectingPosition} onSelect={setSelectingPosition} onReset={resetPickedPosition} onOpenChange={open => { editingMarkers.current = open; }} />}</div>;
}
function FlightExplorer({ initialGroup = "overview", initialSceneId = "" }) {
  const windFeed = useWindFeed();
  const firstScene = flightScenes.find((scene) => scene.id === initialSceneId) || flightScenes.find((scene) => scene.sceneType === initialGroup) || flightScenes[0];
  const [activeGroup, setActiveGroup] = useState(firstScene.sceneType);
  const [activeId, setActiveId] = useState(firstScene.id);
  const [reloadKey, setReloadKey] = useState(0);
  const [showAreas, setShowAreas] = useState(CONFIG.showPanoramaAreas);

  const visibleScenes = flightScenes.filter((scene) => scene.sceneType === activeGroup);
  const activeSite = flightScenes.find((scene) => scene.id === activeId) || visibleScenes[0];
  const selectGroup = (groupId) => { setActiveGroup(groupId); setActiveId(flightScenes.find((scene) => scene.sceneType === groupId)?.id); setReloadKey(0); };
  const selectScene = useCallback((sceneId) => { const scene = flightScenes.find((item) => item.id === sceneId); if (!scene) return; setActiveGroup(scene.sceneType); setActiveId(scene.id); setReloadKey(0); }, []);
  const openMeteo = useCallback(() => { history.pushState({}, "", appPath(routes.meteo.path, siteBase)); dispatchEvent(new PopStateEvent("popstate")); }, []);
  return <section className="shell flight-explorer" aria-labelledby="flight-explorer-title">
    <header className="flight-explorer-heading"><div><p className="eyebrow">Interaktiver Gebiets-Explorer</p><h2 id="flight-explorer-title">9 Standorte in einer Ansicht</h2></div><p>Zur Orientierung vor dem Flug. Prüfe die aktuelle Situation und lokale Hinweise immer vor Ort.</p></header>
    <div className="flight-explorer-groups" role="tablist" aria-label="Panorama-Kategorie">{flightSceneGroups.map((group) => <button key={group.id} type="button" role="tab" aria-selected={group.id === activeGroup} onClick={() => selectGroup(group.id)}><span>{group.count}</span>{group.label}</button>)}</div>
    <div className="flight-explorer-layout">
      <nav className="flight-scene-list" aria-label="Panorama auswählen">{visibleScenes.map((scene) => <button key={scene.id} type="button" className={scene.id === activeSite.id ? "is-active" : ""} aria-current={scene.id === activeSite.id ? "true" : undefined} onClick={() => selectScene(scene.id)}><img src={scene.panorama.preview} alt="" /><span><small>{scene.area}</small><strong>{scene.label}</strong></span></button>)}</nav>
      <div className="tour-viewer"><div className="tour-toolbar"><div><p className="eyebrow">360°-Panorama · lokal</p><h2>{activeSite.label}</h2></div><div className="tour-actions">{activeSite.areas.length > 0 && <button type="button" aria-pressed={showAreas} onClick={() => setShowAreas((visible) => !visible)}>{showAreas ? "Flächen aus" : "Flächen ein"}</button>}<button type="button" onClick={() => setReloadKey((value) => value + 1)}>Neu laden</button></div></div>{activeSite.sceneType !== "overview" && <SiteFacts site={activeSite} />}<FullscreenFrame className="tour-stage" id="site-panorama" label={activeSite.label}><LocalPanorama key={`${activeSite.id}-${reloadKey}`} site={activeSite} reloadKey={reloadKey} onSelectScene={selectScene} onOpenMeteo={openMeteo} showAreas={showAreas} windStations={windFeed.stations} /></FullscreenFrame><div className="tour-footer"><p>Ziehen zum Drehen · Pfeile wechseln das Panorama · Kamera- und Windsymbole öffnen Livebild oder Meteo</p>{showAreas && activeSite.areas.length > 0 ? <span>Grün: Start/Landung · Gelb: Falten · Rot: Sperrzone / Hindernis</span> : <span>Nur gewählte Szene geladen</span>}</div>{activeSite.id === "first" && <FirstTakeoffNotice />}</div>
    </div>
  </section>;
}
function FirstTakeoffNotice() { return <aside className="first-takeoff-notice"><div><p className="eyebrow">Startplatz First</p><h3>Sperrzone östlich vom Weg</h3><p>Östlich des Wegs, oberhalb des Holzturms in Richtung Firstbahn-Bergstation, sind Paragliding-Starts verboten. Beachte die Abgrenzung in der Draufsicht und die Hinweise vor Ort.</p><ExternalLink className="text-link" href={siteBase + "assets/flight-area/startfirst.jpg"}>Grafik vergrössern ↗</ExternalLink></div><a href={siteBase + "assets/flight-area/startfirst.jpg"} target="_blank" rel="noreferrer" aria-label="Sperrzonen-Grafik First vergrössern (neuer Tab)"><img src={siteBase + "assets/flight-area/startfirst.jpg"} alt="Startplatz First: rot markierte Sperrzone für Paragliding-Starts östlich des Wegs" width="1339" height="1800" loading="lazy" /></a></aside>; }
function StartSitesPage() { return <><SectionIntro eyebrow="Fluggebiet · 360°" title="Startplätze" body="First, Waldspitz und Männlichen im gemeinsamen Gebiets-Explorer." /><FlightExplorer initialGroup="start" /><FlightPageNav /></>; }
function LandingSitesPage() { return <><SectionIntro eyebrow="Fluggebiet · 360°" title="Landeplätze" body="Grund und Bodmi im gemeinsamen Gebiets-Explorer." /><FlightExplorer initialGroup="landing" /><FlightPageNav /></>; }
function FlightPageNav() { return <nav className="shell flight-subnav" aria-label="Fluggebiet Seiten"><AppLink to={routes.flightArea.path}>Übersicht</AppLink><AppLink to={routes.startSites.path}>Startplätze</AppLink><AppLink to={routes.landingSites.path}>Landeplätze</AppLink><AppLink to={routes.safety.path}>Sicherheit</AppLink></nav>; }
function SafetyPage() { return <div className="safety-page"><SectionIntro eyebrow="Fluggebiet" title="Sicherheit und lokale Regeln" body="Diese Übersicht erleichtert die Vorbereitung. Verbindlich bleiben die aktuellen offiziellen Luftfahrtinformationen, DABS und Hinweise vor Ort." /><section className="shell safety-priority"><div><span>!</span><div><strong>DABS vor jedem Flug prüfen</strong><p>Aktivierungen und temporäre Lufträume können sich kurzfristig ändern.</p></div></div><ExternalLink className="button primary" href="https://www.skybriefing.com/de/">Offizielles DABS öffnen</ExternalLink></section><section className="shell shv-reference"><div><p className="eyebrow">Offizielle Fluggebietsinformation · 06/2024</p><h2>SHV Infotafel Grindelwald</h2><p>Übersichtskarte mit Startplatz First, Landeplätzen Grund und Bodmi, Sonderregelungen, Wildschutzgebieten, Kabeln und angrenzenden Lufträumen.</p></div><div className="button-row"><ExternalLink className="button secondary" href={shvGrindelwaldDocument}>PDF öffnen</ExternalLink><ExternalLink className="button secondary" href={shvAirspaceUrl}>SHV Airspace Map</ExternalLink></div></section><section className="shell"><FirstTakeoffNotice /></section><section className="shell safety-layout"><aside><p className="eyebrow">Bereiche</p>{safetyAreas.map((area) => <a key={area.id} href={`#${area.id}`}>{area.title}</a>)}</aside><div className="safety-content">{safetyAreas.map((area) => <article id={area.id} key={area.id}><header><p className="eyebrow">{area.detail}</p><h2>{area.title}</h2><p>{area.body}</p>{area.document && <div className="button-row safety-document"><ExternalLink className="button secondary" href={area.document.path}>{area.document.title} · {area.document.edition}</ExternalLink></div>}</header>{area.document?.preview && <div className="safety-images"><a href={area.document.path} target="_blank" rel="noreferrer" aria-label={`${area.document.title} als PDF öffnen (neuer Tab)`}><img src={area.document.preview} alt={`${area.title} – Vorschau der PDF-Karte`} loading="lazy" /><span>PDF öffnen</span></a></div>}{area.graphic && <figure className="safety-graphic"><a href={area.graphic} target="_blank" rel="noreferrer" aria-label={`${area.title} – Grafik vergrössern (neuer Tab)`}><img src={area.graphic} alt="Karte des Jagdbanngebiets nördlich von First mit markiertem Schutzgebiet" loading="lazy" /></a><figcaption>Von Pascal Imhof bereitgestellter Kartenausschnitt. Die aktuellen Grenzen im <ExternalLink href="https://map.geo.admin.ch/">Geoportal des Bundes</ExternalLink> mit dem Filter «AuLaV» prüfen.</figcaption></figure>}{area.images.length > 0 && <div className={`safety-images${area.images.length > 1 ? " is-multiple" : ""}`}>{area.images.map((image, index) => <a key={image} href={area.document?.path || image} target="_blank" rel="noreferrer"><img src={image} alt={`${area.title} – Regelkarte ${index + 1}`} loading="lazy" /><span>{area.document ? "PDF öffnen" : "Vergrössern"}</span></a>)}</div>}</article>)}</div></section><FlightPageNav /></div>; }
function GrundPage() { return <><SectionIntro eyebrow="Fluggebiet · 360°" title="Landeplatz Grund" body="Interaktive Orientierung am Landeplatz Grund mit lokalen Platzinformationen." /><FlightExplorer initialGroup="landing" initialSceneId="grund" /><FlightPageNav /></>; }
function PhotosPage() { return <><SectionIntro eyebrow="Fotos" title="Fotoreports Jungfrau-Tächi Grindelwald" body={`${photoReports.length} vollständige Galerien aus dem Clubarchiv.`} image={photoReports[0]?.image || images.hero} position="center 42%" /><section className="shell cards photo-grid">{photoReports.map((item) => <Card key={item.slug} item={item} />)}</section></>; }
function PhotoReportPage({ report }) { if (!report) return <NotFound />; return <article className="photo-detail"><DetailIntro backTo={routes.photos.path} backLabel="Alle Fotoreports" eyebrow={`Fotoreport · ${report.dateLabel}`} title={report.title} body={report.detail} image={report.image} /><GalleryViewer images={report.gallery} title={report.title} className="shell" /></article>; }
function ContactPage() { return <><SectionIntro eyebrow="Club" title="Vorstand und Kontakt" body="Die Ressorts der Jungfrau-Tächi. Direkte Kontaktangaben und Zuständigkeiten auf einen Blick." image={images.clubHeader} position="center 44%" /><section className="shell contact-actions"><AppLink to={routes.membership.path}><span>Mitglied werden</span><strong>Anmeldung öffnen →</strong></AppLink><AppLink to={routes.safety.path}><span>Fragen zum Fluggebiet</span><strong>Sicherheitsübersicht →</strong></AppLink></section><section className="shell board-section"><div className="section-heading"><p className="eyebrow">Jungfrau-Tächi</p><h2>Vorstand</h2></div><div className="board-grid">{boardMembers.map((member) => <article key={member.role}><img src={member.image} alt={`Platzhalter-Porträt für ${member.name}`} loading="lazy" /><div className="board-card-body"><p>{member.role}</p><h3>{member.name}</h3><address><span>{member.address}</span><a href={`tel:${member.phone.replaceAll(" ", "")}`}>{member.phone}</a><a href={`mailto:${member.email}`}>{member.email}</a>{member.secondaryEmail && <a href={`mailto:${member.secondaryEmail}`}>{member.secondaryEmail}</a>}</address></div></article>)}</div></section></>; }
function ImprintPage() { return <><SectionIntro eyebrow="Jungfrau-Tächi" title="Impressum" /><Imprint /></>; }
function NotFound() { return <SectionIntro eyebrow="Nicht gefunden" title="Diese Seite ist nicht verfügbar." />; }
function RouteView({ path }) { if (path.startsWith("/news/")) return <NewsArticlePage article={news.find((item) => item.path === path)} />; if (path.startsWith("/fotos/")) return <PhotoReportPage report={photoReports.find((item) => item.path === path)} />; const views = { "/": Home, "/meteo": MeteoPage, "/news": NewsPage, "/club": ClubPage, "/chronik": ChronologyPage, "/mitglied": MembershipPage, "/fluggebiet": FlightAreaPage, "/fluggebiet/startplaetze": StartSitesPage, "/fluggebiet/landeplaetze": LandingSitesPage, "/fluggebiet/sicherheit": SafetyPage, "/fluggebiet/grund": GrundPage, "/fotos": PhotosPage, "/kontakt": ContactPage, "/impressum": ImprintPage }; const View = views[path] || NotFound; return <View />; }
export function resolveRoute(pathname) { const routePath = routeFromPathname(pathname, siteBase); if (routeList.some((route) => route.path === routePath)) return routePath; if (news.some((item) => item.path === routePath) || photoReports.some((item) => item.path === routePath) || protocolYearForPath(routePath)) return routePath; return null; }
export function App() {
  const currentLocation = () => ({ path: routeFromPathname(window.location.pathname, siteBase), hash: window.location.hash });
  const [location, setLocation] = useState(currentLocation);
  const initialLocation = useRef(location);
  useEffect(() => { const update = () => setLocation(currentLocation()); addEventListener("popstate", update); addEventListener("hashchange", update); return () => { removeEventListener("popstate", update); removeEventListener("hashchange", update); }; }, []);
  useEffect(() => {
    if (location === initialLocation.current && !location.hash) return;
    const frame = requestAnimationFrame(() => {
      let target;
      try { target = document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch { /* Ignore malformed fragments. */ }
      if (target) { target.scrollIntoView(); target.focus({ preventScroll: true }); }
      else { window.scrollTo(0, 0); document.querySelector("#inhalt h1")?.focus({ preventScroll: true }); }
    });
    return () => cancelAnimationFrame(frame);
  }, [location]);
  const protocolYear = protocolYearForPath(location.path);
  if (protocolYear) return <ProtocolPdfViewer year={protocolYear} />;
  return <Shell currentPath={location.path}><RouteView path={resolveRoute(location.path) || location.path} /></Shell>;
}
