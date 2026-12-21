# Snippet Folders

Raycast-laajennus (macOS) hierarkkisille snippeteille. Snippetit ovat tavallisia tiedostoja kansioissa, ja viimeksi avattu kansio muistetaan.

## Asennus

Vaatii Raycastin ja Node.js:n.

```sh
git clone https://github.com/salleq/raycast-snippet-folders.git
cd raycast-snippet-folders
npm install
npm run dev
```

`npm run dev` lisää laajennuksen Raycastiin kehitystilassa. Avaa komento **Browse Snippets**.

## Snippettien sijainti

Oletuksena `~/Snippets` (luodaan tarvittaessa). Polun voi vaihtaa laajennuksen asetuksista.

- Uudet snippetit tallentuvat `.txt`-tiedostoina.
- `.html`-snippetit liitetään muotoiltuina. Esikatselu on likimääräinen.
- Pisteellä alkavia tiedostoja ei näytetä.

## Pikanäppäimet

| Näppäin | Toiminto |
| --- | --- |
| `↵` | Avaa kansio / liitä snippet |
| `⌘C` | Kopioi leikepöydälle |
| `⌘E` | Muokkaa tiedostoa |
| `⌘N` | Uusi snippet |
| `⌘⇧N` | Uusi kansio |
| `⌘F` | Hae kaikista kansioista / vain nykyisestä |
| `⌘←` | Ylös kansio |
| `⌘⇧M` | Siirrä kansioon |
| `⌃X` | Poista (roskakoriin) |

## Paikanvaraajat

| Paikanvaraaja | Korvautuu |
| --- | --- |
| `{clipboard}` | Leikepöydän teksti |
| `{date}` | Päivämäärä, esim. 24.12.2026 |
| `{isodate}` | Päivämäärä, esim. 2026-12-24 |
| `{time}` | Kellonaika, esim. 14:05 |
| `{datetime}` | Päivämäärä ja kellonaika |
| `{day}` | Viikonpäivä suomeksi |
| `{uuid}` | Satunnainen UUID |

## Lisenssi

[MIT](LICENSE)
