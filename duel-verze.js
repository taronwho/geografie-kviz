// Karetní duel proti lidem: otisk enginu, se kterým tahle verze aplikace hraje (docs/sovicka/98-duel-proti-lidem.md, oddíly 98.7 a 98.20).
// Hodnotu dosadí až nasazení (scripts/duel-motor.js), v repozitáři je prázdná. Aplikace ho posílá serveru: proti sobě hrají jen telefony
// se stejným otiskem a rozehraná hra se dohraje na svém.
(function (root) {
    const MOTOR = '';
    const api = { MOTOR };
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantDuelVerze = api;
})(typeof self !== 'undefined' ? self : this);
