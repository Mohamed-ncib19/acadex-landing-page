Fonts served by the site itself
===============================

Headings, French and English: Bricolage Grotesque
  bricolage-grotesque-latin.woff2, bricolage-grotesque-latin-ext.woff2
  Variable, weights 200-800; Latin and Latin Extended subsets.
  Copyright 2022 The Bricolage Grotesque Project Authors
  (https://github.com/ateliertriay/bricolage)

Text, French and English: Geist
  geist-latin.woff2, geist-latin-ext.woff2
  Variable, weights 100-900; Latin and Latin Extended subsets.
  Copyright 2024 The Geist Project Authors (https://github.com/vercel/geist-font)

Headings and text, Arabic: Alexandria
  alexandria-arabic.woff2
  Variable, weights 100-900; Arabic subset.
  Copyright 2022 The Alexandria Project Authors
  (https://github.com/Mohamed-Gaber/Alexandria)

All three are licensed under the SIL Open Font License, Version 1.1:
https://openfontlicense.org/open-font-license-official-text/

The files are the subsets Fontsource publishes, unmodified, downloaded from
https://cdn.jsdelivr.net/fontsource/fonts/ (bricolage-grotesque:vf,
geist:vf, alexandria:vf). Each subset is declared with
its own unicode-range in assets/site.css, so a page only fetches the files its
text needs (the latin-ext files only for a letter outside Latin-1).

A file is never replaced under the same name: the host caches this folder for
a year. A new version of a font gets a new file name.
