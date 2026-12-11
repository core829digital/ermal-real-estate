/**
 * Stato condiviso "primo ingresso nel sito" (solo client).
 * Il server rende sempre la versione "primo ingresso"; dopo il primo
 * montaggio la soglia d'ingresso e l'intro dell'hero diventano più rapide.
 */
export const visit = { first: true };
