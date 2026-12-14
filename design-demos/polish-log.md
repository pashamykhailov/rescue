
## dir-2

Shots: `shots/dir-2-t1.png`, `-t2_6`, `-t4_3`, `-t8`, `-t10_2`, `-mobile` (first round), `*-v2.png` (after fixes). Frozen via `#t=` / `window.__seek(t)`. Console errors: none.

Three worst problems in round 1, and the fixes:
1. **The title ran under the phone.** «Бумажный театр» at 62px ran under the phone and lost the word «театр». The title now sits on two lines at 58px with «театр» in italic candle, and the left column moves down to make room.
2. **The water was a flat blue slab.** The three wave sheets were only 8px apart, so the lower half of the stage read as a single blue mass. The sheets are now spread out (-10 / +7 / +30px). The front sheet gets a vertical darkening and drifting scalloped "printed" swell lines, so the three cardboard layers read clearly.
3. **Panic was too weak, and triangle tokens looked hollow.** At 64% only the speech bubble showed panic. Now there is a stronger coral stage-edge wash, the gauge fill turns coral with a pulsing outline, the «паника» label is 13px, and the footlights get hotter. Triangle tokens looked hollow because the symbol stroke's shadow fell inside the fill; the stroke and its shadow are now drawn first, and the fill goes on top without a shadow.
Also: the bomb move is 0.3s earlier, so «Фух!» relief has about 1.2s before the curtain reset. Tag headings no longer wrap.

## dir-1

Shots: `shots/dir-1-{t1,t4,t8,mobile}.png` (first pass), `shots/dir-1-*-v2.png` (after fixes). Console: no errors or warnings, including the runtime board-match self-check.

Three worst problems in the first pass:
1. **HUD: level pill and timer pill overlapped.** "Уровень 4" (x 14–152) ran under the timer pill (x 143–247), so the jelly thicknesses merged into one blob. Fix: level pill narrowed to 124 px, timer moved to x 147–247, so there is now a 9 px gap.
2. **Room top was cramped and the king read small.** At s=0.6 he stood on a 3-tier block pyramid that took more space than he did. The «Собирай:» chip touched the left spike of his crown, and the «Ой-ой!» bubble covered the right side of the crown. Fix: king scaled up to 0.66 and moved to x 204. The blocks are now 2 tiers (А Б + К). The garland sags less. Both speech bubbles moved to the left, below the chip, with the tail pointing at the king. At 66% the water now sits right at his mustache, which reads better as panic.
3. **Board: the peach accent blob covered callout 5 («Нажатие = просадка»), and the timeline clipped its labels.** «Покой» and «Сброс» were cut off because their segments were sized to the real phase durations. Fix: blob moved into the bottom-right corner, off the text. Segments now use fixed readable weights (11/21/13/22/20/13%), and the playhead is mapped piecewise per phase.

Also noted: the first-pass highlight states on the board looked missing only because the screenshot fired during a 0.2 s CSS transition. The shot wait was raised to 0.9 s. This was not a page bug.

## dir-3

«Ночной шлюз». Снимки сделаны в `shots/dir-3-{1s,4s,8s}.png` в реальном времени при 1440×900, плюс `dir-3-seek-{1.05,3.95,8.0,10.1}.png` (точные кадры, остановленные через `window.__seek`) и `dir-3-mobile.png` (390×844 @2x, `?t=8&freeze`). Ошибок в консоли нет. Около 120 fps в headless Chrome.

