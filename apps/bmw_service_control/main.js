'use strict';

/*
 * BMW Service Control — BMW X5 G05 45e / MGU ID7.
 * v0.1.6: live DME discovery and read-only shutter feedback over the MGU's TASU diagnostic gateway.
 * No actuator command is sent: DME8FF_R compatibility with the identified DME_BAC2 is not yet verified.
 */
const mgu = require('./kit/mgu');
const { ReadOnlyDiag } = require('./kit/readonly-diag');

let page = 'home';
let link = null;
let diagReady = false;
let scanBusy = false;
let scanStatus = 'Проверка ещё не выполнялась';
let dmeIndex = '—';
let aswValue = '—';
let asgValue = '—';

function didValue(reply, did) {
    if (!reply) return 'нет ответа';
    if (reply[0] === 0x7F) return 'NRC 0x' + Number(reply[2] || 0).toString(16).toUpperCase().padStart(2, '0');
    if (reply[0] !== 0x62 || reply[1] !== ((did >> 8) & 0xFF) || reply[2] !== (did & 0xFF)) return 'неверный ответ';
    if (reply.length < 5) return 'короткий ответ';
    const raw = reply[3] * 256 + reply[4];
    return raw + (raw <= 100 ? ' %' : ' (raw)');
}

async function scanDme(ctx) {
    if (!link || scanBusy) return;
    scanBusy = true;
    scanStatus = 'Опрос блоков управления…';
    aswValue = '—';
    asgValue = '—';
    try {
        const units = await link.discover({ idleMs: 1800, maxMs: 10000 });
        dmeIndex = units.has(0x12) ? (units.get(0x12) || 'ответ без SGBD') : 'DME 0x12 не найден';
        if (!units.has(0x12)) {
            scanStatus = 'DME по адресу 0x12 не ответил на обнаружение';
            ctx.log.warn('DME discovery: address 0x12 not present in 22 F1 50 response');
            return;
        }
        ctx.log.info('DME 0x12 SGBD index: ' + dmeIndex);
        const asw = await link.read(0x12, 0x630C, 1800);
        const asg = await link.read(0x12, 0x650C, 1800);
        aswValue = didValue(asw, 0x630C);
        asgValue = didValue(asg, 0x650C);
        scanStatus = 'Опрос завершён; значения получены непосредственно от DME';
        ctx.log.info('DME shutter feedback: ASW=' + aswValue + ', ASG=' + asgValue);
    } catch (e) {
        scanStatus = 'Ошибка диагностики: ' + String(e && e.message || e).slice(0, 62);
        ctx.log.error('DME diagnostic scan failed: ' + (e && e.stack || e));
    } finally {
        scanBusy = false;
    }
}

