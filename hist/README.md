# Historical borders

The files `<year>.json` and `names.json` in this folder are derived from **historical-basemaps** by André Ourednik
(https://github.com/aourednik/historical-basemaps), built with `node tools/build-hist.mjs`.

They are distributed under the **GNU General Public License, version 3** (https://www.gnu.org/licenses/gpl-3.0.html),
the licence of their source - not under the Apache licence of the GenealoMap program, which only reads them as data.
If you redistribute them, keep this notice. The folder is optional: without it GenealoMap shows current borders.

The sub-folder `regions/` is different; it is built with `node tools/build-regions.mjs`:

- `<CC>.json` and `index.json`: today's subdivisions by country, from **Natural Earth** 1:10m first-level subdivisions
  (https://www.naturalearthdata.com), in the **public domain**.
- `hist.json` (Europe), `hist-am.json` (Americas and Caribbean), `hist-af.json` (Africa), `hist-as.json` (Asia and Middle East) and
  `hist-oc.json` (Pacific): the dated historical regions listed in `tools/hist-regions.txt`, under **Creative Commons Attribution 4.0**. Their outlines,
  simplified for the map, come from:
  - **HistoGIS**, Austrian Centre for Digital Humanities, Austrian Academy of Sciences (https://histogis.acdh.oeaw.ac.at, data at
    https://github.com/acdh-oeaw/histogis-data, DOI 10.5281/zenodo.2615387), CC BY 4.0: Imperial Circles, German states, provinces of
    Prussia, districts of Bavaria, crown lands of Austria, Kingdom of Poland, Italian states, Luxembourg before 1839. HistoGIS closes
    the German states in 1867 or 1870; they are shown until 1918 because their outline did not change inside the Empire.
  - **Carta Administrativa Oficial de Portugal** (CAOP 2025), Direção-Geral do Território, CC BY 4.0, as simplified in
    https://github.com/bernardopaulino/portugal-agora: provinces of Portugal of 1936, put together from their municipalities by
    `tools/build-units.py`.
  - **Cliopatria**, Seshat Global History Databank (https://github.com/Seshat-Global-History-Databank/cliopatria,
    DOI 10.5281/zenodo.13363121), CC BY 4.0: kingdoms, states and colonies outside Europe whose limits were not those of today.
    Changes made by `tools/build-polities.py`: outlines cut to the land of Natural Earth and brought to its coast, periods that differ by
    less than a tenth or last less than three years joined, outlines simplified. The result is `tools/hist-polities.geojson`. These
    outlines are approximate and the page draws them dashed.
  - Natural Earth again, for the regions that were exactly a union of today's subdivisions (Alsace-Lorraine, regions of Spain, British
    counties and regions of 1974-1998, Swiss and Italian cases, Brabant, the Saar; outside Europe, islands, and colonies and states that
    had the limits of today).

The years, names and owners in `tools/hist-regions.txt` were written for GenealoMap. Changes of hands of less than three years and the
occupations of the world wars are left out.

The source describes itself as work in progress: outlines are approximate and meant for reading a map at the scale
of a country or a continent, not as evidence of where a border ran.