Три самых серьёзных проблемы после первого снимка, исправлены:
1. Король был слишком мелким (масштаб 0.55), а арочное окно позади него читалось как стеклянный шлем вокруг головы. Король увеличен до 0.7 и стоит на постаменте пониже, рейка пересчитана: 62% теперь доходит ему до шеи, 48% — до живота. Окно за головой заменено двумя узкими стрельчатыми окнами справа.
2. В панике коралловая и тёмная виньетки размывали нижние ряды поля, а погружённая цифра почти не читалась (вода закрывала 85% её высоты). Виньетки ослаблены и отодвинуты к краям. Цифра — узкий Bahnschrift 200px, она стоит у правой стены. Её часть под водой перерисовывается светлым оттенком с альфой 0.72 и преломлением по полосам. Подписи рейки выводятся поверх воды, поэтому контраст сохраняется.
3. На доске подписи палитры налезали друг на друга (#3FD6A6#CFE2FF#FF5A4A), а стрелка-акцент на шкале-лупе закрывала значение у текущего уровня. Палитра переведена на равные колонки. Акцент укорочен, рядом с ним теперь живое значение, а подписи у акцента скрываются. Ещё нашлось: `__seek` перезаписывался циклом rAF, а CSS-переходы на большой цифре давали отстающий коралловый цвет. Это тоже исправлено.

## dir-mix

«Микс: желе + свечение» — `dir-mix.html`, два живых телефона: «Вода · уровни 1–5» и «Лава · уровни 6–10». Снимки: `shots/mix-{t1,t4,t8,water-mobile,lava-mobile}.png` (первый проход), `-v2` (после 1-го раунда), `-v3` (после 2-го раунда, финал). Кадры фиксируются через `?t=<сек>&freeze`, `&world=lava` для узкого экрана, `&offset=<сек>` сдвигает фазу лавового телефона. Ошибок и предупреждений в консоли нет, включая самопроверку матчей на обоих полях.

Раунд 1, исправлено:
1. **Лава «плавила» цифру слишком сильно.** Колонки растягивались до +67%, цифра превращалась в шум, а тёмные эллипсы корки читались как дыры и тени на короле. Растяжение снижено до 3–20% с редкими каплями. Корка стала бледной и узкой и держится у поверхности. Расплавленная часть цифры перекрашена в светло-жёлтый.
2. **Цифра стояла слишком низко.** При 48% над водой была видна только верхняя треть. Базовая линия поднята с 298 до 284: в покое видно около половины цифры, к панике (66%) она уходит под воду целиком — так «тонет» и читается.
3. **Подпись внизу доски наезжала на полосу палитры.** Подпись ограничена шириной левой колонки и переносится на вторую строку.

Раунд 2, исправлено:
1. **В панике лавовая комната становилась сплошной оранжевой плитой**, и вечернее настроение терялось. Градиент лавы теперь яркий только у поверхности и уходит в тёмно-винный (#6E1622) к полу, светится одна кромка.
2. **Знак «%» у цифры упирался в мантию короля.** Цифры уменьшены со 132 до 124 px, знак «%» — с 50 до 46 px, цифра сдвинута влево на 4 px.
3. **Бегунок таймлайна закрывал подписи сегментов.** Вертикальная черта заменена треугольником под полосой.
Ещё: тонкая диагональ «4» терялась на светлых полосах персиковой стены. Грань цифры затемнена (#C9733A), обводка утолщена.

Заметки для Phaser: цифра — RenderTexture/CanvasTexture на каждое значение (кэш примерно на 30 значений × 2 состояния), плюс tint-копия. Вода: подводная часть рисуется полосами по 3 px со смещением по синусу (или displacement-фильтр с маской по поверхности). Лава: вертикальные полосы с разным растяжением по Y. Марево — displacement-фильтр на полосе над лавой. Искры — частицы с ADD-blend и запечённой радиальной текстурой. Тёплая подсветка плиток — одна обводка на грани толщины, никакого glow.

## bears

«Герой-мишка: 3 направления» — `bears.html`. Три базовых мишки: А «Плюшевый» (мятный флок, пушистый край), Б «Виниловая игрушка» (морская волна, глянец и толщина как у плиток), В «Мягкий мультяшный» (лиловый, чернильный контур, одно ухо загнуто). У каждого 4 костюма (водолаз, пожарный, агент, космонавт) и 3 состояния в костюме водолаза (покой / паника / спасён). Ниже — линейка из 9 костюмов и две игровые комнаты (вода и лава); направление и состояние переключаются кнопками. Параметры URL: `?t=<сек>` замораживает кадр, `&dir=A|B|C`, `&w=` и `&l=calm|panic|saved`. Снимки: `shots/bears-{full,dir-a,dir-b,dir-c,lineup,lineup-b,rooms,rooms-alt,rooms-b}[-v2|-v3].png`. Ошибок в консоли нет.

Сходство с референсом (бежевый флоковый мишка с красным носом) проверено: нигде нет бежевого меха, красного носа, круглых карих глаз-бусинок и маленьких круглых ушей. Свои приметы — листик мяты на макушке, живот-капля, эмблема-лапка.

Раунд 1, исправлено:
1. **У А мех торчал иглами, как у кактуса.** Шум по контуру заменён на мягкие округлые пучки с небольшим пушком, амплитуда снижена с 3.2 до 2.8. Теперь это читается как флок, а не колючки.
2. **Ремень маски водолаза закрывал глаза**, поэтому лицо в панике не читалось — а это главное игровое состояние. Маска с трубкой поднята на лоб (высота задаётся для каждой фигуры, `maskY`), и лицо теперь видно полностью. Ещё: «Ой-ой!» перекрывал знак «%» у цифры, пузырь перенесён над головой мишки. У космонавта плоский серый воротник был похож на поднос, он заменён кольцом.
3. **Загнутое ухо у В не было видно** (выглядело как обычное ухо). Теперь это отдельный клапан поверх головы со складкой — силуэт узнаётся.

Раунд 2, исправлено:
1. Три карточки не помещались в ширину 1440 (правая обрезалась). Холсты стали уже: 398, 194 и 127 px.
2. Плащ супергероя был спрятан за телом. Теперь он развевается в сторону и читается в силуэте.

Заметки для Phaser: каждая деталь — замкнутый полигон (эллипс, суперэллипс или сплайн Catmull-Rom). «Плюш» — смещение точек по радиусу детерминированным шумом плюс тайловая текстура флока. «Винил» — копия формы со сдвигом +4 px (толщина) плюс эллипс-блик. «Мультяшный» — заливка, тень-полумесяц (сдвинутая копия внутри маски) и обводка. Мишку можно запечь по частям в RenderTexture и анимировать частями: дыхание — scaleY тела, моргание — scaleY глаз.
