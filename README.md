# Foto Rediger

Billedredigering til telefon og computer, leveret af din egen Home Assistant. Billederne bliver på enheden, også når AI-værktøjerne bruges.

- **Justér:** Løft (automatisk forbedring), lys, farver, detaljer, dybdelys, landskab, farvemix, kurve, sort-hvid, kant og korn
- **Himmel:** 10 egne himmelbilleder eller dit eget foto, med tilpasning af landskabets lys
- **Folk:** hud, ansigt, øjne, mund og form
- **Slør:** bag motivet eller efter afstand
- **Gør skarpt** (under Justér): måler, hvor uskarpt billedet er, og tegner kanter og detaljer op igen. Styrken kan ændres bagefter, og ansigter behandles for sig
- **Visk ud:** mal en streg over det, der skal væk. Appen finder selv resten af tingen, finder på, hvad der er bagved, og syr det sammen af ægte stykker af billedet, så fliser og blade bliver skarpe. I store huller væves fladens eget mønster (fuger, sten, græs) ind igen. Hentes første gang (ca. 67 MB)
- **Ét tryk:** 10 egne effekter (Julelys, Vinteraften, Byens lys, Solstrejf, Flot portræt m.fl.), der retter fladt lys og lægger stemning på. Vises på dit eget foto
- **Stemning:** 24 egne farvestemninger
- **Lys og glød:** varme lamper, glød om lyset, kølige skygger og dybere himmel
- **Beskær:** formater, drej, ret op og perspektiv

Originalen ændres aldrig. De seneste 12 redigeringer gemmes som kladder på enheden. Gemte billeder er højst 4096 punkter på den lange led.

## Fra Fotografi
Har du også [Fotografi](https://github.com/amigoogfutte/fotografi), åbner ✏️ under et billede originalen fra NAS'en direkte i Foto Rediger. Derfra kan du også vælge **Gem på NAS'en**, som lægger en ny fil ved siden af originalen.

## Installation
1. Markedsplads → tilføj `amigoogfutte/fotorediger` som integration, hent den, og genstart Home Assistant
2. Indstillinger → Enheder og tjenester → Tilføj integration → **Foto Rediger**
3. Åbn `/fotorediger-start` i Safari → Del → **Føj til hjemmeskærm**

## Tredjepart
- [ONNX Runtime Web](https://github.com/microsoft/onnxruntime) (MIT)
- [LaMa](https://github.com/advimman/lama) (Apache 2.0): fylder ud, hvor noget er visket væk
- [Real-ESRGAN](https://github.com/xinntao/Real-ESRGAN) realesr-general-x4v3 (BSD-3, se `www/modeller/LICENS-skarp.txt`): gør uskarpe billeder skarpe, og tegner det, viskeren finder på, skarpt op. Regnes af `www/skarp.wasm` (egen kode i `kilde/skarp.c`, bygget på samme måde som `sy.wasm`)
- `www/sy.wasm` er bygget af `kilde/sy.c`: `clang --target=wasm32 -O3 -msimd128 -mbulk-memory -nostdlib -Wl,--no-entry -Wl,--export-memory -Wl,-z,stack-size=65536 -o sy.wasm sy.c`
- [MobileSAM](https://github.com/ChaoningZhang/MobileSAM) (Apache 2.0): finder hele tingen ud fra en streg. Licens: `www/modeller/LICENS-apache.txt`
- [MiDaS small](https://github.com/isl-org/MiDaS) (MIT): afstand i billedet
- [U²-Net p](https://github.com/xuebinqin/U-2-Net) (Apache 2.0): motiv
- [Sky-Segmentation](https://github.com/xiongzhu666/Sky-Segmentation-and-Post-processing) (MIT, se `www/modeller/LICENS-himmel.txt`): kender forskel på himmel og fx en hvid mur
- [MediaPipe](https://github.com/google-ai-edge/mediapipe) ansigtsmodeller (Apache 2.0)
- [Familjen Grotesk](https://github.com/Familjen/Familjen-Grotesk) (SIL OFL 1.1)

Himmelbilleder, eksempelbillede, ikon og farvestemninger er lavet til appen.
