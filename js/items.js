'use strict';

const ITEMS = {
  rusty_sword: { name: 'Espada Oxidada', kind: 'weapon', atk: 3, price: 20, desc: 'Mejor que las uñas.' },
  iron_sword: { name: 'Espada de Hierro', kind: 'weapon', atk: 7, price: 120, desc: 'Fiable y equilibrada.' },
  steel_sword: { name: 'Espada de Acero', kind: 'weapon', atk: 12, price: 320, desc: 'Forjada en Eldoria.' },
  flame_blade: { name: 'Hoja de Llamas', kind: 'weapon', atk: 19, price: 700, desc: 'Arde con fuego ancestral.' },
  cloth_armor: { name: 'Túnica de Tela', kind: 'armor', def: 1, price: 15, desc: 'Mejor que nada.' },
  leather_armor: { name: 'Armadura de Cuero', kind: 'armor', def: 3, price: 100, desc: 'Ligera y resistente.' },
  steel_armor: { name: 'Armadura de Acero', kind: 'armor', def: 6, price: 340, desc: 'Placas templadas.' },
  dragon_armor: { name: 'Malla Dracónica', kind: 'armor', def: 10, price: 850, desc: 'Escamas de leyenda.' },
  power_ring: { name: 'Anillo de Poder', kind: 'trinket', atk: 4, price: 260, desc: '+4 de ataque.' },
  life_amulet: { name: 'Amuleto Vital', kind: 'trinket', hp: 30, price: 300, desc: '+30 de vida máxima.' },
  potion_s: { name: 'Poción Pequeña', kind: 'consumable', heal: 40, price: 25, desc: 'Restaura 40 PV.' },
  potion_l: { name: 'Poción Grande', kind: 'consumable', heal: 100, price: 60, desc: 'Restaura 100 PV.' },
  ether: { name: 'Éter', kind: 'consumable', mana: 40, price: 45, desc: 'Restaura 40 PM.' },
  herb: { name: 'Hierba Curativa', kind: 'quest', desc: 'Para la aldeana Lia.' },
  crystal_shard: { name: 'Fragmento de Cristal', kind: 'quest', desc: 'Pulso de magia antigua.' }
};

const SHOP_STOCK = [
  'potion_s', 'potion_l', 'ether', 'leather_armor', 'steel_sword',
  'power_ring', 'life_amulet', 'flame_blade', 'dragon_armor'
];
