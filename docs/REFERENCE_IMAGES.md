# Package reference photographs

## Catalog coverage

The release contains one Indian package photograph. It shows both faces of a Favipill 800 blister, marked favipiravir tablets 800 mg and manufactured by Optimus Pharma Private Limited. CHECK matches the brand, explicit strength and tablet form. A conflicting supplied maker, variant or packaging excludes the suggestion. A bare numeric name such as Dolo 650 never supplies a missing strength unit. Dolo 650 and Telma 40 currently return zero authorized candidates.

| Asset | Creator and source | Reuse and modification |
|---|---|---|
| `public/references/favipill-800.webp` | Biswarup Ganguly, Howrah, 15 May 2023. [Original file and licensing statement](https://commons.wikimedia.org/wiki/File:Favipill_800_-_Favipiravir_Tablets_800_mg_-_Howrah_2023-05-15_9871.jpg) | [Creative Commons Attribution 3.0 Unported](https://creativecommons.org/licenses/by/3.0/). The project resized the original to 422 × 680 and re-encoded it as WebP. Original SHA-1 is `68b4d8a270ee65259e16fea7238c61681746df43`. |

Commons identifies the photographer and license per file. The release shows credit, a source link and the license wherever it displays the reference. The photograph documents one historical package. The pharmacist compares it with the actual dispensed pack before selecting it. [Commons reuse guidance](https://commons.wikimedia.org/wiki/Commons:Reusing_content_outside_Wikimedia)

An Indian retailer's catalog and product listing alone do not grant permission to copy its images. Tata 1mg limits reuse in its terms. DailyMed retired the RxImage feed in 2021. Neither supplies the gallery in this release. A manufacturer can be added when a specific product image and redistribution terms are documented. [Tata 1mg terms](https://www.1mg.com/tnc/) · [DailyMed announcement](https://dailymed.nlm.nih.gov/dailymed-announcements-details.cfm?date=2021-09-15)

## Lookup, approval and persistence

Each edited identity triggers a debounced server catalog search. An eligible match queries Commons image metadata using the allowlisted file title and compares the digest with the reviewed original. The process caches the result for an hour. A changed or missing source entry suppresses new suggestions. During an outage the server can use its last trusted result and the bundled derivative. Unknown brands never leave the server. Users can continue with the numbered shape at every stage.

The callback receives the confirmed reference ID or an uploaded actual-package ID. The server independently checks the association before verification and publication. Photos remain optional. The wallet distinguishes a licensed reference from an actual-package photograph.

A user can select or capture JPEG, PNG or WebP, replace the selection or remove it. The browser resizes its preview. The server validates decoded image content, strips metadata, and stores a WebP of up to 32 KiB in SQLite or configured Turso. The whole photo table has a 16 MiB data budget. A successful upload belongs to the editor and review row until publication. Published bytes remain readable at their unguessable URL for the card’s seven-day lifetime. Unused temporary bytes expire with the draft. Browser storage and ephemeral host files are unnecessary for another device to read the image from the same deployment.
