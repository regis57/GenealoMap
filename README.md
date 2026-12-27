# GenealoMap

**A family tree played on a map, year by year, inside the borders of the time.** Open a GEDCOM file or a spreadsheet, press play, and watch who lived where from the oldest ancestor to today - or backwards.

Everything runs in the browser. The family file is never uploaded.

> Test phase. Live copy: https://regis57.github.io/GenealoMap/

## What it does

- **Playback pauses when you open a person or a place**, so you can read; leaving the selection (name at the top, Esc, or a second click on the box in the tree) does not stop it. Space plays and pauses.
- **Timeline with a play button**: past to present or present to past, at 2 to 40 years per second, with a histogram of people alive. The ‹ and › buttons move one year at a time (hold them to go on), and a click on the histogram goes straight to that year.
- **Map of the world**: each place shows who lives there that year; the camera can follow the family as it moves.
- **Borders of the time**: from the year 800 to today the map shows the states as they were, at 30 reference dates (800, 900, 1000, 1100, 1200, 1279, 1300, 1400, 1492, 1500, 1530, ... 1815, 1878, 1880, ... 1914, 1920, 1938, 1945, 1994, 2010). Outlines are approximate and say so: the reference date is shown with "≈", uncertain borders are dashed. The usual names of some 400 former states (Carolingian Empire, Holy Roman Empire, Kievan Rus, Austria-Hungary, Two Sicilies, ...) are shown in the interface language; names of peoples stay as the source writes them. Can be switched off.
- **Regions**: zoomed in, the map shows today's first-level subdivisions (départements, provinces, Länder, states...), marked "current regions" under the year. In violet, the regions of the time replace them where they are known, each for its own years and with its dates: the Imperial Circles (1512-1792); the German states, the provinces of Prussia and the districts of Bavaria (1815-1918, so Silesia, Posen, Pomerania and East Prussia too); the Grand Duchy of Luxembourg before 1839 and Brabant before its division; the Kingdom of Poland, Kraków and Galicia; the crown lands of Austria, Bohemia, Moravia and Dalmatia included; the Italian states before unification; Neuchâtel, the Valais republic, the Italian bailiwicks and undivided Appenzell in Switzerland; Ireland within the United Kingdom and the British counties and regions of 1974-1998; the regions of Spain (1851-1978) and the provinces of Portugal (1936-1976); Alsace-Lorraine (1871-1918) and the Saar (1947-1956).
- **Regions in the rest of the world** (about 890 dated outlines): every island of the Caribbean with each change of owner; New France, then the independent states of the Americas, Texas, the Confederate States, Virginia and North Carolina before their division and the territories of the American West (the viceroyalties of Spain and Portugal are already on the maps of borders above); the kingdoms and empires of Africa from about 1500 (Songhai, Sokoto, Ashanti, Ethiopia, Merina, ...), then its colonies and mandates under the names they bore; the states of India, Ceylon and the French and Portuguese posts, Burma, Siam, the Vietnamese and Lao kingdoms, the sultanates of Malaya and Indonesia and the colonies that followed; Persia, Oman, the states of Arabia, Syria and Lebanon under mandate; Hawaii, Tahiti, Tonga and the possessions of the Pacific. A colony carries the name of its power in brackets and its colour: "Upper Volta (France)". A dashed violet outline is approximate. Each part of the world is loaded only when it is on screen.
- **Tree view**: one button swaps the map for a chart, vertical or horizontal. *Whole family*, the default, shows every line from its oldest known ancestors, all generations, whatever the year: people not alive in the year shown are only faded, so the timeline plays on the tree too. *Ancestors*, *descendants*, *hourglass* (ancestors above, descendants below - or right and left) and *fan chart* (ancestors in rings, father's side on the left, up to 8 generations) are drawn around the chosen person, or the reference person, 3 to 16 generations; on a very large tree whole generations are left out rather than a branch cut at random. Pressing the same button again goes back to the whole family. Tick *Contemporaries of the year* to keep, in any chart, only the people alive in the year shown, with the dead who link them, faded; the chart then changes as the timeline plays. Click a box to choose that person (their sheet opens and the centred charts move to them); click it again to let them go. A strip above the centred charts moves with one click: up to the parents from a descendants chart, down to the children from an ancestors chart, sideways to a spouse. With no reference and nobody chosen, the four centred charts are greyed and a note says why. Each box carries the title relative to the reference person and the colour in use. *Print* prints the chart alone, landscape, reduced to the page width. On a phone or a narrow window the tree takes all the height below the timeline and opens on the oldest ancestor; the chart tools form one row that scrolls sideways.
- **Routes**: select a person and the map draws where they went, stop by stop with the years - or the route of their paternal or maternal line from the oldest known ancestor. The same route is listed as text.
- **Lines in colour**: colour people by kinship, by paternal and maternal line of the reference person, or by who bears their surname - on the map, in the lists and as curves on the timeline.
- **Reference person**: choose anyone, or none: the "Reference" label at the top removes the reference person with one click (kinship titles and kinship colours go away, playback is not interrupted) and puts it back with another; the link "remove the reference" on its own sheet does the same, and Esc leaves the person or place you opened. Without a reference, the tree shows everyone alive in the year; every other person gets a title relative to them (grandmother, great-uncle, first cousin once removed, uncle by marriage, ...), their Sosa/Ahnentafel number, and the nearest common ancestor. Titles can be renamed by hand.
- **Living relatives for any person and year**, with their ages: spouse, parents, children, siblings, grandparents, uncles and aunts, nephews and nieces, cousins.
- **Proofs and links**: every web address the file holds (online profile on Filae, Geneanet or another site, scans, sources, media) is one click away from its person and event, whether it is written under the person or in a shared note, source or media record.
- **Nine languages**, interface, kinship vocabulary, countries and former states: French, English, German, Italian, Spanish, Portuguese, Dutch, Luxembourgish, Haitian Creole. More can be added.
- **Share an image or a video**: the *Share* button on the timeline opens a small studio with a live preview. *Image*: the year shown, one person's life with their route, or the tree on screen (boxes or fan). *Video* of 15, 30 or 60 seconds: the whole timeline, from the year shown, or one person's life from birth to death. Four shapes: vertical 9:16 (stories, Reels, TikTok, Shorts, WhatsApp status), square, landscape 16:9, or like the screen. The framing follows the family or keeps your view; a title and the births, marriages and deaths of the time can be added, each with its year. Then *Share* opens the device's own menu, where you pick the network or the person; *Download* and *Copy* work everywhere. Everything is made in the browser. People presumed living are left out by default (a tick box), and the picture says so.
- **Easy to find your way back**: the browser's Back button returns to the person, place or view you were looking at, the search box answers to the arrow keys and Enter, and the settings close with Esc, their Close button or a click outside.
- **From a small phone to a large screen**: on a phone the header takes two short lines, and the handle between the map and the panel gives the room to one or the other (drag it, or tap it for the whole map). A person you choose is never left behind the year card.
- **Keyboard and screen readers**: the map can be moved, zoomed and browsed place by place from the keyboard, and a text version lists what the animation shows.
- **Light or dark**: follows the device, or choose in the settings.
- **Works offline, installs like an app**: after a first visit the page and its maps are kept in the browser and open without a connection; Chrome, Edge and Android offer to install it (Settings > Offline > Install the app), iPhone and iPad through Share > Add to Home Screen. Your tree is never part of that copy.
- **Hamlets, vanished villages and old names**: a finer gazetteer for 46 countries, with old and revolutionary-era names, names in Cyrillic, Chinese, Japanese and Haitian Creole, and a loose match for old spellings, fetched country by country only when a tree needs it.
- **Large trees**: playback stays smooth with tens of thousands of people (measured on fictional trees of 20,000 to 60,000 people). On such trees the year view lists a few people per place, with the rest one click away, and kinship titles appear when playback pauses.
- **Works from the file alone**: tested on a tree of 12 generations and about 400 people.

## Use it

1. Export your tree as **GEDCOM** (`.ged`, or the GEDCOM 7 package `.gdz`) from your genealogy software or website (Filae, Geneanet, Ancestry, MyHeritage, Heredis, Gramps, ...). Gramps files (`.gramps`, `.gpkg`, Gramps XML) and GeneWeb files (`.gw`) are also read directly.
2. Open the page and click **Open a file** (or drop the file on the page).
3. Pick a reference person with the search box, then press play.

No GEDCOM? Fill the spreadsheet template [`template.csv`](template.csv) and open it as CSV, or directly as an Excel (`.xlsx`) or LibreOffice (`.ods`) file. The formats are described in [FORMAT.md](FORMAT.md).

## Put it on your own website

Copy three files into any folder of any web host - no database, no PHP, no build step:

```
index.html    the whole application
world.json    country outlines
gaz.json      world gazetteer used to locate places without coordinates
```

Some files are optional; the page works without them and loads from them only what a tree needs:

```
sw.js         offline copy: keeps the page and its maps in the browser so it opens without a connection
app/          manifest and icons, so the page can be installed like an app on a phone or computer
hist/         borders of the time, one file per reference date, and names.json (GPL-3.0 data); hist/regions/: today's subdivisions (Natural Earth, public domain) and dated historical regions (HistoGIS, Cliopatria and others, CC BY 4.0); see hist/README.md
gaz/          finer gazetteer by country: hamlets and vanished villages (see below)
```

Then link to that folder, or embed it in a page:

```html
<iframe src="/genealomap/" title="GenealoMap" style="width:100%;height:85vh;border:0" loading="lazy"></iframe>
```

The page address can set how an embedded copy starts - after `?` or, to keep it out of the server's logs, after `#`:

| Option | Effect |
|---|---|
| `lang=fr` | interface language (`fr`, `en`, `de`, `it`, `es`, `pt`, `nl`, `lb`, `ht`) |
| `ref=I12` | reference person: the identifier in the file (without `@`) or the full name |
| `year=1900` | starting year |
| `theme=dark` | `light` or `dark` instead of the device setting |
| `hist=0` | current borders only |
| `play=1` | start playing at once |
| `view=tree` | open on the tree view instead of the map |
| `file=tree.ged` | show a tree you publish: a file placed in the same folder as the page (see below) |
| `living=1` | with `file`: also show people presumed living |

Example: `/genealomap/#lang=de&year=1870&theme=dark`. Without `file`, the tree shown is the one the visitor opened (or the fictional example).

### Publish your own tree

Put your file (`.ged`, `.gdz`, `.csv`, `.xlsx` or `.ods`) in the same folder as `index.html` and name it in the address:

```
https://your-site.example/genealomap/?file=tree.ged&ref=I12&lang=fr
```

Visitors then see your tree instead of the fictional example. People presumed living (no death recorded, born less than 100 years ago or without any date) are not shown: not on the map, not in lists, searches or titles. Add `living=1` only if everyone concerned agrees.

Two things to know. The file itself can be downloaded by anyone who knows its name, whatever the page displays: **export it without living people** from your genealogy program before publishing. And only a file in that folder can be named - a name with a `/` or an address is ignored. The published file is not stored in the visitor's browser, and a visitor can still open their own file.

If you change the script, run `node tools/check.mjs --fix` so the security policy accepts it, then `node tools/test.mjs` and `node tools/browser-test.mjs` (needs Playwright and Chromium).

### Finer gazetteer

`gaz.json` knows towns above about 1,000 inhabitants. Hamlets, small villages and places that no longer exist are in one file per country in `gaz/`. 46 countries are provided (62 MB in all, 0.03 to 11 MB each, smaller once compressed by the server):

- Europe: Austria, Belarus, Belgium, Croatia, Czechia, Denmark, Estonia, Finland, France, Germany, Greece, Hungary, Ireland, Italy, Latvia, Lithuania, Luxembourg, the Netherlands, Norway, Poland, Portugal, Romania, Russia, Slovakia, Slovenia, Spain, Sweden, Switzerland, Ukraine, the United Kingdom;
- countries of emigration: Argentina, Australia, Brazil, Canada, Chile, Mexico, New Zealand, South Africa, the United States, Uruguay;
- the Caribbean: Haiti, with its names in Creole ("Jakmèl, Ayiti", "Okap", "Pòtoprens");
- North Africa: Algeria, Morocco, Tunisia;
- Asia: China, Japan.

Each place carries its **old names** when GeoNames knows them: names in the languages of old records (German, Latin, Occitan, Breton, Alsatian, ...), names flagged historic, and the names French communes bore in 1793-1794 ("Yèvre-la-Patriote" for Yèvre-le-Châtel); big towns get their old names too ("Diedenhofen" for Thionville). A place still not found is tried with a loose spelling - doubled letters, y/i, ph/f, silent final letters ("Mallroy" for Malroy, "Mets" for Metz) - inside its country only and near the other places of the same region; such a match is always flagged "approximate".

For Russia, Ukraine, China and Japan the names are also kept in their own writing: "Мценск, Россия", "Львів, Україна", "青岛, 中国" and "平泉, 日本" are found like "Mtsensk, Russia". Russian spelling from before 1918 (ѣ, і, final ъ) is read as a loose spelling. China is the exception to "every hamlet": GeoNames lists 900,000 places there, too many for a browser, so the file holds the 17,000 that are the seat of a township or more, are abandoned or historical, or are otherwise noted. A Chinese village that is missing is placed at its town and flagged "approximate".

To add or refresh a country from GeoNames:

```
node tools/build-gaz.mjs KZ GE
```

This writes `gaz/KZ.json`, ... and updates `gaz/index.json`. A visitor's browser fetches a country file only when the tree has places in that country that the main gazetteer could not find. When several hamlets share a name and nothing in the tree tells them apart, the position stays flagged "approximate".

`index.html` contains `<meta name="robots" content="noindex,nofollow">` on purpose: the author's copies are not meant to be listed by search engines. Remove that line in your own copy if you want it listed.

## Privacy

The file is read locally and kept only in the visitor's browser; the page blocks its own network access to anything but its folder. Details, including what is only relatively private (local storage, optional OpenStreetMap tiles, links you click): [PRIVACY.md](PRIVACY.md).

## How kinship titles are computed

For two people, the program finds their nearest common ancestor and counts the generations on each side. Blood comes first: two people who share grandparents are first cousins whether or not they are married to each other; a marriage is added to the blood relationship ("wife (also first cousin)"), it never replaces or creates one. Relatives of unequal generation are named explicitly: in English with *once/twice removed*, in German and Luxembourgish with *Onkel/Neffe 2. Grades* (*Monni/Neveu 2. Grads*), in French, Italian, Spanish, Portuguese and Dutch by naming the path ("cousin germain du père", "figlia di una cugina di primo grado", "primo hermano de la madre", "zoon van een volle nicht").

Adoption is read from the file and always said: "adoptive father", "adopted daughter", "adoptive brother", then "grandfather (by adoption)", "first cousin (by adoption)". When the birth parents are known too, both couples are shown and the Sosa numbers follow the birth parents; a relative who adopts has both titles ("adoptive father (also uncle)"). In the tree, the link is dashed.

Relatives by marriage are named through the blood relative who links them: the wife of a great-grandson is "wife of Jean (great-grandson)", her father is "father-in-law of Jean (great-grandson)", her grandmother "grandmother of Marie (wife of Jean (great-grandson))". The shortest such path is kept. "No known relationship" is shown only when the file holds no path of that kind.

Where a language has one word for two relationships, the title says which: Dutch *neef* is shown as "neef (oomzegger)" for a nephew and "volle neef" for a first cousin; Italian *nipote* as "nipote (di nonno)" or "nipote (di zio)". Haitian Creole names the shared parent of half-siblings, as its speakers do: "frè menm papa", "sè menm manman".

## Add a language

In `index.html`, two objects hold everything: `L` (interface texts) and `KIN` (kinship vocabulary). Copy the `en` entry of each under a new code, translate it, and add the language to `LANGS`. Names of former states are in `tools/hist-names.txt`, one line per name with a column per language: add a column, then run `node tools/build-hist.mjs --names`; the regions of the time are in `tools/hist-regions.txt`, in the same way (`tools/build-regions.mjs`). When browsers do not know the names of countries in that language, add them as `CC_HT` does for Haitian Creole.

Haitian Creole (`ht`) follows the official spelling. Its words were checked against dictionaries and published translations, the names of countries against iso-codes and GeoNames. In the names of former states and regions, the common words (wayòm, anpi, pwovens...) and the well-known names are in Creole; a name with no Creole form found in a source keeps its French form rather than an invented one.

## Help

Something does not work? Start with [Use it](#use-it) and [FORMAT.md](FORMAT.md), then try *Load the fictional example*: a problem that shows there too is much quicker to find. Still stuck: [ask for help](https://github.com/regis57/GenealoMap/issues/new/choose). The issues are public: never attach a real family file, and name no living person.

## Security

Design rules, the automatic check run on every change, and how to report a problem: [SECURITY.md](SECURITY.md).

## Support

If GenealoMap is useful to you: [buy me a beer](https://buymeacoffee.com/regis57). The same link is in the settings panel.

## Licence and credit

[Apache License 2.0](LICENSE). You may use, modify and redistribute GenealoMap, including commercially, provided you keep the licence and the [NOTICE](NOTICE) file and say where it comes from, for example:

> Based on GenealoMap by Regis Hennequin - https://github.com/regis57/GenealoMap

Data: Natural Earth (public domain), GeoNames (CC BY 4.0), optional tiles © OpenStreetMap contributors. The historical borders in `hist/` come from [historical-basemaps](https://github.com/aourednik/historical-basemaps) by André Ourednik and stay under their own licence, GPL-3.0; they are data read by the program, and the folder can be left out. The historical regions come from [HistoGIS](https://histogis.acdh.oeaw.ac.at/) (Austrian Academy of Sciences, CC BY 4.0), the Carta Administrativa Oficial de Portugal (DGT, CC BY 4.0), [Cliopatria](https://github.com/Seshat-Global-History-Databank/cliopatria) (Seshat Global History Databank, CC BY 4.0) and unions of Natural Earth subdivisions; details in [hist/README.md](hist/README.md).

## Roadmap

Ideas under consideration, in no promised order. Suggestions are welcome in the issues.

Done in November 2026: borders of the time, Spanish / Portuguese / Dutch / Luxembourgish, finer gazetteer by country, shareable image and video, page address options, GEDCOM 7 packages and spreadsheets, keyboard access and text version, light/dark choice, routes of people and lines, colours by line or surname, publishing one's own tree, automatic tests of kinship titles, tree view, smooth playback of large trees, browser tests on every change, hourglass and fan charts, printing, Gramps and GeneWeb files, offline use and installation, finer gazetteer for 42 countries with old names and spellings, 30 border dates from the year 800, regions and Alsace-Lorraine, whole-family tree with *contemporaries of the year* as a tick box and a second click to let a person go.

Done in December 2026: every link of the GEDCOM file, including shared notes, sources and media; finer gazetteer for Russia, China and Japan, and names in their own writing for Ukraine too; historical regions of Germany, Luxembourg, Belgium, Poland, Italy, Switzerland, Austria, the United Kingdom, Spain and Portugal, then of the Americas, the Caribbean, Africa, the Middle East, South and Southeast Asia and the Pacific; a studio to share an image or a video of the timeline, a life or the tree through the device's share menu; Haitian Creole, with the towns of Haiti.

Next:

- **Review of the newer languages** by native speakers, Haitian Creole and Luxembourgish first.
- **Historical regions**: still missing for want of an open and dated source - the counties of England, Wales, Scotland and Ireland before 1974, the Swiss cantons before 1798 and Bern with the Jura (1815-1978), Germany and Poland between the wars; the United States before 1854 and the territories that were not made of today's States (the outlines of the Newberry Library's *Atlas of Historical County Boundaries* would do, but its site refuses automated downloads), the provinces of Canada before 1912, most provinces of Brazil (outlines of 1872-1991 exist at IBGE, whose licence for them is unclear), the départements of Algeria, the provinces of British India, Palestine and Transjordan. An outline is added by one line in `tools/hist-regions.txt`; it needs a source with a licence that allows reuse, or it must be an exact union of today's subdivisions.
- **Names of smaller former states** in the other languages (`tools/hist-names.txt`).
- **Smaller places**: more countries when trees need them.
