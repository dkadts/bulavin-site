/* ─────────────────────────────────────────────────────
   MEDIA DATA — press articles & features about Yaroslav Bulavin
   To deploy: download images to site/data/media-images/
   and update the `image` paths to local references.
─────────────────────────────────────────────────────── */
window.MEDIA_DATA = {
  articles: [
    {
      id:            'bbc-2025',
      outlet:        'BBC News',
      date:          '24 Jul 2025',
      titleEn:       'Why the Russian who filmed the protests was expelled from Serbia',
      titleNative:   'Zašto je Rus koji je snimao proteste proteran iz Srbije',
      image:         'data/media-images/images.jpg',
      imageStyle:    'cover',
      imageFallback: '#1a0a08',
      imageAspect:   '5/4',
      url:           'https://www.bbc.com/serbian/articles/cglzl4n7n4go/lat',
      layout:        'left'
    },
    {
      id:            'aircrafts-2025',
      outlet:        'Air&Crafts',
      date:          'Jul 2025',
      titleEn:       'Not a hero, just the man who took the shot',
      titleNative:   'Yaroslav Bulavin — Air&Crafts documentary',
      image:         'https://i.ytimg.com/vi/FkVYFc7h5cg/hqdefault.jpg',
      imageFallback: '#1a1a2e',
      imageAspect:   '16/9',
      url:           'https://www.youtube.com/watch?v=FkVYFc7h5cg',
      layout:        'right'
    },
    {
      id:            'nova-2025',
      outlet:        'Nova.rs',
      date:          '28 Jul 2025',
      titleEn:       'We found the Russian expelled from Serbia for filming the protests',
      titleNative:   'Našli smo Rusa koji je proteran iz Srbije zbog protesta',
      excerpt:       '— Hvala vam, braćo Srbi, verujem da ćemo se još sresti',
      image:         'https://nova.rs/media/images/2025/11/1762940948_1753707806-15.-march-08.format-jpeg.width-500.jpg',
      imageFallback: '#c4b8ac',
      imageAspect:   '4/3',
      url:           'https://nova.rs/magazin/prica-se/nasli-smo-rusa-koji-je-proteran-iz-srbije-zbog-protesta-hvala-vam-braco-srbi-verujem-da-cemo-se-jos-sresti/',
      layout:        'left'
    },
    {
      id:            'vreme-2025',
      outlet:        'Vreme.com',
      date:          '22 Jul 2025',
      titleEn:       'Story of a Russian Photographer: Why I Was Banned from Entering Serbia for One Year',
      titleNative:   'Priča ruskog fotografa: Zašto sam dobio zabranu ulaska u Srbiju na godinu dana',
      image:         'data/media-images/hMBXXMRB_400x400.jpg',
      imageStyle:    'cover',
      imageFallback: '#c0302a',
      imageAspect:   '3/2',
      url:           'https://vreme.com/vesti/prica-ruskog-fotografa-zasto-sam-dobio-zabranu-ulaska-u-srbiju-na-godinu-dana/',
      layout:        'right'
    }
  ]
};
