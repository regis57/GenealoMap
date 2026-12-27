# Input formats

GenealoMap reads one file, in the browser. Three families of formats are accepted: GEDCOM, the files of Gramps and GeneWeb, and a table of people.

## 1. GEDCOM (recommended)

GEDCOM (`.ged`) is the exchange format every genealogy program and website can export: Filae, Geneanet, Ancestry, MyHeritage, FamilySearch, Heredis, Gramps, Family Tree Maker and others. Look for "Export" or "Download GEDCOM" in your tool. Versions 5.5, 5.5.1 and 7.0 are read; UTF-8 is preferred; UTF-16 ("UNICODE"), ANSI/Windows-1252, Macintosh and ANSEL are detected, from the text itself when the header is wrong. A GEDCOM 7 package (`.gdz`, a zip archive holding `gedcom.ged` and media) is opened directly: only the GEDCOM inside is read, the media are ignored.

What is used:

| GEDCOM | Used for |
|---|---|
| `INDI` with `NAME`, `SEX` | people |
| `FAM` with `HUSB`, `WIFE`, `CHIL` (and `FAMC`/`FAMS`) | relationships, kinship titles; two `HUSB` or two `WIFE` are a couple |
| `PEDI` under `FAMC`, `ADOP` with `FAMC` (and `HUSB`, `WIFE` or `BOTH`), `_FREL` / `_MREL` under `CHIL`, `_FIL ADOPTED_CHILD` | adoption, by both parents or by one of them (the husband of the mother, for example): "adoptive father", "adopted daughter", "adoptive brother", and "grandfather (by adoption)" further away. A blood relationship always keeps its own name; a relative who adopts has both. Adoptive parents get a Sosa number only when no birth parent is known |
| `step` or `foster` in `PEDI`, `_FREL`, `_MREL` | when another family is known too, no parent: the partner of a parent is a step-parent |
| `DEAT Y`, or `DEAT`, `BURI`, `CREM` alone | the person is dead, even without a date: not presumed living |
| any event with `DATE` and/or `PLAC` (`BIRT`, `BAPM`, `DEAT`, `BURI`, `RESI`, `OCCU`, `CENS`, `EMIG`, `IMMI`, `MARR`, ...) | where each person is in a given year |
| `PLAC` + `MAP` / `LATI` / `LONG` | exact position (best result) |
| `NOTE`, `SOUR` | shown under each event; any `http(s)` address becomes a link. Shared records (`@N1@`, `@S1@`) are followed: a note is shown by its text, a source by its title and page |
| `WWW` (or `_URL`, `_LINK`) under `INDI` | the first one is the "online profile" link of that person, the others are listed with their proofs; `www.example.org/...` without `https://` is accepted |
| `OBJE` with a web address in `FILE` | link to the picture or scan (files on your disk are not read) |

Dates: `14 MAR 1968`, `MAR 1968`, `1968`, `ABT 1802`, `BEF 1850`, `AFT 1850`, `BET 1800 AND 1810`. French, German, Spanish, Dutch and Portuguese month abbreviations are tolerated. Dates of the French republican calendar (`@#DFRENCH R@ 18 BRUM 8`) are converted to the day; a Hebrew date gives its year, marked "≈". Dates before our era are not used.

Places without coordinates are looked up in the bundled gazetteer (towns above about 1,000 inhabitants, worldwide). Write them from the most local to the widest level, ending with the country: `Florac, Lozère, France`. If the copy you use has the finer gazetteer for the country (folder `gaz/`), hamlets, vanished villages and old names of places (including the names of 1793-1794 in France, and names in Cyrillic, Chinese or Japanese for Russia, Ukraine, China and Japan) are looked up there next; then a loose spelling is tried inside the country (doubled letters, y/i, silent final letters), always flagged "approximate". A region named alone (`Lozère, France`) is placed among its own places of your file, and a name shared by several places without anything to tell them apart is flagged "approximate" too. Villages still missing are placed near neighbouring places and flagged "approximate"; you can place them by hand (Settings > Places and coordinates) and copy the resulting `MAP` lines back into your file.

Numbered proofs: a note containing `Proof 12 : https://...` (also `Preuve`, `Beleg`, `Prova`, `Prueba`, `Bewijs`, `Beweis`) defines proof 12; any event note mentioning `proof 12` then links to it.

