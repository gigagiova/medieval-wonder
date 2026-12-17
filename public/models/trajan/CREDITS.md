# Arch of Trajan relief texture and derived geometry

The rectified source atlases under tools/trajan and their derived surface maps and depth data use CC BY-SA 4.0.
https://creativecommons.org/licenses/by-sa/4.0/

Individual sources retain their listed licences. The photographs were cropped, rectified, desaturated and adjusted for uneven light. The reconstructed relief combines relative depth estimates from four orientations with fine incisions, normal and recess maps. The distributed heights are artistic estimates.

- city-attic-left: Arch of Trajan (Benevento) 02.jpg
  Bernard Gagnon; CC0
  https://commons.wikimedia.org/wiki/File:Arch_of_Trajan_(Benevento)_02.jpg
- passage-sacrifice: Arco di Traiano (Benevento), Il sacrificio della cerimonia per l'apertura della via Traiana.jpg
  Mongolo1984; CC BY-SA 4.0
  https://commons.wikimedia.org/wiki/File:Arco_di_Traiano_(Benevento),_Il_sacrificio_della_cerimonia_per_l%27apertura_della_via_Traiana.jpg
- passage-alimenta: Arco di Traiano (Benevento), L'istituzione a Benevento, nel 101 dell'Institutio alimentaria.jpg
  Mongolo1984; CC BY-SA 4.0
  https://commons.wikimedia.org/wiki/File:Arco_di_Traiano_(Benevento),_L%27istituzione_a_Benevento,_nel_101_dell%27Institutio_alimentaria.jpg
- city-upper-right: Arco di Traiano (Benevento), La stabilità e la sicurezza raggiunta dall'Impero sotto Traiano.jpg
  Mongolo1984; CC BY-SA 4.0
  https://commons.wikimedia.org/wiki/File:Arco_di_Traiano_(Benevento),_La_stabilit%C3%A0_e_la_sicurezza_raggiunta_dall%27Impero_sotto_Traiano.jpg
- city-attic-right: Arco di Traiano (Benevento), Nel campo di Marte, dinanzi al tempio del dio, Traiano, con Adriano al fianco e seguito dai littori, riceve dai due consoli, alla presenza della dea Roma.jpg
  Mongolo1984; CC BY-SA 4.0
  https://commons.wikimedia.org/wiki/File:Arco_di_Traiano_(Benevento),_Nel_campo_di_Marte,_dinanzi_al_tempio_del_dio,_Traiano,_con_Adriano_al_fianco_e_seguito_dai_littori,_riceve_dai_due_consoli,_alla_presenza_della_dea_Roma.jpg
- city-upper-left: Arco di Traiano (Benevento), Traiano appare in primo piano a sinistra seguito dai littori. Il tema è forse legato alle provvidenze per i veterani nelle regioni del Reno e del Danubio.jpg
  Mongolo1984; CC BY-SA 4.0
  https://commons.wikimedia.org/wiki/File:Arco_di_Traiano_(Benevento),_Traiano_appare_in_primo_piano_a_sinistra_seguito_dai_littori._Il_tema_%C3%A8_forse_legato_alle_provvidenze_per_i_veterani_nelle_regioni_del_Reno_e_del_Danubio.jpg
- city-lower-left: Arco di Traiano (Benevento), Traiano fa il suo ingresso a Roma nell'estate del 99, dopo aver sistemato il confine renano della provincia della Germania superiore di cui era governatore all'atto della sua proclamazione ad imperatore.jpg
  Mongolo1984; CC BY-SA 4.0
  https://commons.wikimedia.org/wiki/File:Arco_di_Traiano_(Benevento),_Traiano_fa_il_suo_ingresso_a_Roma_nell%27estate_del_99,_dopo_aver_sistemato_il_confine_renano_della_provincia_della_Germania_superiore_di_cui_era_governatore_all%27atto_della_sua_proclamazione_ad_imperatore.jpg
- city-lower-right: Arco di Traiano (Benevento), Traiano è accolto dai Geni del Popolo Romano, del Senato e dell'Ordine Equestre.jpg
  Mongolo1984; CC BY-SA 4.0
  https://commons.wikimedia.org/wiki/File:Arco_di_Traiano_(Benevento),_Traiano_%C3%A8_accolto_dai_Geni_del_Popolo_Romano,_del_Senato_e_dell%27Ordine_Equestre.jpg
- country-attic-right: Arch of Trajan (Benevento) 04.jpg
  Bernard Gagnon; CC0
  https://commons.wikimedia.org/wiki/File:Arch_of_Trajan_(Benevento)_04.jpg
- country-attic-left: Benevento-Arch of Trajan from North.jpg
  Phil Tizzani; CC BY-SA 2.0
  https://commons.wikimedia.org/wiki/File:Benevento-Arch_of_Trajan_from_North.jpg
- country-upper-left: Benevento-Arch of Trajan from North.jpg
  Phil Tizzani; CC BY-SA 2.0
  https://commons.wikimedia.org/wiki/File:Benevento-Arch_of_Trajan_from_North.jpg
- country-lower-left: Benevento-Arch of Trajan from North.jpg
  Phil Tizzani; CC BY-SA 2.0
  https://commons.wikimedia.org/wiki/File:Benevento-Arch_of_Trajan_from_North.jpg
- country-lower-right: Benevento-Arch of Trajan from North.jpg
  Phil Tizzani; CC BY-SA 2.0
  https://commons.wikimedia.org/wiki/File:Benevento-Arch_of_Trajan_from_North.jpg
- country-upper-right: Benevento-Arch of Trajan from North.jpg
  Phil Tizzani; CC BY-SA 2.0
  https://commons.wikimedia.org/wiki/File:Benevento-Arch_of_Trajan_from_North.jpg

Offline inference: Depth Anything V2 Small (Apache2.0); https://depth-anything-v2.github.io/ ; ONNX conversion https://huggingface.co/onnx-community/depth-anything-v2-small . No model weights or inference runtime ship with the game.

See docs/benevento/TRAJAN-RELIEF-ASSETS.md for source verification and reconstruction limits.

## Additional upper order

The order atlas, compressed derivative and approximate heights in order.json
are adapted from the following sources, under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
The script tools/bake-trajan-order.mjs registers the two views separately,
rectifies the sculpted bands along the curve of the arch and adjusts luminance.
The same offline depth and normal processing is used for both atlases.
See docs/trajan-relief.md for the bake and its limits.

* City face by Bernard Gagnon, [Arch of Trajan (Benevento) 02](https://commons.wikimedia.org/wiki/File:Arch_of_Trajan_(Benevento)_02.jpg), [CC0](https://creativecommons.org/publicdomain/zero/1.0/).
* Country face by Phil Tizzani, [Benevento-Arch of Trajan from North](https://commons.wikimedia.org/wiki/File:Benevento-Arch_of_Trajan_from_North.jpg), [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/).
