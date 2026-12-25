# video-edit: analyse van de bronvideo en keuzes

Achtergrond voor beheerders; hoort niet bij de skills zelf.

**Bron:** Chase AI, [The #1 Claude Video Editing Workflow Just Dropped](https://www.youtube.com/watch?v=EYzW3slyG24), 20:15.
**Basis van deze analyse:** het volledige automatische transcript, de beschrijving en ongeveer 35 schermbeelden rond de
prompts, players en voorbeelden (2026-12-25). Het geluid zelf is niet beluisterd.
**Origineel bestand:** 4K (VP9) met het originele geluid (Opus), 871.478.434 bytes, SHA-256
`20558730d751d70a851babbeb79761ffe65679b73113739a467fbd51f9187931`. Hoort niet in deze openbare repo.

**Waar het staat (2026-12-25):** voorlopig op de Google Drive van de eigenaar, in drie opeenvolgende delen. Geknipt zonder opnieuw te
coderen, dus zonder kwaliteitsverlies; elk deel speelt los af.

| Deel | Ongeveer | Bytes | SHA-256 |
|---|---|---|---|
| `chase-ai-4k-deel0.mkv` | 0:00 tot 9:21 | 379.213.071 | `1ca9b297d0573a7979b7baba40e61eecb084aaf7527993b38d3902e1cf1ea414` |
| `chase-ai-4k-deel1.mkv` | 9:21 tot 18:43 | 389.754.414 | `e9bab0641b395a12ee53e26da6bc01cdf5c939cb79019f2134b4a80ecb628191` |
| `chase-ai-4k-deel2.mkv` | 18:43 tot 20:15 | 102.512.237 | `9102b601ac08c5ac1fa74137d50620540d8a29bb85c6d42d736f95608f010941` |

Weer één bestand maken: zet in `delen.txt` per deel een regel `file 'chase-ai-4k-deel0.mkv'` (en 1 en 2), en draai
`ffmpeg -f concat -i delen.txt -c copy video.mkv`. De video is dan gelijk, maar de SHA-256 van het geheel wijkt af van het origineel.

## De kern

De eerste montage is nooit de laatste. Wie Claude in één keer een kant-en-klare video laat maken, betaalt elke correctie met een
volledige nieuwe render. Daarom losse stappen, waarin je elke keuze maakt op het moment dat hij het goedkoopst is.

## De workflow, stap voor stap

| Tijd | Stap | Wat er gebeurt | Bij ons |
|---|---|---|---|
| 1:15 | Eerste valkuil | Alles in één opdracht willen | regel in `video-edit` |
| 2:27 | Overzicht en tools | HyperFrames (graphics uit code), faster-whisper (transcript met tijd per woord), Playwright (schermafbeeldingen ter controle), FFmpeg (knippen en samenvoegen) | `doctor.mjs`, `package.json`, `requirements.txt` |
| 4:33 | 1. Opzet | Eén hoofdmap met submappen voor ruwe opnames, referenties, b-roll en eindresultaten. Opdracht: waar de opname staat, welke referenties, welke sfeer; vraag om een rough cut en tegelijk een storyboard dat aan de woorden hangt, en render niets voor beide zijn goedgekeurd | `video-edit`, `init.mjs`, `ingest.mjs` |
| 6:32 | 2. Rough cut | Alleen timing en geluid. Claude haalt stiltes en stopwoorden weg; jij trimt zelf in een player in het browserpaneel. Claude knipt soms te krap. Controleer lipsync; een klap vooraf helpt bij een losse microfoon | `video-rough-cut`, `roughcut.mjs`, `sync.py`, player |
| 8:34 | 3. Storyboard | Tegelijk met stap 2. Het transcript wordt opgedeeld in beats, elk met tijd, beschrijving en een paar stilstaande beelden. Zijn voorbeeld: 53 beats in 10 minuten. Hier stuur je het beeld bij, per beat | `video-storyboard`, `stills.mjs` |
| 10:44 | 4. Montage en notities | Elke beat is een eigen clip, dus een wijziging rendert alleen die beat. Een nieuwe subagent die niet heeft meegebouwd controleert de frames. Daarna een player met tijdlijn, transcript en notities op de seconde. Vaktermen of de HyperFrames-catalogus helpen bij het uitleggen | `video-beats`, `render-beats.mjs`, `frames.mjs` |
| 14:56 | 5. Geluid | Zelfgemaakte effecten van AI klinken slecht; gebruik een bestaande bibliotheek (hij noemt Earshot) en kies zelf 10 tot 15 geluiden door te luisteren | `video-sound`, `mix.mjs` |
| 16:28 | 6. Eindrender | Laat Claude eerst de hardware bekijken, anders rendert hij soms op de processor terwijl er een snelle videokaart is | `video-render`, `final.mjs --probe` |
| 17:41 | Template | Sla een geslaagde stijl op als template en verbeter die na elke video. Meerdere hooks op één romp geven snel varianten | `video-template` |

## Wat alleen op het scherm te zien is

- **De startopdracht** dekt stap 1 tot en met 3 in één keer. Extra ten opzichte van wat hij zegt: controleer eerst of er echt
  geluid op de opname staat, haal ook mislukte takes weg, en toets elke knip aan het geluid en niet alleen aan het
  transcript. Bij ons: controle in `ingest.mjs` en `cut.mjs`.
- **De rough-cut-player** toont de golfvorm per clip met de woorden eronder, en kan splitsen, verwijderen, ongedaan maken en met
  een toets trimmen op de afspeelkop. Bovenin staat hoeveel randen zijn verschoven. Bij ons ook, op de teller na.
- **Het storyboard** geeft per beat een titel, tijd, twee stills en drie regels: wat je zegt, wat er in beeld is en de exacte
  schermtekst. Dat laatste is bij ons `wording`.
- **De montageplayer** heeft naast de beats een kolom met notities (met still), controles, rondes en geluid. Notities bij een
  oudere versie worden zo gemarkeerd. Rondes en stills bij notities hebben wij niet.
- **De geluidskeuze** kent ja, misschien en nee, met uitleg en golfvorm per geluid. Zijn opdracht begrenst het op ongeveer 8
  geluiden per 30 seconden; bij ons waarschuwt `mix.mjs` daarboven.
- **Rendertijd:** 4K van een lange video ging bij hem van ongeveer 34 naar 8,7 minuten door losse stukken en de videokaart. Hij
  rendert de 4K-stukken alvast op de achtergrond tijdens de review. Dat doen wij nog niet; goede volgende stap.
- **Templates** heeft hij in minstens tien stijlen, met een nieuwe versie na elke ronde notities.

## Wat we toevoegen of anders doen

- **Beats, animaties en geluiden hangen aan woorden, niet aan seconden.** Hij noemt het als wens in zijn opdracht; bij ons
  dwingt de code het af.
- **Goedkeuring hoort bij de inhoud.** Verandert de inhoud, dan vervalt de goedkeuring. De render weigert zonder goedkeuring.
- **Hele frames.** Beeld en geluid worden op het frame geknipt, zodat losse clips niet uit de pas lopen.
- **De player is van onszelf.** Zijn player, skill en templates verkoopt hij via zijn community; daar hebben we niets van gebruikt.
- **Earshot wordt niet meegeleverd.** Volgens het scherm in de video is de licentie MIT; de skill laat dat eerst controleren.
- **Niet overgenomen:** dezelfde video in andere kleuren plaatsen om het filter voor dubbele content van Instagram te
  omzeilen. Dat past niet bij een zakelijk account. Varianten met een andere hook kunnen wel.

## Verschil met F8 en F9

`ibs-videomontage` monteert losse beelden met een vaste IBS-signature; `ibs-storyboard` plant een video die nog gemaakt moet
worden. `video-edit` begint bij een opname waarin iemand praat, en hangt alles aan de gesproken woorden.
