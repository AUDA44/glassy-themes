# Composants tiers

## SunCalc

Les calculs de position du soleil et de la lune (fichier `glassy-kit/src/theme/sky-core.ts`, et la même source intégrée à `index.html`) sont adaptés de SunCalc : https://github.com/mourner/suncalc

```
Copyright (c) 2014, Vladimir Agafonkin
All rights reserved.

Redistribution and use in source and binary forms, with or without modification, are
permitted provided that the following conditions are met:

   1. Redistributions of source code must retain the above copyright notice, this list of
      conditions and the following disclaimer.

   2. Redistributions in binary form must reproduce the above copyright notice, this list
      of conditions and the following disclaimer in the documentation and/or other materials
      provided with the distribution.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND ANY
EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES OF
MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE
COPYRIGHT OWNER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL,
EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE
GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND
ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING
NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED
OF THE POSSIBILITY OF SUCH DAMAGE.
```

## Polices

Les polices sont hébergées dans le dossier `fonts/` (sous-ensemble latin, woff2, issues de Fontsource) : la démo n'envoie aucune requête à Google Fonts. Elles sont sous licence SIL Open Font License 1.1 ou Apache 2.0. Le détail par police est dans [fonts/LICENCES.md](fonts/LICENCES.md), et chaque sous-dossier contient le fichier LICENSE d'origine. Le kit React les installe via les paquets npm @fontsource.

## Données météo

Le thème Zénith interroge l'API d'Open-Meteo (https://open-meteo.com/). Les données sont sous licence CC BY 4.0 et l'API gratuite est réservée aux usages non commerciaux.
