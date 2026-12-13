'use strict';

const MAIN_QUESTS = [
  {
    id: 'q1', name: 'Limpieza de Slimes',
    desc: 'Elimina 5 slimes en el bosque.',
    type: 'kill', target: 'slime', need: 5, gold: 60, xp: 40
  },
  {
    id: 'q2', name: 'Amenaza Goblin',
    desc: 'Elimina 8 goblins del bosque.',
    type: 'kill', target: 'goblin', need: 8, gold: 120, xp: 90, item: 'iron_sword'
  },
  {
    id: 'q3', name: 'Fragmentos de Cristal',
    desc: 'Reúne 3 fragmentos de cristal de la caverna.',
    type: 'collect', item: 'crystal_shard', need: 3, gold: 160, xp: 130, itemReward: 'steel_armor'
  },
  {
    id: 'q4', name: 'El Rey Caído',
    desc: 'Derrota al Rey Esqueleto en la cripta del este.',
    type: 'kill', target: 'boss', need: 1, gold: 500, xp: 400
  }
];

const SIDE_QUEST = {
  id: 's1', name: 'Hierbas para Lia',
  desc: 'Recoge 2 hierbas curativas del bosque.',
  need: 2, gold: 40, item: 'potion_s', itemQty: 3
};