## 2. Table of people (Excel, LibreOffice, Google Sheets, CSV)

For people who keep their family in a spreadsheet. One row per person, first row = column names. See [`template.csv`](template.csv).

The table can be opened as:

- an Excel workbook (`.xlsx`) or an OpenDocument spreadsheet (`.ods`): the first sheet is read; cells formatted as dates are understood, and a plain number such as `1968` is a year;
- a CSV file saved as "CSV UTF-8": comma, semicolon or tab separators are detected.

Older `.xls` files are not read: save them as `.xlsx`.

| Column | Required | Content |
|---|---|---|
| `id` | yes | any unique code for the person (`P1`, `42`, ...) |
| `given` | yes (or `surname`) | given names |
| `surname` | | family name |
| `sex` | | `M` or `F` |
| `birth_date`, `death_date` | | `1968-03-14`, `1968-03`, `1968`, `14/03/1968`; prefix `~` (about), `<` (before), `>` (after), or the word in your language (`vers`, `about`, `um`, `circa`, `hacia`, `rond`, `cerca`, `anviwon`; `avant`, `before`, `vor`, `voor`, `antes`, `anvan`; `après`, `after`, `nach`, `na`, `después`, `depois`, `apre`) |
| `birth_place`, `death_place` | | `Town, Region, Country`, optionally followed by coordinates: `Florac, Lozère, France @44.326,3.594` |
| `father_id`, `mother_id` | | the `id` of each parent |
| `adoptive_father_id`, `adoptive_mother_id` | | the `id` of each adoptive parent, if any (in French `pere_adoptif_id`, `mere_adoptive_id`); not in the template, add the column when you need it |
| `spouse_ids` | | one or more `id`, separated by `\|` (an `id` may hold spaces) |
| `marriage_date`, `marriage_place` | | marriage with the first spouse listed |
| `residences` | | `year=place` pairs separated by `\|`: `1930=Marseille, France \| 1961=Montréal, Canada @45.508,-73.588` |
| `occupation` | | free text |
| `profile_url` | | address of the person's page on your genealogy site |
| `links` | | one or more `http(s)` addresses (scans, proofs), separated by spaces |
| `notes` | | free text |

French column names are also understood (`prenom`, `nom`, `sexe`, `pere_id`, `mere_id`, ...), and the usual words for given name, surname and sex in German, Italian, Spanish, Dutch and Portuguese. The table is converted to GEDCOM inside the browser; nothing is uploaded.

## 3. Gramps and GeneWeb

Both are converted to GEDCOM inside the browser, then read as above.

**Gramps**: use *Family Trees > Export > Gramps XML* (`.gramps`, compressed), or a *Gramps package* (`.gpkg`, which also holds media: only the tree inside is read), or an uncompressed Gramps XML file (`.xml`). Read: people (first name, main surname, gender), families, events where the person is the main participant (birth, death, baptism, burial, residence, occupation, census, emigration, marriage, divorce and the other usual ones; others become a plain event with their type), dates (exact, about, before, after, estimated or calculated, ranges and spans), places with their enclosing places (`Florac, Lozère, France`) and coordinates (decimal or degrees-minutes-seconds), notes and the first web address of each person. Dates kept in the French republican or Hebrew calendar are converted, and the relationship of a child to the father and to the mother (adopted, stepchild, foster) is read for each of them.

**GeneWeb**: the `.gw` file made by *gwu* or by the GeneWeb export. Read: `fam` lines (parents, marriage date and place, divorce), children between `beg` and `end`, birth, baptism, death and burial dates and places, occupations, `notes` blocks and the events of `pevt` / `fevt` blocks (residence, census, emigration, ...). Words joined by `_` are read with spaces. Dates `~` (about), `<` (before), `>` (after), `..` (between) are kept; dates of the French republican calendar are converted to the day. A manner of death (killed, murdered, executed, disappeared) counts as a death, `?` as "not known whether dead". Adoptive parents are read from the `rel` blocks (`- adop:`, `- adop fath :`, `- adop moth :`); the other relations (godparents, recognitions), sources and witnesses are not used.

A Word document or a link to a genealogy website cannot be read directly: a web page is not allowed to fetch another site on your behalf, and that restriction is what keeps your data on your device. Export a GEDCOM from the site, or fill the CSV template.
