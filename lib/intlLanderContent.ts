// lib/intlLanderContent.ts
// Localized landing-page content for Germany (/de), Italy (/it), and Netherlands (/nl).

export interface LanderWorkflowStep {
  step: string;
  title: string;
  body: string;
}

export interface LanderTermRow {
  label: string;
  value: string;
}

export interface LanderFaq {
  q: string;
  a: string;
}

export interface LanderCopy {
  locale: 'de' | 'it' | 'nl';
  htmlLang: string;
  ogLocale: string;
  metaTitle: string;
  metaDescription: string;
  keywords: string[];
  badge: string;
  regionLabel: string;
  headline: string;
  subheadline: string;
  primaryCta: string;
  secondaryCta: string;
  whatsappCta: string;
  whatsappPrefill: string;
  calCta: string;
  trustLine: string;
  timelineNoticeTitle: string;
  timelineNoticeBody: string;
  honestPromiseTitle: string;
  honestPromiseBody: string;
  trafficLightTitle: string;
  trafficLightSubtitle: string;
  greenTitle: string;
  greenBody: string;
  amberTitle: string;
  amberBody: string;
  redTitle: string;
  redBody: string;
  workflowTitle: string;
  workflowSteps: LanderWorkflowStep[];
  passportTitle: string;
  passportSubtitle: string;
  passportDisclaimer: string;
  passportCtaDemo: string;
  passportCtaPdf: string;
  termsTitle: string;
  termsRows: LanderTermRow[];
  extraLink?: {
    href: string;
    label: string;
    description: string;
  };
  whoForTitle: string;
  whoForItems: string[];
  whoNotForTitle: string;
  whoNotForItems: string[];
  faqTitle: string;
  faqs: LanderFaq[];
  footerCtaTitle: string;
  footerCtaBody: string;
}

