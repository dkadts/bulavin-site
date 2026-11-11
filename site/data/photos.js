// v36: print-shop фото отдаём с Cloudflare R2 public bucket bulavin-preview
// (тот же bucket что и wallpaper-preview, но prefix /prints/).
// Физические принты — приватная копия не нужна, заказ через WhatsApp/Telegram.
var R2_PRINTS = 'https://pub-9a90f315f4bf486f9d70082f9c37c59f.r2.dev/prints/';

var R2_PRINT_DOWNLOADS = 'https://pub-9a90f315f4bf486f9d70082f9c37c59f.r2.dev/print-downloads/';

window.PHOTOS_DATA = {
  filters: [
    { id: 'northern-lights', label: 'Northern Lights' },
    { id: 'etudes',          label: 'Etudes' },
    { id: 'russian-youth',   label: 'Russian Youth' },
    { id: 'swamps',          label: 'Swamps' },
    { id: 'puddle',          label: 'Puddle' },
    { id: 'belgrade',        label: 'Belgrade' },
    { id: 'montenegro',      label: 'Montenegro' },
    { id: 'nature-portraits',label: 'Nature Portraits' },
    { id: 'russian-north',   label: 'Russian North' },
    { id: 'sve-mir',         label: 'SVE MIR' }
  ],
  collections: [

    /* ── Northern Lights ─────────────────────────── */
    {
      id: 'northern-lights',
      label: 'Northern Lights',
      rows: [
        { layout: 'h-h', photos: [
          { id: 'nor_01_ring',    title: 'Ring',
            src: R2_PRINTS + 'nor_01_ring.webp' },
          { id: 'nor_02_Loznica', title: 'Loznica',
            src: R2_PRINTS + 'nor_02_Loznica.webp' }
        ]},
        { layout: 'h-v', photos: [
          { id: 'nor_03_light', title: 'Light',
            src: R2_PRINTS + 'nor_03_light.webp' },
          { id: 'nor_05_abyss', title: 'Abyss',
            src: R2_PRINTS + 'nor_05_abyss.webp' }
        ]},
        { layout: 'v-h', photos: [
          { id: 'nor_06_schaman',   title: 'Shaman',
            src: R2_PRINTS + 'nor_06_schaman.webp' },
          { id: 'nor_04_stargazer', title: 'Stargazer',
            src: R2_PRINTS + 'nor_04_stargazer.webp' }
        ]},
        { layout: 'h-v', photos: [
          { id: 'nor_07_Gucevo',  title: 'Gucevo',
            src: R2_PRINTS + 'nor_07_Gucevo.webp' },
          { id: 'nor_07_endless', title: 'Endless',
            src: R2_PRINTS + 'nor_07_endless.webp' }
        ]}
      ]
    },

    /* ── Etudes ──────────────────────────────────── */
    {
      id: 'etudes',
      label: 'Etudes',
      rows: [
        { layout: 'h-h', photos: [
          { id: 'bw_01_air_of_youth', title: 'Air of Youth',
            src: R2_PRINTS + 'bw_01_air_of_youth.webp' },
          { id: 'bw_11_piligrims',    title: 'Pilgrims',
            src: R2_PRINTS + 'bw_11_piligrims.webp' }
        ]},
        { layout: 'v-v-v', photos: [
          { id: 'bw_02_penelope',   title: 'Penelope',
            src: R2_PRINTS + 'bw_02_penelope.webp' },
          { id: 'bw_03_rain',       title: 'Rain',
            src: R2_PRINTS + 'bw_03_rain.webp' },
          { id: 'bw_04_generation', title: 'Generation',
            src: R2_PRINTS + 'bw_04_generation.webp' }
        ]},
        { layout: 'h-h', photos: [
          { id: 'bw_12_sky',   title: 'Sky',
            src: R2_PRINTS + 'bw_12_sky.webp' },
          { id: 'bw_13_spots', title: 'Spots',
            src: R2_PRINTS + 'bw_13_spots.webp' }
        ]},
        { layout: 'v-v-v', photos: [
          { id: 'bw_05_fuckme', title: 'Fuckme',
            src: R2_PRINTS + 'bw_05_fuckme.webp' },
          { id: 'bw_06_corner', title: 'Corner',
            src: R2_PRINTS + 'bw_06_corner.webp' },
          { id: 'bw_10_storm',  title: 'Storm',
            src: R2_PRINTS + 'bw_10_storm.webp' }
        ]},
        { layout: 'h-h', photos: [
          { id: 'bw_14_far',  title: 'Far',
            src: R2_PRINTS + 'bw_14_far.webp' },
          { id: 'bw_15_tree', title: 'Tree',
            src: R2_PRINTS + 'bw_15_tree.webp' }
        ]},
        { layout: 'h-v', photos: [
          { id: 'bw_16_moscow', title: 'Moscow',
            src: R2_PRINTS + 'bw_16_moscow.webp' },
          { id: 'bw_08_spot',   title: 'Spot',
            src: R2_PRINTS + 'bw_08_spot.webp' }
        ]},
        { layout: 'full', photos: [
          { id: 'bw_17_kids', title: 'Kids',
            src: R2_PRINTS + 'bw_17_kids.webp' }
        ]}
      ]
    },

    /* ── Russian Youth ───────────────────────────── */
    {
      id: 'russian-youth',
      label: 'Russian Youth',
      rows: [
        { layout: 'h-h', photos: [
          { id: 'com_01_grandad_s_kitchen', title: "Grandad's Kitchen",
            src: R2_PRINTS + 'com_01_grandad_s_kitchen.webp' },
          { id: 'com_02_actress_1', title: 'Actress I',
            src: R2_PRINTS + 'com_02_actress_1.webp' }
        ]},
        { layout: 'h-h', photos: [
          { id: 'com_03_actress_2',         title: 'Actress II',
            src: R2_PRINTS + 'com_03_actress_2.webp' },
          { id: 'com_04_petersburg_s_dream', title: "Petersburg's Dream",
            src: R2_PRINTS + 'com_04_petersburg_s_dream.webp' }
        ]},
        { layout: 'h-h', photos: [
          { id: 'com_05_barbie_queen', title: 'Barbie Queen',
            src: R2_PRINTS + 'com_05_barbie_queen.webp' },
          { id: 'com_06_actress_3',   title: 'Actress III',
            src: R2_PRINTS + 'com_06_actress_3.webp' }
        ]},
        { layout: 'h-h', photos: [
          { id: 'com_07_morning',         title: 'Morning',
            src: R2_PRINTS + 'com_07_morning.webp' },
          { id: 'com_08_appartment_1003', title: 'Appartment 1003',
            src: R2_PRINTS + 'com_08_appartment_1003.webp' }
        ]},
        { layout: 'h-h', photos: [
          { id: 'com_09_love_first', title: 'Love First',
            src: R2_PRINTS + 'com_09_love_first.webp' },
          { id: 'com_10_game_over',  title: 'Game Over',
            src: R2_PRINTS + 'com_10_game_over.webp' }
        ]}
      ]
    },

    /* ── Swamps ──────────────────────────────────── */
    {
      id: 'swamps',
      label: 'Swamps',
      rows: [
        { layout: 'h-h', photos: [
          { id: 'swamp_01_guardian',  title: 'Guardian',
            src: R2_PRINTS + 'swamp_01_guardian.webp' },
          { id: 'swamp_02_inversion', title: 'Inversion',
            src: R2_PRINTS + 'swamp_02_inversion.webp' }
        ]},
        { layout: 'h-v', photos: [
          { id: 'swamp_05_drop',    title: 'Drop',
            src: R2_PRINTS + 'swamp_05_drop.webp' },
          { id: 'swamp_03_madonna', title: 'Madonna',
            src: R2_PRINTS + 'swamp_03_madonna.webp' }
        ]},
        { layout: 'h-h', photos: [
          { id: 'swamp_06_dinosaurs', title: 'Dinosaurs',
            src: R2_PRINTS + 'swamp_06_dinosaurs.webp' },
          { id: 'swamp_07_pearls',    title: 'Pearls',
            src: R2_PRINTS + 'swamp_07_pearls.webp' }
        ]},
        { layout: 'v-h', photos: [
          { id: 'swamp_09_heart', title: 'Heart',
            src: R2_PRINTS + 'swamp_09_heart.webp' },
          { id: 'swamp_08_domes', title: 'Domes',
            src: R2_PRINTS + 'swamp_08_domes.webp' }
        ]}
      ]
    },

    /* ── Puddle ──────────────────────────────────── */
    {
      id: 'puddle',
      label: 'Puddle',
      rows: [
        { layout: 'h-h', photos: [
          { id: 'puddle_01_stranger', title: 'Stranger',
            src: R2_PRINTS + 'puddle_01_stranger.webp' },
          { id: 'puddle_03_bio',      title: 'Bio',
            src: R2_PRINTS + 'puddle_03_bio.webp' }
        ]},
        { layout: 'h-v', photos: [
          { id: 'puddle_04_alien', title: 'Alien',
            src: R2_PRINTS + 'puddle_04_alien.webp' },
          { id: 'puddle_02_tree',  title: 'Tree',
            src: R2_PRINTS + 'puddle_02_tree.webp' }
        ]},
        { layout: 'h-h', photos: [
          { id: 'puddle_05_arc',    title: 'Arc',
            src: R2_PRINTS + 'puddle_05_arc.webp' },
          { id: 'puddle_06_forest', title: 'Forest',
            src: R2_PRINTS + 'puddle_06_forest.webp' }
        ]},
        { layout: 'v-h', photos: [
          { id: 'puddle_07_green_giant', title: 'Green Giant',
            src: R2_PRINTS + 'puddle_07_green_giant.webp' },
          { id: 'puddle_08_alien_world', title: 'Alien World',
            src: R2_PRINTS + 'puddle_08_alien_world.webp' }
        ]}
      ]
    },

    /* ── Belgrade ────────────────────────────────── */
    {
      id: 'belgrade',
      label: 'Belgrade',
      rows: [
        { layout: 'h-h', photos: [
          { id: 'bel_01_neon', title: 'Neon',
            src: R2_PRINTS + 'bel_01_neon.webp' },
          { id: 'beL_02_rain', title: 'Rain',
            src: R2_PRINTS + 'beL_02_rain.webp' }
        ]},
        { layout: 'h-h', photos: [
          { id: 'beL_03_storm',  title: 'Storm',
            src: R2_PRINTS + 'beL_03_storm.webp' },
          { id: 'beL_04_strkie', title: 'Strike',
            src: R2_PRINTS + 'beL_04_strkie.webp' }
        ]},
        { layout: 'h-h', photos: [
          { id: 'bel_05_rabbit', title: 'Rabbit',
            src: R2_PRINTS + 'bel_05_rabbit.webp' },
          { id: 'bel_06_kula2',  title: 'Kula',
            src: R2_PRINTS + 'bel_06_kula2.webp' }
        ]},
        { layout: 'full', photos: [
          { id: 'bel_07_rabbit_2', title: 'Rabbit II',
            src: R2_PRINTS + 'bel_07_rabbit_2.webp' }
        ]}
      ]
    },

    /* ── Montenegro ──────────────────────────────── */
    {
      id: 'montenegro',
      label: 'Montenegro',
      rows: [
        { layout: 'h-h', photos: [
          { id: 'mn_01_wildfire',  title: 'Wildfire',
            src: R2_PRINTS + 'mn_01_wildfire.webp' },
          { id: 'mn_02_lightning', title: 'Lightning',
            src: R2_PRINTS + 'mn_02_lightning.webp' }
        ]},
        { layout: 'h-h', photos: [
          { id: 'mn_03_aurora_Bar',    title: 'Aurora, Bar',
            src: R2_PRINTS + 'mn_03_aurora_Bar.webp' },
          { id: 'mn_04_aurora_Skadar', title: 'Aurora, Skadar',
            src: R2_PRINTS + 'mn_04_aurora_Skadar.webp' }
        ]},
        { layout: 'h-v', photos: [
          { id: 'mn_06_halo', title: 'Halo',
            src: R2_PRINTS + 'mn_06_halo.webp' },
          { id: 'mn_05_moon', title: 'Moon',
            src: R2_PRINTS + 'mn_05_moon.webp' }
        ]}
      ]
    },

    /* ── Nature Portraits ────────────────────────── */
    {
      id: 'nature-portraits',
      label: 'Nature Portraits',
      rows: [
        { layout: 'h-h', photos: [
          { id: 'portrait_01_witch',       title: 'Witch',
            src: R2_PRINTS + 'portrait_01_witch.webp' },
          { id: 'portrait_02_white_night', title: 'White Night',
            src: R2_PRINTS + 'portrait_02_white_night.webp' }
        ]},
        { layout: 'full', photos: [
          { id: 'portrait_03_strange_story', title: 'Strange Story',
            src: R2_PRINTS + 'portrait_03_strange_story.webp' }
        ]}
      ]
    },

    /* ── Russian North ───────────────────────────── */
    {
      id: 'russian-north',
      label: 'Russian North',
      rows: [
        { layout: 'h-h', photos: [
          { id: 'north_01_visitor',   title: 'Visitor',
            src: R2_PRINTS + 'north_01_visitor.webp' },
          { id: 'north_02_graveyard', title: 'Graveyard',
            src: R2_PRINTS + 'north_02_graveyard.webp' }
        ]},
        { layout: 'h-h', photos: [
          { id: 'north_03_whale',   title: 'Whale',
            src: R2_PRINTS + 'north_03_whale.webp' },
          { id: 'north_04_waiting', title: 'Waiting',
            src: R2_PRINTS + 'north_04_waiting.webp' }
        ]},
        { layout: 'full', photos: [
          { id: 'north_05_leviathan', title: 'Leviathan',
            src: R2_PRINTS + 'north_05_leviathan.webp' }
        ]}
      ]
    },
    {
      id: 'sve-mir',
      label: 'SVE MIR',
      desc: window.WALLPAPERS_DATA?.items.find(function (item) { return item.collection === 'sve-mir'; })?.desc,
      rows: [
        { layout: 'full', photos: [
          { id: 'sve-mir-print', title: 'SVE MIR',
            src: R2_PRINTS + 'sve-mir.webp',
            downloadUrl: R2_PRINT_DOWNLOADS + 'sve-mir.jpg' }
        ]},
        { layout: 'h-h', photos: [
          { id: 'sve-mir-15-march-01', title: '15 March 01',
            src: R2_PRINTS + 'sve-mir-15-march-01.webp',
            downloadUrl: R2_PRINT_DOWNLOADS + 'sve-mir-15-march-01.jpg' },
          { id: 'sve-mir-15-march-02', title: '15 March 02',
            src: R2_PRINTS + 'sve-mir-15-march-02.webp',
            downloadUrl: R2_PRINT_DOWNLOADS + 'sve-mir-15-march-02.jpg' }
        ]},
        { layout: 'h-h', photos: [
          { id: 'sve-mir-15-march-03', title: '15 March 03',
            src: R2_PRINTS + 'sve-mir-15-march-03.webp',
            downloadUrl: R2_PRINT_DOWNLOADS + 'sve-mir-15-march-03.jpg' },
          { id: 'sve-mir-15-march-04', title: '15 March 04',
            src: R2_PRINTS + 'sve-mir-15-march-04.webp',
            downloadUrl: R2_PRINT_DOWNLOADS + 'sve-mir-15-march-04.jpg' }
        ]},
        { layout: 'h-h', photos: [
          { id: 'sve-mir-15-march-05', title: '15 March 05',
            src: R2_PRINTS + 'sve-mir-15-march-05.webp',
            downloadUrl: R2_PRINT_DOWNLOADS + 'sve-mir-15-march-05.jpg' },
          { id: 'sve-mir-25-oct-2026', title: '25 Oct 2026',
            src: R2_PRINTS + 'sve-mir-25-oct-2026.webp',
            downloadUrl: R2_PRINT_DOWNLOADS + 'sve-mir-25-oct-2026.jpg' }
        ]}
      ]
    }

  ]
};
