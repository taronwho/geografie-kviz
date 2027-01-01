// Živý stánek ve Vahách (docs/sovicka/182, hráč 30. 12. 2026: „mohla by být víc animovaná“): lucerny se houpou a blikají, lem stříšky
// se vlní a Mudrlant za pultem mrká, dívá se za závažím, při vážení napjatě sleduje misky a podle výsledku se raduje, nebo si drbe hlavu.
// Obrázky připravuje scripts/vahy-stanek.py, pohyb je v src/input.css (.vahy-lucerna, .vahy-lem, .vahy-mudrlant), jen transform a opacity
// a jen bez omezeného pohybu. Dopad každého závaží vypadá stejně: jiný otřes u těžkých by prozradil, co hráč teprve odhaduje.
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.VahyStanekUi = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    const ICONS = 'icons/vahy/';
    const POSES = ['klid', 'zira', 'radost', 'drbe'];
    const LANTERNS = 5;
    const STRIPES = 13;
    const poseOf = (pose) => (POSES.includes(pose) ? pose : 'klid');

    // Pozadí scény: prázdný stánek, před ním Mudrlant, lucerny a lem stříšky; polohy v procentech stánku (src/input.css)
    const stallHtml = (pose = 'klid') => `<div class="vahy-bg" data-vahy-bg>
                    <img class="vahy-stanek" src="${ICONS}stanek.webp" alt="" draggable="false">
                    <span class="vahy-mudrlant" data-vahy-mudrlant data-poza="${poseOf(pose)}">${[...POSES, 'mrk'].map(id => `<img class="vahy-poza-${id}" src="${ICONS}mudrlant-${id}.webp" alt="" draggable="false">`).join('')}</span>
                    ${Array.from({ length: LANTERNS }, (_, index) => `<span class="vahy-lucerna vahy-lucerna-${index + 1}"><img src="${ICONS}lucerna.webp" alt="" draggable="false"></span>`).join('')}
                    ${Array.from({ length: STRIPES }, (_, index) => `<i class="vahy-lem vahy-lem-${index + 1}"></i>`).join('')}
                </div>`;

    // Jak se Mudrlant tváří po zkušebním zvážení a ve výsledku: póza a jak dlouho ji drží (0 = než se stane něco dalšího)
    const afterWeighing = (tilt) => (!tilt ? 'klid' : tilt.tremble ? 'radost' : Math.abs(tilt.angle) >= 13 ? 'drbe' : 'klid');
    const GRADE_POSE = { trefa: 'radost', skoro: 'radost', blizko: 'radost', odhad: 'klid', priste: 'drbe' };
    const afterResult = (grade) => GRADE_POSE[grade] || 'klid';
    const HOLD = 2200;
    const placeLeft = (view) => Math.max(57, Math.min(62.5, view - 24));

    // Ovladač: q = hledání ve scéně, calm = omezený pohyb
    const createController = ({ q, calm }) => {
        let timer = 0;
        const stop = () => { if (timer) clearTimeout(timer); timer = 0; };
        const set = (pose, hold = 0) => {
            stop();
            const owl = q('[data-vahy-mudrlant]');
            if (!owl) return;
            if (owl.dataset.poza !== poseOf(pose)) owl.dataset.poza = poseOf(pose);
            if (hold) timer = setTimeout(() => { timer = 0; set('klid'); }, hold);
        };
        // Závaží dopadlo na misku: pult se otřese a u misky se zvedne trocha prachu
        const thud = () => {
            const scene = q('[data-vahy-scene]');
            const pan = q('[data-vahy-pan="1"]');
            if (!scene || !pan || calm()) return;
            scene.classList.remove('vahy-otres');
            void scene.offsetWidth;
            scene.classList.add('vahy-otres');
            const old = pan.querySelector('.vahy-prach');
            if (old) old.remove();
            const dust = document.createElement('span');
            dust.className = 'vahy-prach';
            dust.innerHTML = '<i></i><i></i><i></i><i></i>';
            pan.appendChild(dust);
            dust.lastElementChild.addEventListener('animationend', () => dust.remove());
        };
        // Vodorovné místo za pultem: co nejvíc vpravo od misky, ale celý v záběru (pohled = pravý okraj scény v procentech stánku)
        const place = (view) => {
            const owl = q('[data-vahy-mudrlant]');
            if (owl) owl.style.setProperty('left', `${placeLeft(view).toFixed(2)}%`);
        };
        return { set, thud, place, stop };
    };

    return { POSES, LANTERNS, STRIPES, HOLD, placeLeft, stallHtml, afterWeighing, afterResult, createController };
});
