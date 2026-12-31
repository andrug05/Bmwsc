'use strict';

/*
 * BMW Service Control — BMW G05 / MGU ID7.
 * v0.1.0 is a non-actuating scaffold. No UDS/SOME-IP commands are sent.
 * Do not enable actuators until the exact BDC routine and safety preconditions
 * are verified on the target vehicle.
 */
const mgu = require('./kit/mgu');

const state = {
    shutters: 'Команда не подключена',
    wipers: 'Команда не подключена',
    safety: 'Диагностические команды не подтверждены'
};

function draw(ctx) {
    const cv = ctx.canvas(1600, 620).clear('#080d16');
    cv.text('BMW SERVICE CONTROL', 76, 78, 34, '#f2f6ff', { font: 'bold' });
    cv.text('BMW G05  •  iDrive 7', 78, 112, 17, '#8294ad');
    cv.roundRect(76, 140, 1448, 2, 1, '#26354b');

    cv.card(76, 174, 700, 250, 22, [[0,'#17263a'],[1,'#0e1725']]);
    cv.strokeRoundRect(76, 174, 700, 250, 22, 2, '#2b405b');
    cv.text('ЖАЛЮЗИ РАДИАТОРА', 116, 232, 24, '#dce7f7', { font: 'bold' });
    cv.text(state.shutters, 116, 294, 22, '#ffcb82');
    cv.text('Открыть / закрыть', 116, 354, 18, '#8294ad');

    cv.card(824, 174, 700, 250, 22, [[0,'#17263a'],[1,'#0e1725']]);
    cv.strokeRoundRect(824, 174, 700, 250, 22, 2, '#2b405b');
    cv.text('СТЕКЛООЧИСТИТЕЛИ', 864, 232, 24, '#dce7f7', { font: 'bold' });
    cv.text(state.wipers, 864, 294, 22, '#ffcb82');
    cv.text('Сервисное положение / возврат', 864, 354, 18, '#8294ad');

    cv.card(76, 456, 1448, 100, 18, [[0,'#30251b'],[1,'#1b1715']]);
    cv.strokeRoundRect(76, 456, 1448, 100, 18, 2, '#674a2d');
    cv.text('БЕЗОПАСНОСТЬ', 112, 496, 17, '#ffc274', { font: 'bold' });
    cv.text(state.safety, 112, 530, 19, '#f0d7b8');
    cv.text('Управление заблокировано до проверки BDC-команд и условий активации.', 78, 594, 17, '#8496af');
    return ctx.ui.image('BSC_MAIN', cv);
}

mgu.run({
    async start(ctx) {
        // Buttons intentionally do not transmit commands in this scaffold.
        ctx.ui.onClick('BTN_SHUTTERS', () => {
            ctx.log.warn('SHUTTERS_ACTION_BLOCKED: BDC routine not verified; no command sent');
        });
        ctx.ui.onClick('BTN_WIPERS', () => {
            ctx.log.warn('WIPERS_ACTION_BLOCKED: BDC routine not verified; no command sent');
        });
        const loop = ctx.loop('MAIN', 10, () => draw(ctx));
        ctx.log.info('BMW Service Control v0.1.0 started in safe scaffold mode');
        return { stop() { if (loop && loop.stop) loop.stop(); } };
    }
});
