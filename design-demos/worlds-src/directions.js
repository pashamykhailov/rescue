/* Три направления оформления новых миров. В каждом — 4 мира: пустыня, мороз, джунгли, космос. */
(function ()
{
    const Wl = Walls;
    const Th = Threats;
    const WIN = { x: 34, y: 108, w: 86, h: 112 };

    const hud = (pill, pillDark, alarm, alarmDark, gauge, gaugeLight, flaskDark) => ({ pill, pillDark, alarm, alarmDark, gauge, gaugeLight, flaskDark: flaskDark || pillDark });
    const board = (bg, bgStripe, tray, trayDark, trayLight, cellA, cellB) => ({ bg, bgStripe, tray, trayDark, trayLight, cellA, cellB });

    // ================= А · Яркий день =================
    const A = {
        key: 'a',
        title: 'А · Яркий день',
        tagline: 'Как водный мир: светлая игрушечная коробка, солнечные цвета, у каждого мира своё окно. Угроза плотная и «вкусная», читается с первого взгляда.',
        worlds: [
            {
                name: 'Пустыня · песок сыплется',
                heroName: 'исследователь (пробковый шлем, карта)',
                note: 'Песок струйками сыплется из дыр в потолке и растёт барханом. Цифра засыпается снизу.',
                outfit: 'explorer', target: 3, colors: 5,
                frame: '#9A5A24', frameDark: '#5E3410', frameLight: '#C07A3C',
                garland: { type: 'flags', wire: '#5E3410', colors: [ '#3BDDB0', '#FFF3DA', '#FF6A3D', '#2F8CFF' ] },
                wall (c, k)
                {
                    Wl.base(c, k, '#FFD98E', '#FFE2A6');
                    Wl.archWindow(c, WIN.x, WIN.y, WIN.w, WIN.h, '#9A5A24', '#5E3410', (c, x, y, w, h) =>
                    {
                        Wl.sky(c, x, y, w, h, '#7FD3FF', '#FFE6B0');
                        c.fillStyle = '#FFF3A0';
                        c.beginPath();
                        c.arc(x + w * 0.7, y + 34, 12, 0, Math.PI * 2);
                        c.fill();
                        Wl.dune(c, x, y, w, h, y + h * 0.66, 5, '#F2B95C', 0);
                        Wl.dune(c, x, y, w, h, y + h * 0.8, 4, '#E09A3E', 2);
                        Wl.cactus(c, x + 22, y + h * 0.82, 0.7, '#4CB86A', '#2C7A42');
                    });
                    Wl.topShade(c, k, '#7A3C14', 0.2, 30);
                },
                numeral: { fill: '#FFF3DA', stroke: '#C98A3E', shade: '#C98A3E' },
                hud: hud('#9A5A24', '#5E3410', '#C42446', '#7E1229', '#E09A3E', '#FFD27A'),
                board: board('#F7C873', '#F2BD62', '#7A4A22', '#4A2A10', '#9E6A38', '#6A3E1A', '#734420'),
                threat: Th.sand({ top: '#FFE19A', body: '#F2B95C', deep: '#C9852E', rim: '#FFF3C8', ripple: '#FFF0C0', grain: '#B5741F', hole: '#5E3410' })
            },
            {
                name: 'Мороз · лавина',
                heroName: 'лыжник (шапка с помпоном, шарф)',
                note: 'Снежные комья катятся сверху, у пола растут пушистые сугробы. Снежинки в воздухе.',
                outfit: 'skier', target: 1, colors: 5,
                frame: '#1F4E8C', frameDark: '#0F2C56', frameLight: '#3A70B4',
                garland: { type: 'flags', wire: '#0F2C56', colors: [ '#FF4D5E', '#FFFFFF', '#3BDDB0', '#FFC93A' ] },
                wall (c, k)
                {
                    Wl.base(c, k, '#CFEAFF', '#DBF0FF');

                    for (let i = 0; i < 7; i++)
                    {
                        Wl.snowflake(c, 150 + (i % 4) * 52, 120 + Math.floor(i / 4) * 70 + (i % 2) * 20, 7, 'rgba(255,255,255,.75)');
                    }

                    Wl.archWindow(c, WIN.x, WIN.y, WIN.w, WIN.h, '#1F4E8C', '#0F2C56', (c, x, y, w, h) =>
                    {
                        Wl.sky(c, x, y, w, h, '#6FC0FF', '#E6F6FF');
                        Wl.peaks(c, x, y, w, h, y + h * 0.48, [ '#9FC8EC', '#C8E2F7' ], '#FFFFFF');
                        c.fillStyle = '#FFFFFF';
                        c.fillRect(x, y + h * 0.82, w, h);
                        Wl.pine(c, x + 18, y + h * 0.86, 0.8, '#2C8A5A');
                        Wl.pine(c, x + 66, y + h * 0.9, 0.65, '#2C8A5A');
                    });
                    Wl.topShade(c, k, '#0F2C56', 0.16, 30);
                },
                numeral: {
                    fill: '#FFFFFF', stroke: '#7FB2E0', shade: '#7FB2E0',
                    cap (c, x, y, w)
                    {
                        // Снежная шапка на цифре.
                        c.fillStyle = '#FFFFFF';

                        for (let i = 0; i < 6; i++)
                        {
                            c.beginPath();
                            c.arc(x + 10 + i * (w - 20) / 5, y + (i % 2) * 2, 8, Math.PI, 0);
                            c.fill();
                        }
                    }
                },
                hud: hud('#1F4E8C', '#0F2C56', '#C42446', '#7E1229', '#3A80D0', '#BFE0FF'),
                board: board('#9FD8FF', '#94D0FA', '#1F4E8C', '#0F2C56', '#3A70B4', '#173F75', '#1A447D'),
                threat: Th.snow({ body: '#FFFFFF', deep: '#D6ECFF', back: '#BFDDF7', shade: '#7FB2E0', flake: '#FFFFFF', sparkle: '#9FD4FF' })
            },
            {
                name: 'Джунгли · лианы',
                heroName: 'рейнджер (панама, бинокль)',
                note: 'Лианы свисают с потолка, а снизу растёт чаща: стебли оплетают мишку петлёй, усики тянутся вверх.',
                outfit: 'ranger', target: 0, colors: 5,
                frame: '#1F6B3A', frameDark: '#0E3D1E', frameLight: '#3A9258',
                garland: { type: 'leaves', wire: '#0E3D1E', colors: [ '#5BCF3A', '#3BAA4A', '#FFC93A', '#FF6A8A' ] },
                wall (c, k)
                {
                    Wl.base(c, k, '#D8F5B5', '#E2F8C6');
                    Wl.monstera(c, 70, 150, 1.4, -0.4, 'rgba(91,180,80,.35)');
                    Wl.monstera(c, 300, 230, 1.2, 0.6, 'rgba(91,180,80,.3)');
                    Wl.monstera(c, 250, 110, 0.9, 2.2, 'rgba(91,180,80,.28)');
                    Wl.topShade(c, k, '#0E3D1E', 0.18, 30);
                },
                numeral: { fill: '#FFF3DA', stroke: '#3A9258', shade: '#3A9258' },
                hud: hud('#1F6B3A', '#0E3D1E', '#C42446', '#7E1229', '#3AAA4A', '#A8EE88'),
                board: board('#7ED957', '#74D04C', '#1F6B3A', '#0E3D1E', '#3A9258', '#17572E', '#1B6034'),
                threat: Th.vines({ stem: '#4DB04A', stemDark: '#1F6B2A', stemLight: '#A6E68A', leaf: '#5BCF3A', leafDark: '#2C8F22', leafBack: '#3C9A32', mass: '#2E7D32', flowers: [ '#FF6A8A', '#FFC93A', '#FF8A3D' ], flowerCenter: '#FFF3DA' })
            },
            {
                name: 'Космос · кончается воздух',
                heroName: 'звёздный кадет (гарнитура, визор)',
                note: 'Вокруг мишки пузырь воздуха, он сжимается. Снаружи открытый космос: звёзды, планеты. Цифра светится в пустоте.',
                outfit: 'cadet', target: 4, colors: 5,
                frame: '#3B2F8A', frameDark: '#1E1650', frameLight: '#5A4CB8',
                garland: { type: 'stars', wire: '#1E1650', colors: [ '#FFE27A', '#FFFFFF', '#7FE9FF' ] },
                wall (c, k)
                {
                    Wl.base(c, k, '#E6DEFF', '#EDE7FF');
                    Wl.panelLines(c, k, 'rgba(90,76,184,.18)');
                    Wl.porthole(c, 78, 160, 40, '#9AA8C8', '#4A5678', (c, x, y, w, h) =>
                    {
                        Wl.sky(c, x, y, w, h, '#1B1650', '#3A2A8A');
                        Wl.starsIn(c, x, y, w, h, 30, 3);
                        Wl.planet(c, x + w * 0.62, y + h * 0.6, 16, '#FFB070', '#E0603A', '#FFE0B0');
                    });
                },
                numeral: { fill: '#FFFFFF', stroke: '#7FE9FF', shade: '#5A4CB8', glow: '#7FE9FF' },
                hud: hud('#3B2F8A', '#1E1650', '#C42446', '#7E1229', '#9C7BFF', '#D4C6FF'),
                board: board('#B8A6FF', '#AE9AFA', '#3B2F8A', '#1E1650', '#5A4CB8', '#30267A', '#352A82'),
                threat: Th.airBubble({
                    out0: '#2A1F70', out1: '#0B0A2A', rim: '#BFEFFF', rimGlow: '#7FE9FF', tint: '#BFEFFF', starCol: '#FFE27A',
                    nebula: [ [ 60, 300, 70, '#9C7BFF' ], [ 320, 80, 60, '#FF7FC8' ] ],
                    floaters (c, k, R)
                    {
                        Wl.planet(c, 300, 300, 14, '#7FE9FF', '#2BAFD6', '#FFFFFF');
                    }
                })
            }
        ]
    };

    // ================= Б · Вечернее свечение =================
    const B = {
        key: 'b',
        title: 'Б · Вечернее свечение',
        tagline: 'Как лавовый мир: тёмная тёплая комната, гирлянды, а светится сама угроза. Ярко и «кинематографично», цифра и шкала светятся.',
        worlds: [
            {
                name: 'Пустыня · ночные барханы',
                heroName: 'исследователь (пробковый шлем, карта)',
                note: 'Ночь в пустыне: луна в окне, фонарики. Песок светится янтарём, будто ещё горячий после дня.',
                outfit: 'explorer', target: 3, colors: 5,
                frame: '#3A2E6E', frameDark: '#1C1540', frameLight: '#5A4A9A',
                garland: { type: 'lanterns', wire: '#120C2E', colors: [ '#FFB347', '#FFD27A', '#FF8A5A' ] },
                wall (c, k)
                {
                    Wl.base(c, k, '#33296A', '#382D72');
                    Wl.archWindow(c, WIN.x, WIN.y, WIN.w, WIN.h, '#5A4A9A', '#1C1540', (c, x, y, w, h) =>
                    {
                        Wl.sky(c, x, y, w, h, '#151040', '#5A3A8A');
                        Wl.starsIn(c, x, y, w, h * 0.6, 26, 9);
                        c.fillStyle = '#FFF3C8';
                        c.beginPath();
                        c.arc(x + w * 0.68, y + 32, 11, 0, Math.PI * 2);
                        c.fill();
                        c.fillStyle = '#151040';
                        c.beginPath();
                        c.arc(x + w * 0.68 + 5, y + 29, 10, 0, Math.PI * 2);
                        c.fill();
                        Wl.dune(c, x, y, w, h, y + h * 0.68, 5, '#8A5A8A', 0);
                        Wl.dune(c, x, y, w, h, y + h * 0.82, 4, '#6A3E6E', 2);
                        Wl.cactus(c, x + 22, y + h * 0.84, 0.7, '#2E5A4A', '#14302A');
                    });
                    Wl.topShade(c, k, '#0A0620', 0.5, 120);
                },
                numeral: { fill: '#FFE7B0', stroke: '#FFB347', shade: '#1C1540', glow: '#FFB347' },
                hud: hud('#3A2E6E', '#1C1540', '#B8340F', '#6E1A08', '#FF9A2E', '#FFD27A'),
                board: board('#2B2558', '#30295F', '#3A2E6E', '#1C1540', '#5A4A9A', '#251E50', '#2A2257'),
                threat: Th.sand({ top: '#FFD27A', body: '#E8963A', deep: '#8A3E2A', rim: '#FFF0B0', ripple: '#FFE2A0', grain: '#7A2E1A', hole: '#0A0620', glow: '#FFA040', sparkle: '#FFF0B0' })
            },
            {
                name: 'Мороз · полярная ночь',
                heroName: 'лыжник (шапка с помпоном, шарф)',
                note: 'Северное сияние в окне, огоньки. Снег отсвечивает голубым, лавина искрится.',
                outfit: 'skier', target: 1, colors: 5,
                frame: '#1E3A6E', frameDark: '#0C1A3A', frameLight: '#3A5C9A',
                garland: { type: 'lights', wire: '#081230', colors: [ '#9FF0FF', '#FFFFFF', '#B8FFD8', '#FFB8E0' ] },
                wall (c, k)
                {
                    Wl.base(c, k, '#1A2C5A', '#1E3262');
                    Wl.archWindow(c, WIN.x, WIN.y, WIN.w, WIN.h, '#3A5C9A', '#0C1A3A', (c, x, y, w, h) =>
                    {
                        Wl.sky(c, x, y, w, h, '#081030', '#1E3A6E');
                        Wl.starsIn(c, x, y, w, h * 0.6, 22, 4);
                        [ [ '#5CFFB0', 0 ], [ '#C07AFF', 14 ] ].forEach(([ col, dy ]) =>
                        {
                            const g = c.createLinearGradient(0, y + 20 + dy, 0, y + 60 + dy);
                            g.addColorStop(0, Mock.hexA(col, 0));
                            g.addColorStop(0.5, Mock.hexA(col, 0.55));
                            g.addColorStop(1, Mock.hexA(col, 0));
                            c.fillStyle = g;
                            c.beginPath();
                            c.moveTo(x, y + 30 + dy);

                            for (let i = 0; i <= 10; i++)
                            {
                                c.lineTo(x + i / 10 * w, y + 30 + dy + Math.sin(i * 0.9 + dy) * 9);
                            }

                            c.lineTo(x + w, y + 64 + dy);
                            c.lineTo(x, y + 64 + dy);
                            c.fill();
                        });
                        Wl.peaks(c, x, y, w, h, y + h * 0.6, [ '#2A3E70', '#3A5288' ], '#CFE6FF');
                        c.fillStyle = '#CFE6FF';
                        c.fillRect(x, y + h * 0.86, w, h);
                    });
                    Wl.topShade(c, k, '#040A20', 0.5, 120);
                },
                numeral: {
                    fill: '#E6F6FF', stroke: '#7FE9FF', shade: '#0C1A3A', glow: '#7FE9FF',
                    cap (c, x, y, w)
                    {
                        c.fillStyle = '#F4FBFF';

                        for (let i = 0; i < 6; i++)
                        {
                            c.beginPath();
                            c.arc(x + 10 + i * (w - 20) / 5, y + (i % 2) * 2, 8, Math.PI, 0);
                            c.fill();
                        }
                    }
                },
                hud: hud('#1E3A6E', '#0C1A3A', '#B8340F', '#6E1A08', '#5FC8FF', '#E6F6FF'),
                board: board('#122248', '#15274F', '#1E3A6E', '#0C1A3A', '#3A5C9A', '#14294F', '#172D56'),
                threat: Th.snow({ body: '#F4FBFF', deep: '#9FC8F0', back: '#5A7AB0', shade: '#3A6AB0', flake: '#E6F6FF', glow: '#7FE9FF', sparkle: '#9FF0FF' })
            },
            {
                name: 'Джунгли · светящаяся чаща',
                heroName: 'рейнджер (панама, бинокль)',
                note: 'Сумерки, светлячки. Лианы тёмные, но кончики листьев и узелки светятся бирюзой — угрозу видно и в темноте.',
                outfit: 'ranger', target: 0, colors: 5,
                frame: '#164A44', frameDark: '#08241F', frameLight: '#2E6E66',
                garland: { type: 'lights', wire: '#06201C', colors: [ '#C8FF7A', '#7FFFE0', '#FFE27A' ] },
                wall (c, k)
                {
                    Wl.base(c, k, '#123A3A', '#144040');
                    Wl.monstera(c, 70, 150, 1.4, -0.4, 'rgba(60,140,110,.35)');
                    Wl.monstera(c, 300, 230, 1.2, 0.6, 'rgba(60,140,110,.3)');
                    Wl.monstera(c, 250, 110, 0.9, 2.2, 'rgba(60,140,110,.28)');
                    Wl.topShade(c, k, '#020E0C', 0.5, 120);
                },
                numeral: { fill: '#E8FFE0', stroke: '#7FFFC0', shade: '#08241F', glow: '#7FFFC0' },
                hud: hud('#164A44', '#08241F', '#B8340F', '#6E1A08', '#2EC48A', '#B8FFD8'),
                board: board('#0E2E2C', '#103230', '#164A44', '#08241F', '#2E6E66', '#0F3532', '#123A37'),
                threat: Th.vines({ stem: '#2A6A4A', stemDark: '#0A2A1E', stemLight: '#5AA07A', leaf: '#2E7A52', leafDark: '#0E3A26', leafBack: '#1A4A36', mass: '#0E2E24', flowers: [ '#FF7AD0', '#7FE9FF', '#FFE27A' ], flowerCenter: '#FFFFFF', glowTip: '#9FFFD0', fireflies: '#E8FF7A', vein: 'rgba(160,255,210,.5)' })
            },
            {
                name: 'Космос · пустота поднимается',
                heroName: 'звёздный кадет (гарнитура, визор)',
                note: 'Воздух со свистом уходит в щель, а снизу поднимается звёздная пустота с ледяной светящейся кромкой.',
                outfit: 'cadet', target: 4, colors: 5,
                frame: '#2A2468', frameDark: '#120E36', frameLight: '#4A42A0',
                garland: { type: 'lights', wire: '#0A0824', colors: [ '#7FE9FF', '#FF7FC8', '#FFE27A' ] },
                wall (c, k)
                {
                    Wl.base(c, k, '#1C1A48', null);
                    Wl.panelLines(c, k, 'rgba(127,233,255,.14)');
                    Wl.porthole(c, 78, 160, 40, '#4A42A0', '#120E36', (c, x, y, w, h) =>
                    {
                        Wl.sky(c, x, y, w, h, '#0A0824', '#2A1F70');
                        const g = c.createRadialGradient(x + w * 0.3, y + h * 0.4, 0, x + w * 0.3, y + h * 0.4, 40);
                        g.addColorStop(0, 'rgba(255,127,200,.6)');
                        g.addColorStop(1, 'rgba(255,127,200,0)');
                        c.fillStyle = g;
                        c.fillRect(x, y, w, h);
                        Wl.starsIn(c, x, y, w, h, 34, 6);
                        Wl.planet(c, x + w * 0.66, y + h * 0.62, 14, '#7FE9FF', '#2B5FD6', '#FFFFFF');
                    });
                    // Щель вентиляции.
                    c.fillStyle = '#0A0824';
                    Mock.rr(c, 286, 104, 30, 30, 6);
                    c.fill();
                    c.strokeStyle = '#4A42A0';
                    c.lineWidth = 2;

                    for (let i = 0; i < 4; i++)
                    {
                        c.beginPath();
                        c.moveTo(289, 110 + i * 6);
                        c.lineTo(313, 110 + i * 6);
                        c.stroke();
                    }

                    Wl.topShade(c, k, '#05041A', 0.45, 110);
                },
                numeral: { fill: '#F0F4FF', stroke: '#7FE9FF', shade: '#120E36', glow: '#7FE9FF' },
                hud: hud('#2A2468', '#120E36', '#B8340F', '#6E1A08', '#3A2A9A', '#7FE9FF'),
                board: board('#100E30', '#131136', '#2A2468', '#120E36', '#4A42A0', '#1A1650', '#1D1957'),
                threat: Th.cosmicVoid({ top: '#3A2A9A', body: '#1A1450', deep: '#06051A', rim: '#9FF4FF', air: '#CFF6FF' })
            }
        ]
    };

    // ================= В · Сладкие миры =================
    const C = {
        key: 'c',
        title: 'В · Сладкие миры',
        tagline: 'Каждая угроза — из сладостей: карамельный песок, лавина мороженого, мармеладные лианы, пузырь жвачки. Самый «детский» и мятный по духу, пастельные цвета.',
        worlds: [
            {
                name: 'Пустыня · карамельный песок',
                heroName: 'исследователь (пробковый шлем, карта)',
                note: 'Сыплется песок из коричневого сахара с шоколадными каплями и посыпкой. В окне — печенье-кактус.',
                outfit: 'explorer', target: 3, colors: 5,
                frame: '#7A3E2A', frameDark: '#4A2214', frameLight: '#A05A40',
                garland: { type: 'candy', wire: '#4A2214', colors: [ '#FF7FB0', '#7FD8FF', '#FFE27A', '#B08AFF' ] },
                wall (c, k)
                {
                    Wl.base(c, k, '#FFE3EC', null);
                    c.fillStyle = '#FFD0E0';

                    for (let y = 30; y < 360; y += 26)
                    {
                        for (let x = 24 + (y % 52 ? 13 : 0); x < 345; x += 26)
                        {
                            c.beginPath();
                            c.arc(x, y, 4, 0, Math.PI * 2);
                            c.fill();
                        }
                    }

                    Wl.archWindow(c, WIN.x, WIN.y, WIN.w, WIN.h, '#A05A40', '#4A2214', (c, x, y, w, h) =>
                    {
                        Wl.sky(c, x, y, w, h, '#FFB8DA', '#FFE8C8');
                        // Солнце-леденец.
                        c.fillStyle = '#FFE27A';
                        c.beginPath();
                        c.arc(x + w * 0.68, y + 34, 12, 0, Math.PI * 2);
                        c.fill();
                        c.strokeStyle = '#FF7FB0';
                        c.lineWidth = 2.5;
                        c.beginPath();

                        for (let a = 0; a < 12; a += 0.3)
                        {
                            c.lineTo(x + w * 0.68 + Math.cos(a) * a, y + 34 + Math.sin(a) * a);
                        }

                        c.stroke();
                        Wl.dune(c, x, y, w, h, y + h * 0.66, 5, '#E8A868', 0);
                        Wl.dune(c, x, y, w, h, y + h * 0.8, 4, '#C9844A', 2);
                        Wl.cactus(c, x + 22, y + h * 0.82, 0.7, '#7AD88A', '#3A8A4A');
                    });
                },
                numeral: { fill: '#FFFFFF', stroke: '#FF7FB0', shade: '#C9844A' },
                hud: hud('#7A3E2A', '#4A2214', '#E8384F', '#A31B32', '#C9844A', '#FFD8A8'),
                board: board('#FFC9DE', '#FFBFD7', '#7A3E2A', '#4A2214', '#A05A40', '#6A3220', '#723826'),
                threat: Th.sand({ top: '#F6C68A', body: '#D99A5A', deep: '#A8642E', rim: '#FFE8C8', ripple: '#FFE2B8', grain: '#8A4A1E', hole: '#4A2214', crumbs: [ '#5A2E14', '#FF7FB0', '#7FD8FF', '#FFE27A', '#B08AFF' ], sparkle: '#FFFFFF' })
            },
            {
                name: 'Мороз · лавина мороженого',
                heroName: 'лыжник (шапка с помпоном, шарф)',
                note: 'Вместо снега катятся шарики пломбира, клубничного и мятного мороженого. Сверху посыпка и вишенка.',
                outfit: 'skier', target: 1, colors: 5,
                frame: '#C98A5A', frameDark: '#8A5430', frameLight: '#E8B27E',
                garland: { type: 'candy', wire: '#8A5430', colors: [ '#FF9AC0', '#FFFFFF', '#7FE0C0', '#FFE27A' ] },
                wall (c, k)
                {
                    Wl.base(c, k, '#D8FFF0', null);
                    // Вафельная клетка.
                    c.strokeStyle = 'rgba(120,200,170,.35)';
                    c.lineWidth = 2;

                    for (let i = -400; i < 400; i += 22)
                    {
                        c.beginPath();
                        c.moveTo(i, 0);
                        c.lineTo(i + 400, 400);
                        c.moveTo(i + 400, 0);
                        c.lineTo(i, 400);
                        c.stroke();
                    }

                    Wl.archWindow(c, WIN.x, WIN.y, WIN.w, WIN.h, '#E8B27E', '#8A5430', (c, x, y, w, h) =>
                    {
                        Wl.sky(c, x, y, w, h, '#B8E8FF', '#FFE8F2');
                        Wl.peaks(c, x, y, w, h, y + h * 0.5, [ '#FFB8D0', '#FFE0EA' ], '#FFFFFF');
                        c.fillStyle = '#FFFFFF';
                        c.fillRect(x, y + h * 0.82, w, h);
                    });
                },
                numeral: {
                    fill: '#FFFFFF', stroke: '#FF9AC0', shade: '#E8B27E',
                    cap (c, x, y, w)
                    {
                        const cols = [ '#FFC8DA', '#FFF6E0', '#B8F2DC' ];

                        for (let i = 0; i < 6; i++)
                        {
                            c.fillStyle = cols[i % 3];
                            c.beginPath();
                            c.arc(x + 10 + i * (w - 20) / 5, y + (i % 2) * 2, 8, Math.PI, 0);
                            c.fill();
                        }
                    }
                },
                hud: hud('#C98A5A', '#8A5430', '#E8384F', '#A31B32', '#FF9AC0', '#FFE0EC'),
                board: board('#C9F5E8', '#BEF0E0', '#C98A5A', '#8A5430', '#E8B27E', '#B4784A', '#BC8050'),
                threat: Th.snow({ body: '#FFF6E0', deep: '#FFE0C8', back: '#FFC8DA', shade: '#E89AB8', flake: '#FFFFFF', scoops: [ '#FFC8DA', '#FFF6E0', '#B8F2DC', '#FFE6A8' ], sprinkles: [ '#FF4D7A', '#2F8CFF', '#FFC93A', '#5BCF3A', '#A65CFF' ], cherry: true })
            },
            {
                name: 'Джунгли · мармеладные лианы',
                heroName: 'рейнджер (панама, бинокль)',
                note: 'Лианы — полупрозрачный мармелад в сахаре, листья-мармеладки, цветы-леденцы.',
                outfit: 'ranger', target: 0, colors: 5,
                frame: '#2F8A4A', frameDark: '#165A2A', frameLight: '#4CB06A',
                garland: { type: 'candy', wire: '#165A2A', colors: [ '#FF7FB0', '#FFE27A', '#7FD8FF', '#FF9A5A' ] },
                wall (c, k)
                {
                    Wl.base(c, k, '#FFF4C2', '#FFF8D6', 30, 15);
                    Wl.monstera(c, 70, 150, 1.4, -0.4, 'rgba(120,220,120,.3)');
                    Wl.monstera(c, 300, 230, 1.2, 0.6, 'rgba(255,140,180,.25)');
                    Wl.monstera(c, 250, 110, 0.9, 2.2, 'rgba(120,220,120,.25)');
                },
                numeral: { fill: '#FFFFFF', stroke: '#4CB06A', shade: '#E8C870' },
                hud: hud('#2F8A4A', '#165A2A', '#E8384F', '#A31B32', '#5BCF3A', '#C8FF9A'),
                board: board('#FFE98A', '#FFE27A', '#2F8A4A', '#165A2A', '#4CB06A', '#257A3E', '#2A8244'),
                threat: Th.vines({ stem: '#6AE04A', stemDark: '#2C9A2A', stemLight: '#D0FFB0', stripe: 'rgba(255,90,150,.85)', leaf: '#8AF06A', leafDark: '#3AA83A', leafBack: '#FF8AB8', mass: '#5AC84A', flowers: [ '#FF4D7A', '#FFC93A', '#2F8CFF' ], flowerCenter: '#FFFFFF', gummy: true, vein: 'rgba(255,255,255,.6)' })
            },
            {
                name: 'Космос · пузырь жвачки',
                heroName: 'звёздный кадет (гарнитура, визор)',
                note: 'Мишку держит пузырь из жвачки — в нём воздух, и он сдувается. Снаружи сахарная вата туманностей и звёзды-драже.',
                outfit: 'cadet', target: 4, colors: 5,
                frame: '#6A4AC2', frameDark: '#3A2480', frameLight: '#8E72E0',
                garland: { type: 'stars', wire: '#3A2480', colors: [ '#FFE27A', '#FF9AD0', '#9AE8FF' ] },
                wall (c, k)
                {
                    const w = k.wall;
                    const g = c.createLinearGradient(0, w.y0, 0, w.y1);
                    g.addColorStop(0, '#FFD6F2');
                    g.addColorStop(1, '#D6E8FF');
                    c.fillStyle = g;
                    c.fillRect(w.x0, w.y0, w.x1 - w.x0, w.y1 - w.y0);
                    Wl.panelLines(c, k, 'rgba(140,110,220,.2)');
                    Wl.porthole(c, 78, 160, 40, '#FFB8E0', '#B05A9A', (c, x, y, w, h) =>
                    {
                        Wl.sky(c, x, y, w, h, '#5A3AB0', '#FF9AD0');
                        Wl.starsIn(c, x, y, w, h, 26, 8);
                        Wl.planet(c, x + w * 0.62, y + h * 0.6, 15, '#FFE27A', '#FF9A5A', '#FFFFFF');
                    });
                },
                numeral: { fill: '#FFFFFF', stroke: '#FF7FC8', shade: '#6A4AC2', glow: '#FF9AD0' },
                hud: hud('#6A4AC2', '#3A2480', '#E8384F', '#A31B32', '#FF7FC8', '#FFD6F2'),
                board: board('#FFC2F0', '#FFB6EA', '#6A4AC2', '#3A2480', '#8E72E0', '#5A3CAE', '#6042B6'),
                threat: Th.airBubble({
                    out0: '#8A5AE0', out1: '#3A2480', rim: '#FF7FC8', rimGlow: '#FFB8E0', tint: '#FF7FC8', starCol: '#FFE27A',
                    nebula: [ [ 50, 290, 80, '#FFB8E0' ], [ 330, 90, 70, '#9AE8FF' ], [ 300, 320, 50, '#FFE27A' ] ],
                    floaters (c, k, R)
                    {
                        Wl.planet(c, 304, 296, 13, '#9AE8FF', '#4A8AE0', '#FFFFFF');
                    }
                })
            }
        ]
    };

    window.DIRS = { a: A, b: B, c: C };
})();
