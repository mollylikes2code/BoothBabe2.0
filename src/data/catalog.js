// src/data/catalog.js
// Seed data for types + fabrics (no Misc here; useCatalog will add it if missing)

export const PRODUCT_TYPES = [
  { id: "buttons",   name: "Buttons",   defaultPrice: 2,  requiresFabric: false },
  { id: "scrunchie", name: "Scrunchie", defaultPrice: 5,  requiresFabric: true  },
  { id: "pouch",     name: "Pouch",     defaultPrice: 10, requiresFabric: true  },
  { id: "keychain",  name: "Keychain",  defaultPrice: 5,  requiresFabric: false },
];

export const FABRIC_SERIES = [
  {
    id: "pokemon",
    name: "Pokemon",
    fabrics: [
      { id: "poke01", name: "Pikachu Stars" },
      { id: "poke02", name: "Charmander Flames" },
    ],
  },
  {
    id: "space",
    name: "Space",
    fabrics: [
      { id: "space01", name: "Galaxy Purple" },
      { id: "space02", name: "Nebula Pink" },
    ],
  },
];
