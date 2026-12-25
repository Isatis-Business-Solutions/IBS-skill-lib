# IBS skills

Skills voor AI-assistenten (Claude en andere agents) die we bij **IBS – Isatis Business Solutions** gebruiken.
*Skills for AI assistants used at IBS – Isatis Business Solutions. English below.*

| Skill | Wat het doet |
|---|---|
| [`ibs-huisstijl`](skills/ibs-huisstijl/SKILL.md) | De IBS-huisstijl voor software, websites, HTML-pagina's en -presentaties, HTML-e-mail, Word, PowerPoint, PDF en Excel. Met logo's, Poppins en kleurtokens (CSS/JSON/Tailwind). |
| [`ibs-stockbeeld`](skills/ibs-stockbeeld/SKILL.md) | Beeldtaal voor foto's en sfeerbeelden waar je anders een stockfoto zou gebruiken: het beeld maakt de hook van de content zichtbaar, hedendaags modern, golden hour, natuur, met één object uit de toekomst van gisteren (Y2K). Mensen en techniek mogen, niet verplicht. Maakt het beeld met `image-generator` als die er is. |
| [`image-generator`](skills/image-generator/SKILL.md) | Beelden genereren met je eigen ChatGPT-abonnement via de Codex CLI (geen extra kosten), met de OpenAI API als alternatief. Helpt eenmalig bij het instellen en geeft anders een kant-en-klare prompt. Algemeen bruikbaar, niet alleen voor IBS. |
| [`ibs-schrijfstijl`](skills/ibs-schrijfstijl/SKILL.md) | De schrijfstijl en tone of voice van IBS. Kiest de toon per lezer en doel (klanten, kandidaten, collega's, netwerk) en kanaal (LinkedIn, e-mail, document, slides, advertenties). |
| [`icm-architect`](skills/icm-architect/SKILL.md) | Ontwerpt een proces, idee of kennisbank als ICM-werkplek, waarin de mappenstructuur de agent-architectuur is; of herstructureert een bestaande map of repo. Gemaakt door [Jake Van Clief](https://github.com/RinDig/icm-architect) (MIT), overgenomen met bronvermelding, zie [`SOURCES.md`](SOURCES.md). |

De skills verwijzen naar elkaar: `ibs-huisstijl` haalt de toon uit `ibs-schrijfstijl` en foto's uit
`ibs-stockbeeld`, en `ibs-stockbeeld` laat het beeld maken door `image-generator`. Elke skill werkt ook los.

Voorbeeld van de huisstijl: open [`preview/index.html`](preview/index.html) in je browser.

## Installeren

**Kopieer de link van deze repo, plak hem in je AI en vraag om de plugin te installeren:**
`https://github.com/Isatis-Business-Solutions/IBS-skill-lib`

Dezelfde link werkt overal als plugin-marketplace (geen release of zip nodig):

| Waar | Hoe |
|---|---|
| **Claude-app** (chat, Cowork, desktop) | Zet code-uitvoering aan (Instellingen → Capabilities). Daarna **Plugins → Add → Add marketplace**, plak de link en voeg `ibs-skills` toe. |
| **Claude Code** | `/plugin marketplace add Isatis-Business-Solutions/IBS-skill-lib`, daarna `/plugin install ibs-skills@ibs` |
| **Codex** (CLI, app, IDE) | `codex plugin marketplace add Isatis-Business-Solutions/IBS-skill-lib`, daarna `codex plugin add ibs-skills@ibs` |
| **Cursor, OpenCode en andere agents** | `npx skills@latest add Isatis-Business-Solutions/IBS-skill-lib` (een aanpasbare kopie in je project) |

De gewone ChatGPT-chat kan (nog) geen skills van een link installeren; gebruik daar Codex, dat bij elk
ChatGPT-account zit.

## AI-coding: welke skills gebruiken we

De marketplace `ibs` bevat naast `ibs-skills` ook de bibliotheken voor AI-coding die we aanraden. Die komen
rechtstreeks uit de repo van de makers, dus ze zijn altijd actueel.

| Plugin | Van | Wat |
|---|---|---|
| **`mattpocock-skills`** (IBS-standaard) | [Matt Pocock](https://github.com/mattpocock/skills) | Skills voor echt engineeringwerk en productiviteit: `grilling`, `teach`, `to-spec`, `to-tickets`, `tdd`, `code-review`, `domain-modeling` en meer. Begin hier. |
| `pstack` | [Lauren Tan (poteto)](https://github.com/cursor/plugins/tree/main/pstack) | Strenge engineering-workflows (`poteto-mode`, verificatie, review). Een alternatief om van te lenen. |
| `claudex-loop` (**Council**) | [Chase AI](https://github.com/chaseai-yt/council) | Laat Claude, Codex en Gemini met elkaar overleggen: een second opinion, een discussie, werk uitbesteden of een onafhankelijke review. `claudex-loop` is de oude naam; je gebruikt `/claudex-loop:council`. |

Installeren gaat net als hierboven, bijvoorbeeld `/plugin install mattpocock-skills@ibs` of
`codex plugin add mattpocock-skills@ibs`.

**Council** heeft Python 3.10+ nodig en gebruikt de AI-tools waarop je zelf bent ingelogd (Claude Code, Codex, of Gemini via
Antigravity); met twee of meer heb je er het meest aan. Vraag bijvoorbeeld: "vraag Codex om een second opinion op dit plan".
De andere AI kan je project lezen, dus gebruik het bij klantwerk alleen met tools die daarvoor zijn goedgekeurd.

Ook goed om van te lenen: [Spec Kit](https://github.com/github/spec-kit) van GitHub, voor spec-driven
development (een eigen CLI, geen plugin).

## Gebruiken

Vraag gewoon om iets "in IBS-stijl", bijvoorbeeld:
- "Maak een Word-offerte in IBS-huisstijl."
- "Zet deze cijfers in een Excel met de IBS-look."
- "Bouw een HTML-presentatie voor de klantdag, IBS-stijl."
- "Geef deze React-app de IBS-huisstijl."

## Bijdragen

Zie [`CLAUDE.md`](CLAUDE.md): hoe een skill is opgebouwd, conventies, en hoe je een nieuwe versie uitbrengt.

---

## English

Skills for AI assistants used at **IBS – Isatis Business Solutions**.

Copy the repo link, paste it into your AI and ask it to install the plugin. The same link works as a plugin
marketplace everywhere:

- **Claude app:** Plugins → Add → Add marketplace, paste the link, add `ibs-skills` (code execution must be on).
- **Claude Code:** `/plugin marketplace add Isatis-Business-Solutions/IBS-skill-lib`, then `/plugin install ibs-skills@ibs`
- **Codex:** `codex plugin marketplace add Isatis-Business-Solutions/IBS-skill-lib`, then `codex plugin add ibs-skills@ibs`
- **Other agents:** `npx skills@latest add Isatis-Business-Solutions/IBS-skill-lib`

The `ibs` marketplace also lists the AI-coding libraries we recommend: `mattpocock-skills` (the IBS default),
`pstack` by Lauren Tan and Council by Chase AI (`claudex-loop`), installed straight from their makers' repositories. See also
[Spec Kit](https://github.com/github/spec-kit). `icm-architect` is by Jake Van Clief (MIT), see `SOURCES.md`.

Then ask for anything "in IBS style": software, web pages, HTML slides, e-mails, Word, PowerPoint, PDF or
Excel, or for any text in the IBS tone of voice (LinkedIn posts, vacancies, propositions, internal updates).
`ibs-stockbeeld` sets the look of photos and mood images; `image-generator` generates images with your own ChatGPT subscription via the Codex CLI.

License: MIT for text and code. The IBS name and logo: see [`BRAND.md`](BRAND.md). Poppins: SIL OFL 1.1.