export const INTL_LANDER_COPY: Record<'de' | 'it' | 'nl', LanderCopy> = {
  de: {
    locale: 'de',
    htmlLang: 'de',
    ogLocale: 'de_DE',
    metaTitle: 'EUDR GeoJSON- & Polygon-Prüfer für deutsche Kaffee-Importeure | NatureXpress',
    metaDescription:
      'Prüfen Sie indische Kaffee-, Kakao- und Holz-Lieferantendaten vor dem TRACES-NT-Upload. Kostenlose Browser-Prüfung, 6-Dezimalstellen-Check, Selbstüberschneidungs-Korrektur & Re-Export-Desk.',
    keywords: ['EUDR Prüfung Deutschland', 'EUDR GeoJSON Validator', 'Kaffee Import EUDR Hamburg', 'TRACES NT prüfen'],
    badge: 'EUDR (EU) 2023/1115 · Deutschland',
    regionLabel: 'Hamburg · Bremen · DACH',
    headline: 'EUDR-Lieferantendaten prüfen, bevor der Zoll oder Kunde sie ablehnt.',
    subheadline:
      'Kostenlose Vorprüfung für deutsche Röstereien und Importeure: 6-Dezimalstellen-Präzision, 4-Hektar-Polygonregel, Selbstüberschneidungen und Nachweis-Checkliste — lokal im Browser.',
    primaryCta: 'GeoJSON kostenlos prüfen',
    secondaryCta: 'Demo-Exportpass ansehen',
    whatsappCta: 'Per WhatsApp anfragen',
    whatsappPrefill: 'Hallo NatureXpress, wir möchten EUDR-Lieferantendaten für unseren Import nach Deutschland prüfen.',
    calCta: '15-Min-Gespräch buchen',
    trustLine: 'Keine Registrierung für den Vorab-Check. Daten bleiben bei der Geometrieprüfung lokal im Browser.',
    timelineNoticeTitle: 'Aktueller EUDR-Zeitplan',
    timelineNoticeBody:
      'Die Verordnung (EU) 2023/1115 gilt ab dem 30. Dezember 2026 für mittlere und große Marktteilnehmer sowie ab dem 30. Juni 2027 für die meisten Kleinst- und Kleinunternehmen.',
    honestPromiseTitle: 'Ehrliche Grenzen statt falscher Grünsiegel',
    honestPromiseBody:
      'Ein gültiges GeoJSON beweist Datenqualität — nicht automatisch Entwaldungsfreiheit. Unser Check trennt Geometrie, Formatregeln, Nachweislücken und das Stichtag-Screening (31. Dez. 2020) sauber.',
    trafficLightTitle: 'Sofort-Triage pro Parzelle',
    trafficLightSubtitle: 'Erkennen Sie fehlerhafte Koordinaten, fehlende Polygone und Nachweislücken auf einen Blick.',
    greenTitle: 'Grün — Technisch sauber',
    greenBody: 'Geschlossene Ringe, WGS 84 [lng, lat], 6+ Dezimalstellen und passende 4-ha-Geometrie.',
    amberTitle: 'Gelb — Klärung nötig',
    amberBody: 'Fehlende Flächenangabe, mögliche Überlappung oder unbestätigter Satelliten-/WDPA-Check.',
    redTitle: 'Rot — Blockiert TRACES NT',
    redBody: 'Selbstüberschneidung (Fliege/Bow-Tie), Punkt > 4 ha, < 6 Dezimalstellen oder Schutzgebiets-Treffer.',
    workflowTitle: 'In 3 Schritten zur sauberen Lieferanten-Datei',
    workflowSteps: [
      { step: '01', title: 'Datei lokal prüfen', body: 'CSV, GeoJSON, KML oder Shapefile (.zip) direkt im Browser hochladen — ohne Login.' },
      { step: '02', title: 'Fehler automatisch beheben', body: 'Vertauschte Lat/Lng, offene Ringe und Bow-Tie-Polygone mit einem Klick bereinigen.' },
      { step: '03', title: 'Feld-Rückfrage oder Bericht teilen', body: 'PDF-Prüfbericht mit SHA-256-Prüfsumme oder WhatsApp-Nachmessungs-Anleitung kopieren.' },
    ],
    passportTitle: 'Digitaler Exportpass für Einkäufer',
    passportSubtitle: 'Bündeln Sie Parzellen, Prüfergebnisse und Nachweise in einer prüffähigen Ansicht für Importeure.',
    passportDisclaimer: 'Hinweis: Technische Vorprüfung — keine amtliche EU-Zertifizierung und keine Rechtsberatung.',
    passportCtaDemo: 'Demo-Pass öffnen',
    passportCtaPdf: 'Muster-PDF laden',
    termsTitle: 'Wichtige Begriffe & Codes',
    termsRows: [
      { label: 'Erst-Inverkehrbringer (Operator)', value: 'C716 + DDS-Referenznummer' },
      { label: 'Nachgelagerter Export (KMU)', value: 'Y188 (ohne neue DDS-Referenz)' },
      { label: 'Nachgelagerter Export (Nicht-KMU)', value: 'Y196 (ohne neue DDS-Referenz)' },
      { label: 'Aufbewahrungspflicht', value: '5 Jahre (BLE-prüffähig)' },
    ],
    extraLink: {
      href: '/re-export',
      label: 'EUDR Re-Export Desk öffnen',
      description: 'TARIC-Code-Router (C716 / Y188 / Y196) & Mengen-Ledger für Weiterverkäufe.',
    },
    whoForTitle: 'Geeignet für',
    whoForItems: [
      'Deutsche Kaffee-, Kakao- und Holzimporteure',
      'Röstereien mit Lieferanten in Indien, Afrika & Südamerika',
      'Zollagenturen und EUDR-Berater',
    ],
    whoNotForTitle: 'Nicht gedacht als',
    whoNotForItems: [
      'Amtlicher Ersatz für TRACES NT',
      'Rechtsberatung ohne Zollfachprüfung',
      'Automatisches Compliance-Siegel ohne Nachweise',
    ],
    faqTitle: 'Häufige Fragen',
    faqs: [
      {
        q: 'Warum reichen 6 Nullen am Ende nicht aus?',
        a: 'Sechs Dezimalstellen beschreiben nur das Koordinatenraster (~11 cm). Sie beweisen keine echte GPS-Messgenauigkeit — ungenaue Punkte müssen im Feld neu erfasst werden.',
      },
      {
        q: 'Brauche ich ein Konto für den Check?',
        a: 'Nein. Der Vorab-Check unter /check und der Re-Export-Router unter /re-export funktionieren sofort ohne Anmeldung.',
      },
    ],
    footerCtaTitle: 'Prüfen Sie Ihre nächste Lieferung in 60 Sekunden.',
    footerCtaBody: 'Lokal im Browser, kostenlos und ohne Anmeldung starten.',
  },
  it: {
    locale: 'it',
    htmlLang: 'it',
    ogLocale: 'it_IT',
    metaTitle: 'Validatore GeoJSON EUDR per Importatori di Caffè e Cacao | NatureXpress',
    metaDescription:
      'Verifica coordinate GPS, CSV e GeoJSON per la conformità EUDR (UE) 2023/1115 prima di TRACES NT. Controllo locale nel browser, precisione a 6 decimali e report PDF.',
    keywords: ['EUDR validatore GeoJSON Italia', 'EUDR caffè importatori', 'TRACES NT controllo poligoni'],
    badge: 'EUDR (UE) 2023/1115 · Italia',
    regionLabel: 'Trieste · Genova · Torino',
    headline: 'Verifica i file EUDR prima del caricamento in TRACES NT.',
    subheadline:
      'Pre-controllo gratuito per torrefazioni e importatori italiani: precisione a 6 decimali, regola dei 4 ettari, auto-correzione poligoni intrecciati e checklist prove.',
    primaryCta: 'Verifica GeoJSON gratis',
    secondaryCta: 'Vedi passaporto demo',
    whatsappCta: 'Scrivici su WhatsApp',
    whatsappPrefill: 'Ciao NatureXpress, vorremmo verificare i dati EUDR per un import in Italia.',
    calCta: 'Prenota una call di 15 min',
    trustLine: 'Nessun account richiesto per la verifica. I dati restano nel tuo browser durante il controllo geometrico.',
    timelineNoticeTitle: 'Calendario di applicazione EUDR',
    timelineNoticeBody:
      'Il Regolamento (UE) 2023/1115 si applica dal 30 dicembre 2026 alle medie e grandi imprese e dal 30 giugno 2027 alla maggior parte delle micro e piccole imprese.',
    honestPromiseTitle: 'Trasparenza tecnica prima di tutto',
    honestPromiseBody:
      'Un poligono valido non certifica automaticamente l’assenza di deforestazione. Separiamo sempre geometria, regole di formato, lacune documentali e screening 31 dic 2020.',
    trafficLightTitle: 'Valutazione immediata per parcella',
    trafficLightSubtitle: 'Identifica subito errori bloccanti per il sistema informativo UE.',
    greenTitle: 'Verde — Geometria valida',
    greenBody: 'Anelli chiusi, ordine [lng, lat] WGS 84, 6+ decimali e poligono sopra i 4 ha.',
    amberTitle: 'Ambra — Revisione richiesta',
    amberBody: 'Area mancante, possibili sovrapposizioni o verifica satellitare ancora in sospeso.',
    redTitle: 'Rosso — Errore bloccante',
    redBody: 'Poligono auto-intersecante, punto > 4 ha, meno di 6 decimali o area protetta.',
    workflowTitle: 'Come funziona in 3 passaggi',
    workflowSteps: [
      { step: '01', title: 'Carica il file', body: 'CSV, GeoJSON, KML o Shapefile (.zip) direttamente nel browser.' },
      { step: '02', title: 'Correggi in 1 clic', body: 'Risolvi coordinate invertite, anelli aperti e poligoni a farfalla.' },
      { step: '03', title: 'Esporta PDF o istruzioni campo', body: 'Scarica il report PDF con checksum SHA-256 o invia istruzioni su WhatsApp.' },
    ],
    passportTitle: 'Passaporto di esportazione per buyer UE',
    passportSubtitle: 'Presenta dati dei lotti, verifiche e documenti di supporto in modo ordinato.',
    passportDisclaimer: 'Nota: pre-controllo tecnico indipendente, non sostituisce consulenza legale o TRACES NT.',
    passportCtaDemo: 'Apri demo',
    passportCtaPdf: 'Scarica PDF di esempio',
    termsTitle: 'Codici doganali di riferimento',
    termsRows: [
      { label: 'Operatore (prima immissione)', value: 'C716 + riferimento DDS' },
      { label: 'Export downstream PMI', value: 'Y188 (nessun nuovo rif. DDS)' },
      { label: 'Export downstream non-PMI', value: 'Y196 (nessun nuovo rif. DDS)' },
      { label: 'Archiviazione obbligatoria', value: '5 anni' },
    ],
    extraLink: {
      href: '/re-export',
      label: 'Apri EUDR Re-Export Desk',
      description: 'Router codici TARIC e registro allocazione kg per rivendite UE ed extra-UE.',
    },
    whoForTitle: 'Ideale per',
    whoForItems: ['Importatori di caffè, cacao e legno in Italia', 'Torrefazioni e trader mid-market', 'Doganalisti e consulenti EUDR'],
    whoNotForTitle: 'Non è',
    whoNotForItems: ['Un servizio ufficiale della Commissione UE', 'Un certificato automatico di conformità'],
    faqTitle: 'Domande frequenti',
    faqs: [
      {
        q: 'Sei decimali garantiscono la precisione GPS?',
        a: 'No: 6 decimali definiscono solo il formato della griglia (~11 cm). Aggiungere zeri finali non rende accurata una misura grezza.',
      },
      {
        q: 'Serve registrarsi?',
        a: 'No, sia /check sia /re-export sono utilizzabili gratuitamente senza login.',
      },
    ],
    footerCtaTitle: 'Controlla il tuo prossimo lotto ora.',
    footerCtaBody: 'Elaborazione locale nel browser, senza registrazione.',
  },
  nl: {
    locale: 'nl',
    htmlLang: 'nl',
    ogLocale: 'nl_NL',
    metaTitle: 'EUDR GeoJSON Validator & Re-Export Desk voor Nederland | NatureXpress',
    metaDescription:
      'Controleer EUDR-polygondata én bepaal direct uw TARIC-code (C716, Y188, Y196, C718) voor Rotterdamse koffie-, cacao- en houthandelaren. Gratis en zonder account.',
    keywords: ['EUDR Nederland', 'EUDR Rotterdam koffie', 'Y188 Y196 EUDR', 'NVWA EUDR controle', 'EUDR GeoJSON validator'],
    badge: 'EUDR (EU) 2023/1115 · Nederland',
    regionLabel: 'Rotterdam · Amsterdam · Antwerpen',
    headline: 'Ken de douanecode. Controleer elke kilogram en polygoon.',
    subheadline:
      'Speciaal gebouwd voor Nederlandse en Belgische koffie- en cacaohandelaren: splits één masterpartij in 12+ leveringen zonder over-allocatie, en valideer GPS-data direct in uw browser.',
    primaryCta: 'Start gratis controle',
    secondaryCta: 'Bekijk demo-paspoort',
    whatsappCta: 'Vraag via WhatsApp',
    whatsappPrefill: 'Hallo NatureXpress, wij willen onze EUDR-re-export of GeoJSON-controle testen voor Nederland.',
    calCta: 'Plan 15-min kennismaking',
    trustLine: 'Geen login nodig. Geometrie blijft lokaal in uw browser; 5-jaars archief klaar voor NVWA-controles.',
    timelineNoticeTitle: 'Actuele EUDR-toepassingsdata',
    timelineNoticeBody:
      'Verordening (EU) 2023/1115 geldt vanaf 30 december 2026 voor middelgrote en grote ondernemingen en vanaf 30 juni 2027 voor de meeste micro- en kleine ondernemingen.',
    honestPromiseTitle: 'Eerlijke data, geen misleidend groen vinkje',
    honestPromiseBody:
      'Wij scheiden geometriekwaliteit, formaatregels, ontbrekende bewijslast en 31-12-2020 bosscreening strikt. Zo ziet u precies wat nog gecontroleerd moet worden.',
    trafficLightTitle: 'Directe triage per perceel',
    trafficLightSubtitle: 'Weet binnen seconden wat TRACES NT accepteert of afwijst.',
    greenTitle: 'Groen — Technisch geldig',
    greenBody: 'Gesloten ringen, WGS 84 [lng, lat], 6+ decimalen en juiste 4-ha-regel.',
    amberTitle: 'Oranje — Controle vereist',
    amberBody: 'Ontbrekende oppervlakte, mogelijke overlap of satellietcheck nog open.',
    redTitle: 'Rood — Geblokkeerd',
    redBody: 'Zelfdoorsnijding (vlinderdas), punt > 4 ha, < 6 decimalen of beschermd gebied.',
    workflowTitle: 'In 3 stappen audit-proof',
    workflowSteps: [
      { step: '01', title: 'Upload CSV / GeoJSON / KML', body: 'Ook rommelige Excel- en WhatsApp-coördinaten worden direct herkend.' },
      { step: '02', title: 'Auto-herstel & code-keuze', body: 'Corrigeer omgedraaide lat/lng of bepaal direct C716 vs. Y188 vs. Y196.' },
      { step: '03', title: 'Exporteer broker-PDF of CSV', body: 'Zero-leak PDF zonder concurrerende kopers zichtbaar, met SHA-256 hash.' },
    ],
    passportTitle: 'Zero-leak exportdocumenten',
    passportSubtitle: 'Deel gecontroleerde allocaties en bronverwijzingen zonder uw leveranciersnetwerk prijs te geven.',
    passportDisclaimer: 'Let op: onafhankelijke technische voorcontrole; controleer elke aangifte tegen actuele TARIC-maatregelen.',
    passportCtaDemo: 'Open demo-paspoort',
    passportCtaPdf: 'Download voorbeeld-PDF',
    termsTitle: 'Belangrijkste TARIC-codes',
    termsRows: [
      { label: 'Eerste marktplaatser (Operator)', value: 'C716 + DDS-referentienummer' },
      { label: 'Downstream export (MKB)', value: 'Y188 (geen nieuw DDS-nummer)' },
      { label: 'Downstream export (Niet-MKB)', value: 'Y196 (geen nieuw DDS-nummer)' },
      { label: 'Bewaartermijn', value: '5 jaar (NVWA-ready)' },
    ],
    extraLink: {
      href: '/re-export',
      label: 'Open EUDR Re-Export Desk',
      description: 'Splits een Rotterdam-importpartij van 222,4 t in 12+ leveringen met over-allocatieblokkade.',
    },
    whoForTitle: 'Ideaal voor',
    whoForItems: [
      'Rotterdamse & Amsterdamse koffie- en cacaohandelaren',
      'Belgische importeurs & magazijnen in Antwerpen',
      'Douane-expediteurs en EUDR-consultants',
    ],
    whoNotForTitle: 'Niet bedoeld als',
    whoNotForItems: [
      'Vervanging van officiële TRACES NT-indiening',
      'Juridisch advies zonder douane-expert',
    ],
    faqTitle: 'Veelgestelde vragen',
    faqs: [
      {
        q: 'Moet ik bij intra-EU doorverkoop (bijv. naar Duitsland) een nieuwe DDS indienen?',
        a: 'In de regel niet. Onder Verordening (EU) 2025/2650 geldt voor doorverkoop binnen de EU een bewaarplicht van 5 jaar voor leveranciers-, kopers- en referentiegegevens.',
      },
      {
        q: 'Wat is het verschil tussen Y188 en Y196?',
        a: 'Beide gelden voor kwalificerende downstream export zonder nieuw DDS-nummer: Y188 voor MKB en Y196 voor middelgrote/grote ondernemingen.',
      },
    ],
    footerCtaTitle: 'Test uw volgende partij zonder account.',
    footerCtaBody: 'Gratis in de browser, inclusief Rotterdam 222,4 t voorbeelddemo.',
  },
};
