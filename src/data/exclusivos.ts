// Exclusivos de versión de cada juego. PokéAPI no tiene este dato, así que viene de
// https://bulbapedia.bulbagarden.net/wiki/Version-exclusive_Pok%C3%A9mon
// Nombres en inglés, como los da PokéAPI. "a" y "b" son las dos versiones del juego,
// en el mismo orden que `versiones` en src/lib/juegos.ts.

type Exclusivos = { a: string[]; b: string[] }

export const EXCLUSIVOS: Record<string, Exclusivos> = {
  // Escarlata (a) y Púrpura (b), juego base sin DLC
  paldea: {
    a: [
      'Larvitar', 'Pupitar', 'Tyranitar', 'Drifloon', 'Drifblim', 'Stunky', 'Skuntank',
      'Deino', 'Zweilous', 'Hydreigon', 'Skrelp', 'Dragalge', 'Oranguru', 'Stonjourner',
      'Armarouge', 'Great Tusk', 'Scream Tail', 'Brute Bonnet', 'Flutter Mane',
      'Slither Wing', 'Sandy Shocks', 'Roaring Moon', 'Koraidon', 'Walking Wake',
    ],
    b: [
      'Misdreavus', 'Mismagius', 'Bagon', 'Shelgon', 'Salamence', 'Gulpin', 'Swalot',
      'Clauncher', 'Clawitzer', 'Passimian', 'Eiscue', 'Dreepy', 'Drakloak', 'Dragapult',
      'Ceruledge', 'Iron Treads', 'Iron Bundle', 'Iron Hands', 'Iron Jugulis', 'Iron Moth',
      'Iron Thorns', 'Iron Valiant', 'Miraidon', 'Iron Leaves',
    ],
  },
  // Diamante Brillante (a) y Perla Reluciente (b)
  sinnoh: {
    a: [
      'Caterpie', 'Metapod', 'Butterfree', 'Ekans', 'Arbok', 'Growlithe', 'Arcanine', 'Seel',
      'Dewgong', 'Scyther', 'Electabuzz', 'Murkrow', 'Gligar', 'Elekid', 'Raikou', 'Entei',
      'Suicune', 'Larvitar', 'Pupitar', 'Tyranitar', 'Ho-Oh', 'Seedot', 'Nuzleaf', 'Shiftry',
      'Mawile', 'Zangoose', 'Solrock', 'Kecleon', 'Cranidos', 'Rampardos', 'Honchkrow',
      'Stunky', 'Skuntank', 'Gliscor', 'Dialga',
    ],
    b: [
      'Weedle', 'Kakuna', 'Beedrill', 'Sandshrew', 'Sandslash', 'Vulpix', 'Ninetales',
      'Slowpoke', 'Slowbro', 'Magmar', 'Pinsir', 'Articuno', 'Zapdos', 'Moltres', 'Misdreavus',
      'Teddiursa', 'Ursaring', 'Stantler', 'Magby', 'Lugia', 'Lotad', 'Lombre', 'Ludicolo',
      'Sableye', 'Seviper', 'Lunatone', 'Bagon', 'Shelgon', 'Salamence', 'Shieldon',
      'Bastiodon', 'Mismagius', 'Glameow', 'Purugly', 'Palkia',
    ],
  },
}
