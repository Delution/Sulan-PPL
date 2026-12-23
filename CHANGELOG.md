# Ändringslogg – Sulan PPL

Alla betydande ändringar dokumenteras här. Nyaste versionen först. Framtida versioner får datum och relevanta rubriker för nya funktioner, förbättringar och buggfixar.

## [1.4.3] – 2026-12-23
### Finjustering
- Tog bort introanimationen och den glidande övergången vid byte av träningsdag. Övriga animationer och träningsdata är oförändrade.

## [1.4.2] – 2026-12-23
### Finjustering
- Logotypens introanimation förlängd från 0,38 till 1,2 sekunder med mjuk början och avslutning. Övriga funktioner, animationer och appstart förblir oförändrade.

## [1.4.1] – 2026-12-23
### Animationer och återkoppling
- Setmarkeringar och nästa set får en mjuk färgövergång och bockeffekt; framstegsstapeln uppdateras animerat.
- Kort ljuseffekt vid avklarad övning, animerad vilocirkel och tre diskreta pulser när vilan är klar.
- Passbyte, öppning/stängning av träningskort, rullande setvikter vid ändrat TM och knapprespons.
- Guldfärgad bekräftelse vid nytt uppskattat 1RM-rekord samt grön bekräftelse när samtliga set i dagens pass är klara.
- Historikens kurvor ritas in, dialoger glider upp och logotypen tonas in vid start.
- Kortvariga effekter som respekterar systemets inställning för minskad rörelse. Oförändrade träningsdata, lagringsformat och offlinefunktion.

## [1.4.0] – 2026-12-23
### Mobil och design
- Modernare huvudvy med diskret versionsnummer, genväg till historik och kugghjul för inställningar, säkerhetskopior och nyheter.
- Kompakt passväljare med tydlig markering av aktivt pass och framstegsstapel för dagens genomförda set.
- Setrader i fyra tydliga kolumner: set, vikt, reps och klar. Turkos markering för nästa set, grönt för genomförda set och guld för 1+-reps.
- Förbättrade hopfällbara övningskort, statusmarkeringar och kompakt assistanslayout.
- Kompakt fast vilotimer med tydlig nedräkning och start-/stoppknappar.
- Förbättrade historikkort och graf med enklare axlar, markörer och datum. Fast stängknapp även i historik och inställningar.
### Kompatibilitet
- Träningsprogram, progression, timerlogik, lagring och säkerhetskopior använder samma dataformat. Ingen ominstallation behövs.

## [1.3.1] – 2026-12-23
### Mobil och användarvänlighet
- Fast stängknapp uppe till höger i ändringsloggen, synlig även när äldre nyheter scrollas.
- Ändringsloggen öppnas fortsatt med den senaste versionen högst upp.

## [1.3.0] – 2026-12-19
### Träningspass
- Nästa oavklarade set markeras diskret i turkost, inklusive assistansövningar. En stängd övning får samma markering när nästa set finns där.
- Huvudlyft och assistansövningar kan fällas ihop; övningen fälls ihop automatiskt när alla set är markerade. Öppna igen för att korrigera.
- Assistansövningar visar vikt och reps från senast genomförda pass (fyra markerade set). Föregående värden ändras inte vid inmatning av dagens vikt; de uppdateras efter genomfört pass. Endast ett tidigare resultat per övning och aktiva jämförelser sparas. Äldre data som saknar ett separat passresultat märks som ännu inte loggade.
- Individuella namn på de fem träningsdagarna kan ändras under Inställningar & backup. Standardnamnen återkommer om fälten lämnas tomma. Träningsprogrammet och passordningen påverkas inte.
### Kompatibilitet
- Samma adress, ikon och installationsnamn. Befintliga träningsdata, timer och gamla säkerhetskopior fungerar fortsatt.
- Nya automatiserade tester för setmarkering, hopfällning, föregående pass och passnamn.

