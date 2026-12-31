'use strict';

/*
 * BMW Service Control — BMW X5 G05 45e / MGU ID7.
 * v0.1.5: DME shutter diagnostic research screen; vehicle commands remain disabled.
 * No UDS, SOME/IP, CAN, or actuator command is transmitted.
 */
const mgu = require('./kit/mgu');

let page = 'home';

function draw(ctx) {
    const cv = ctx.canvas(1600, 620).clear('#080d16');
    cv.text('BMW SERVICE CONTROL', 76, 78, 34, '#f2f6ff', { font: 'bold' });
    cv.text('BMW X5 G05 45e  •  iDrive 7', 78, 112, 17, '#8294ad');
    cv.roundRect(76, 140, 1448, 2, 1, '#26354b');

    if (page === 'shutters') {
        cv.card(76, 164, 1448, 390, 22, [[0,'#17263a'],[1,'#0e1725']]);
        cv.strokeRoundRect(76, 164, 1448, 390, 22, 2, '#2b405b');
        cv.text('АКТИВНЫЕ ЖАЛЮЗИ — DME', 112, 216, 27, '#f2f6ff', { font: 'bold' });
        cv.text('Целевой ECU: DME_BAC2  •  адрес 0x12  •  HWEL 00003DDE', 116, 262, 19, '#dce7f7');
        cv.text('SWFL 00005D55  •  080.100.006  •  I-Step S18A-24-03-525', 116, 296, 18, '#a9bbd4');
        cv.roundRect(116, 326, 1328, 2, 1, '#33465e');
        cv.text('Найдено в описании DME8FF_R (совместимость с DME_BAC2 не доказана):', 116, 366, 18, '#ffc274');
        cv.text('VARIABLE_AKKS  0x610C   •   SW_POSITION_LUFTKLAPPE: 0–100%', 116, 402, 19, '#dce7f7');
        cv.text('WERT: uint16, старший байт первым; 50% = 00 32, 100% = 00 64', 116, 436, 17, '#dce7f7');
        cv.text('Кандидат: 2F 61 0C 03 [00 64] — НЕ отправлять без проверки.', 116, 470, 17, '#ffc274');
        cv.text('Важно: ABL вызывает ARG;VARIABLE_AKKS;STA; без WERT.', 116, 504, 17, '#ffbd79');
        cv.text('Readback в PRG: 22/630C = ASW (%); 22/650C = ASG.', 116, 536, 16, '#dce7f7');
        cv.text('Нажми «Жалюзи» ещё раз, чтобы вернуться.', 78, 594, 17, '#8496af');
        return ctx.ui.image('BSC_SHUTTERS', cv);
    }

    if (page === 'wiper_up' || page === 'wiper_down') {
        const returning = page === 'wiper_down';
        cv.card(76, 174, 1448, 360, 22, [[0,'#17263a'],[1,'#0e1725']]);
        cv.strokeRoundRect(76, 174, 1448, 360, 22, 2, '#2b405b');
        cv.text(returning ? 'ВОЗВРАТ ДВОРНИКОВ' : 'СЕРВИСНОЕ ПОЛОЖЕНИЕ ДВОРНИКОВ',
            116, 232, 27, '#f2f6ff', { font: 'bold' });
        if (!returning) {
            cv.text('1. Включи режим готовности автомобиля.', 120, 302, 23, '#dce7f7');
            cv.text('2. Удерживай рычаг стеклоочистителей вниз, пока щётки', 120, 352, 22, '#dce7f7');
            cv.text('   не остановятся почти вертикально.', 120, 386, 22, '#dce7f7');
            cv.text('3. Выключи автомобиль и вручную отведи щётки от стекла.', 120, 440, 21, '#dce7f7');
        } else {
            cv.text('1. Верни оба рычага стеклоочистителей на стекло.', 120, 302, 23, '#dce7f7');
            cv.text('2. Включи режим готовности автомобиля.', 120, 352, 23, '#dce7f7');
            cv.text('3. Снова удерживай рычаг вниз — дворники вернутся', 120, 402, 22, '#dce7f7');
            cv.text('   в штатное парковочное положение.', 120, 436, 22, '#dce7f7');
        }
        cv.text('Важно: не включай автомобиль, пока щётки отведены от стекла.', 118, 494, 19, '#ffc274');
        cv.text('Если щётки примёрзли — сначала полностью разморозь стекло.', 118, 526, 18, '#ffcf9c');
        cv.text('Кнопка «Жалюзи» — вернуться к главному экрану.', 78, 594, 17, '#8496af');
        return ctx.ui.image('BSC_WIPERS', cv);
    }

    cv.card(76, 174, 700, 250, 22, [[0,'#17263a'],[1,'#0e1725']]);
    cv.strokeRoundRect(76, 174, 700, 250, 22, 2, '#2b405b');
    cv.text('СТЕКЛООЧИСТИТЕЛИ', 116, 232, 24, '#dce7f7', { font: 'bold' });
    cv.text('Штатная процедура G05', 116, 294, 22, '#a9bbd4');
    cv.text('Сервисное положение и возврат', 116, 344, 20, '#8294ad');

    cv.card(824, 174, 700, 250, 22, [[0,'#30251b'],[1,'#1b1715']]);
    cv.strokeRoundRect(824, 174, 700, 250, 22, 2, '#674a2d');
    cv.text('ЖАЛЮЗИ РАДИАТОРА', 864, 232, 24, '#ffc274', { font: 'bold' });
    cv.text('Диагностические данные DME добавлены', 864, 294, 19, '#f0d7b8');
    cv.text('Команды пока заблокированы', 864, 344, 19, '#c1a98e');

    cv.card(76, 456, 1448, 100, 18, [[0,'#17263a'],[1,'#0e1725']]);
    cv.strokeRoundRect(76, 456, 1448, 100, 18, 2, '#2b405b');
    cv.text('БЕЗОПАСНОСТЬ', 112, 496, 17, '#ffc274', { font: 'bold' });
    cv.text('Приложение не отправляет команды приводам автомобиля.', 112, 530, 19, '#dce7f7');
    cv.text('Выбери действие на кнопках экрана.', 78, 594, 17, '#8496af');
    return ctx.ui.image('BSC_MAIN', cv);
}

mgu.run({
    async start(ctx) {
        ctx.ui.onClick('BTN_WIPER_UP', () => {
            page = 'wiper_up';
            ctx.log.info('Opened documented G05 wiper service-position instructions');
        });
        ctx.ui.onClick('BTN_WIPER_DOWN', () => {
            page = 'wiper_down';
            ctx.log.info('Opened documented G05 wiper return instructions');
        });
        ctx.ui.onClick('BTN_SHUTTERS', () => {
            page = page === 'shutters' ? 'home' : 'shutters';
            ctx.log.warn('SHUTTERS_ACTION_BLOCKED: DME_BAC2 compatibility and request mapping not verified; no command sent');
        });
        const loop = ctx.loop('MAIN', 10, () => draw(ctx));
        ctx.log.info('BMW Service Control v0.1.2 started in safe diagnostic mode');
        return { stop() { if (loop && loop.stop) loop.stop(); } };
    }
});