function draw(ctx) {
    const cv = ctx.canvas(1600, 620).clear('#080d16');
    cv.text('BMW SERVICE CONTROL', 76, 78, 34, '#f2f6ff', { font: 'bold' });
    cv.text('BMW X5 G05 45e  •  iDrive 7', 78, 112, 17, '#8294ad');
    cv.roundRect(76, 140, 1448, 2, 1, '#26354b');

    if (page === 'shutters') {
        cv.card(76, 164, 1448, 390, 22, [[0,'#17263a'],[1,'#0e1725']]);
        cv.strokeRoundRect(76, 164, 1448, 390, 22, 2, '#2b405b');
        cv.text('АКТИВНЫЕ ЖАЛЮЗИ — ЖИВАЯ ДИАГНОСТИКА DME', 112, 216, 26, '#f2f6ff', { font: 'bold' });
        cv.text('ECU: DME  •  адрес 0x12  •  базовый вариант по SVT: DME_BAC2', 116, 262, 19, '#dce7f7');
        cv.text('SGBD index из автомобиля: ' + dmeIndex, 116, 302, 21, '#dce7f7');
        cv.roundRect(116, 326, 1328, 2, 1, '#33465e');
        cv.text('22 / 630C  ASW — значение задания: ' + aswValue, 116, 376, 21, '#dce7f7');
        cv.text('22 / 650C  ASG — выходная управляющая величина: ' + asgValue, 116, 420, 21, '#dce7f7');
        cv.text('Статус: ' + (scanBusy ? 'ОПРОС…' : scanStatus), 116, 468, 17, scanBusy ? '#ffc274' : '#a9bbd4');
        cv.text('Пока только чтение. Управление 2F будет включено после проверки SGBD и SWFL.', 116, 512, 17, '#ffc274');
        cv.text('Кнопка «Обновить DME» запускает новый запрос к автомобилю.', 116, 542, 16, '#a9bbd4');
        cv.text('Кнопка «Жалюзи» — вернуться на главный экран.', 78, 594, 17, '#8496af');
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
        cv.text('Это штатная процедура через рычаг, не дистанционная команда MGU.', 118, 494, 19, '#ffc274');
        cv.text('Не включай автомобиль, пока щётки отведены от стекла.', 118, 526, 18, '#ffcf9c');
        cv.text('Кнопка «Жалюзи» — перейти к диагностике DME.', 78, 594, 17, '#8496af');
        return ctx.ui.image('BSC_WIPERS', cv);
    }

    cv.card(76, 174, 700, 250, 22, [[0,'#17263a'],[1,'#0e1725']]);
    cv.strokeRoundRect(76, 174, 700, 250, 22, 2, '#2b405b');
    cv.text('СТЕКЛООЧИСТИТЕЛИ', 116, 232, 24, '#dce7f7', { font: 'bold' });
    cv.text('Штатная процедура G05', 116, 294, 22, '#a9bbd4');
    cv.text('Сервисное положение и возврат', 116, 344, 20, '#8294ad');

    cv.card(824, 174, 700, 250, 22, [[0,'#17263a'],[1,'#0e1725']]);
    cv.strokeRoundRect(824, 174, 700, 250, 22, 2, '#2b405b');
    cv.text('ЖАЛЮЗИ РАДИАТОРА', 864, 232, 24, '#ffc274', { font: 'bold' });
    cv.text('TASU: ' + (diagReady ? 'диагностический шлюз подключён' : 'подключение…'), 864, 294, 19, '#f0d7b8');
    cv.text('DME 0x12: ' + dmeIndex, 864, 344, 18, '#c1d2e8');

    cv.card(76, 456, 1448, 100, 18, [[0,'#17263a'],[1,'#0e1725']]);
    cv.strokeRoundRect(76, 456, 1448, 100, 18, 2, '#2b405b');
    cv.text('РЕАЛЬНАЯ ДИАГНОСТИКА', 112, 496, 17, '#ffc274', { font: 'bold' });
    cv.text('Приложение опрашивает DME через штатный шлюз MGU; команды приводам пока не отправляются.', 112, 530, 19, '#dce7f7');
    cv.text('Выбери действие на кнопках экрана.', 78, 594, 17, '#8496af');
    return ctx.ui.image('BSC_MAIN', cv);
}

mgu.run({
    async start(ctx) {
        link = new ReadOnlyDiag(ctx.signals, ctx.log);
        try {
            await link.init();
            diagReady = link.ready;
            if (!diagReady) ctx.log.warn('TASU diagnostic gateway unavailable: ' + (link.error || 'not ready'));
        } catch (e) {
            diagReady = false;
            ctx.log.error('TASU init failed: ' + (e && e.stack || e));
        }

        ctx.ui.onClick('BTN_WIPER_UP', () => {
            page = 'wiper_up';
            ctx.log.info('Opened documented G05 wiper service-position procedure');
        });
        ctx.ui.onClick('BTN_WIPER_DOWN', () => {
            page = 'wiper_down';
            ctx.log.info('Opened documented G05 wiper return procedure');
        });
        ctx.ui.onClick('BTN_SHUTTERS', () => {
            page = page === 'shutters' ? 'home' : 'shutters';
            if (page === 'shutters') scanDme(ctx);
        });
        ctx.ui.onClick('BTN_DME_SCAN', () => scanDme(ctx));

        const loop = ctx.loop('MAIN', 10, () => draw(ctx));
        ctx.log.info('BMW Service Control v0.1.6 started; live read-only DME diagnostics enabled');
        return {
            stop() {
                if (loop && loop.stop) loop.stop();
                if (link) link.cancel();
            }
        };
    }
});