## [1.2.0] – 2026-12-19
### Teknik och prestanda
- Separata HTML-, CSS- och JavaScript-moduler för träningsprogram, övningsbank, progression, historik, timer, inställningar, lagring och uppdateringar. Inga externa bibliotek eller nya tjänster.
- Oförändrade träningsviktsberäkningar, appdesign, PPL-ikon och appadress. Timerns text uppdateras endast vid förändring, och onödiga dubbelsparningar undviks.
- Versionsmetadata delas mellan app och service worker. Versionsbundna resurser installeras tillsammans innan en uppdatering aktiveras; befintlig appversion fungerar offline under tiden.
### Lagring och säkerhetskopior
- IndexedDB sparar aktuell träningsdata och en reservpunkt; det tidigare localStorage-formatet behålls som kompatibel lokal journal och reserv vid lagringsfel.
- Automatisk migrering av befintliga data; en återställningspunkt skapas vid första migreringen och före veckoavslut, nollställning och import. Återställ via Inställningar & backup. Endast en aktuell reservpunkt behålls.
- Äldre JSON-säkerhetskopior i format 1 stöds fortsatt; felaktiga data avvisas innan återställning.
- Tydligare felmeddelanden om lagring eller samtida ändringar i flera fönster; felaktiga primärdata skrivs inte över automatiskt.
### Tester
- Automatiska regressionstester för vikter, progression, historik, filvalidering, lagring, reservpunkt och releasefiler. GitHub-kontroll av publicerad version och dess resurser.

## [1.1.2] – 2026-12-19
### Förbättringar
- Ny heltäckande PPL-appikon i båda PNG-storlekarna.
- Ändringsloggen öppnas alltid högst upp med senaste versionen först.

## [1.1.1] – 2026-12-19
### Förbättringar
- Nytt appnamn: Sulan PPL, inklusive installationsnamn och säkerhetskopior.
- Äldre säkerhetskopior är fortsatt kompatibla. Lokal lagring och appadress är oförändrade.

## [1.1.0] – 2026-12-19
### Nytt
- Logga faktisk vikt och repetitioner för de fyra huvudlyftens 1+-set. Veckoavslut föreslår konservativa TM-höjningar (2–5 reps: +2,5 kg; 6+: +5 kg) när alla huvudset i lyftet är markerade som klara och resultatet når målvikt. Godkänn varje höjning separat.
- Historik per huvudlyft, graf över de senaste 24 sparade veckorna, högsta träningsmax och bästa uppskattade 1RM.
- Export och återställning av lokal träningsdata via JSON, inklusive assistansövningar, favoriter och aktuella set.
- Valfri skärmvakenhet med Screen Wake Lock när mobilens webbläsare tillåter det.
### Förbättringar
- Behåller tidigare träningsdata vid uppdatering, inklusive träningsmax och befintliga setmarkeringar.
- Historik begränsad till 104 veckor; personliga rekord sparas separat.
- Veckan kan sparas eller nollställas utan historik. Tydlig varning vid lagringsfel.
- Oförändrad appikon och timer utan ljudsignal.

## [1.0.6] – 2026-12-19
### Buggfixar
- Android: använd ogenomskinlig PNG som maskable ikon istället för SVG.

## [1.0.5] – 2026-12-19
### Nytt
- Klickbart versionsnummer med ändringslogg direkt i appen.
- Tidigare versionshistorik.
- Ändringslogg på GitHub.

## [1.0.4]
- Diskret versionsnummer i huvudvyn.

## [1.0.3]
- Automatisk uppdateringskontroll och uppdateringsknapp.

## [1.0.2]
- Adaptiv appikon för Android.

## [1.0.1]
- Sökbar övningsbank, favoriter, egna övningar och senast använda vikter och repetitioner.

## [1.0.0]
- Träningsschema, träningsmax, setmarkering, vilotimer och lokal lagring.

Versionerna 1.0.0–1.0.4 är en retrospektiv sammanställning; exakta releasedatum är inte fastställda.

## Versionspolicy
- Patch (1.0.x): mindre förbättringar och buggfixar.
- Minor (1.x.0): nya bakåtkompatibla funktioner.
- Major (x.0.0): större förändringar.
- Vid varje apprelease skapas en ny versionsmapp, release.js uppdateras och testas mot appens HTML, ändringslogg och service worker.


