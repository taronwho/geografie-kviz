// Karetní duel proti lidem: otisk enginu, se kterým tahle verze aplikace hraje (docs/sovicka/98-duel-proti-lidem.md, oddíly 98.7 a 98.20).
// Hodnotu dosadí až nasazení (scripts/duel-motor.js), v repozitáři je prázdná. Aplikace ho posílá serveru: proti sobě hrají jen telefony
// se stejným otiskem a rozehraná hra se dohraje na svém. PRIPRAVA = otisk přípravy balíčku: když server balíček nepřijme a otisky se liší,
// má telefon starší nabídku karet a stačí aplikaci otevřít znovu.
(function (root) {
    const MOTOR = '630129d1f8686c7bfd5727ac9651b7c3';
    const PRIPRAVA = '8bc4d04ee451c2a5c5fde0f58813a167';
    const api = { MOTOR, PRIPRAVA };
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantDuelVerze = api;
})(typeof self !== 'undefined' ? self : this);
