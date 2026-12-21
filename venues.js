// Shanghai venue guide. See SOURCES.md.
const City = {
  asOf: '2026-12-21',
  directions: {
    keys: ['ins', 'tx', '1210', '240', '1163', '24', '926', '864', '650', '525', '630', '1136'],
    geo: {
      24: [121.44817, 31.219267],
      240: [121.432494, 31.207703],
      525: [121.445043, 31.237826],
      630: [121.448296, 31.2123],
      650: [121.474557, 31.227658],
      864: [121.445815, 31.2362],
      926: [121.452389, 31.223339],
      1136: [121.45046, 31.236326],
      1163: [121.45681, 31.242349],
      1210: [121.443309, 31.208819],
      ins: [121.465703, 31.219791],
      tx: [121.463714, 31.222039],
    },
    meters: [
      [0, 701.5, 2965.9, 4039.9, 3318.5, 2341.7, 2066.8, 3660, 1559.7, 3849, 2280.6, 3434.9],
      [701.5, 0, 2784.1, 3858.2, 2984.1, 1721.9, 1473.1, 3007.1, 1285.4, 3196.1, 2098.9, 2781.9],
      [2965.9, 2784.1, 0, 1604.6, 5050.7, 1510.7, 2339.3, 3880.7, 4037.8, 4006.8, 818.4, 4366.7],
      [4039.9, 3858.2, 1604.6, 0, 5805.9, 2325.3, 3067.9, 4436.3, 5294.5, 4630.5, 1901.6, 4813.6],
      [3318.5, 2984.1, 5050.7, 5805.9, 0, 3480.6, 2812.5, 1453.8, 3005.9, 1476, 4365.4, 1103],
      [2341.7, 1721.9, 1510.7, 2325.3, 3480.6, 0, 742.7, 2453.4, 2969.2, 2641.8, 1038.5, 2733.6],
      [2066.8, 1473.1, 2339.3, 3067.9, 2812.5, 742.7, 0, 1618.7, 2523.8, 1807.7, 1654, 1978.1],
      [3660, 3007.1, 3880.7, 4436.3, 1453.8, 2453.4, 1618.7, 0, 3734.8, 189, 3407.6, 490.3],
      [1559.7, 1285.4, 4037.8, 5294.5, 3005.9, 2969.2, 2523.8, 3734.8, 0, 3923.8, 3352.5, 3447.1],
      [3849, 3196.1, 4006.8, 4630.5, 1476, 2641.8, 1807.7, 189, 3923.8, 0, 3596, 679.3],
      [2280.6, 2098.9, 818.4, 1901.6, 4365.4, 1038.5, 1654, 3407.6, 3352.5, 3596, 0, 3681.4],
      [3434.9, 2781.9, 4366.7, 4813.6, 1103, 2733.6, 1978.1, 490.3, 3447.1, 679.3, 3681.4, 0],
    ],
    seconds: [
      [0, 563.2, 2380.6, 3248, 2661.5, 1881.2, 1663.4, 2935.9, 1272.1, 3087.1, 1832.4, 2759.8],
      [563.2, 0, 2237.2, 3104.6, 2393.6, 1383.5, 1184.2, 2413.5, 1054.5, 2564.7, 1689, 2237.4],
      [2380.6, 2237.2, 0, 1287.4, 4060.5, 1216.8, 1879.3, 3120, 3262.5, 3221.1, 654.5, 3513.3],
      [3248, 3104.6, 1287.4, 0, 4668.7, 1868.1, 2468.4, 3558.9, 4267.2, 3722.2, 1529.2, 3860.7],
      [2661.5, 2393.6, 4060.5, 4668.7, 0, 2800.6, 2262, 1162.9, 2408.2, 1180.7, 3512.3, 882.4],
      [1881.2, 1383.5, 1216.8, 1868.1, 2800.6, 0, 600.3, 1967, 2399.1, 2117.6, 830.7, 2190.8],
      [1663.4, 1184.2, 1879.3, 2468.4, 2262, 600.3, 0, 1297.3, 2042.6, 1448.5, 1331.1, 1584.4],
      [2935.9, 2413.5, 3120, 3558.9, 1162.9, 1967, 1297.3, 0, 3010, 151.2, 2730.3, 392.4],
      [1272.1, 1054.5, 3262.5, 4267.2, 2408.2, 2399.1, 2042.6, 3010, 0, 3161.2, 2714.3, 2783.6],
      [3087.1, 2564.7, 3221.1, 3722.2, 1180.7, 2117.6, 1448.5, 151.2, 3161.2, 0, 2880.9, 543.6],
      [1832.4, 1689, 654.5, 1529.2, 3512.3, 830.7, 1331.1, 2730.3, 2714.3, 2880.9, 0, 2965.1],
      [2759.8, 2237.4, 3513.3, 3860.7, 882.4, 2190.8, 1584.4, 392.4, 2783.6, 543.6, 2965.1, 0],
    ],
  },
  rows: [
    {
      num: 567,
      name: 'HUSH',
      cn: '哈嘘',
      aliases: ['Hush Shanghai', 'HUSH CLUB', 'INS', 'INS LAND', '复兴公园', '新乐园', '复兴乐园'],
      road: ['雁荡路109号 INS 2F', '2F, INS, 109 Yandang Rd'],
      district: 'hp',
      kind: 'club',
      music: ['Hip-Hop', 'R&B', 'Trap', 'Drill'],
      visual: ['dim', 'neon'],
      intent: ['dance'],
      join: ['dj'],
      price: [251, 400],
      hours: [
        {
          days: '0123456',
          open: 1320,
          close: 240,
        },
      ],
      anchor: 'ins',
      links: [
        'https://english.shanghai.gov.cn/en-PlanANightOut/20260807/703ec1e442164ff6b1a92edc1dc32f43.html',
        'https://www.smartshanghai.com/venue/28730/hush_ins',
        'https://unight.ai/en/shanghai/venues/567-hush',
      ],
      pics: [
        {
          file: '567.webp',
          source: 'https://unight.ai/en/shanghai/venues/567-hush',
        },
        {
          file: '567-2.webp',
          source:
            'https://english.shanghai.gov.cn/en-PlanANightOut/20260807/703ec1e442164ff6b1a92edc1dc32f43.html',
        },
      ],
      description: [
        '二楼听嘻哈。Trap 的低音压着拍子，笛声从鼓点的缝隙里钻出来。',
        'Hip-hop and R&B share the floor with the heavier bass of trap and drill.',
      ],
    },
    {
      num: 566,
      name: 'RADi',
      cn: '瑞迪',
      aliases: ['瑞丽', 'RADI Shanghai', 'INS', 'INS LAND', '复兴公园', '新乐园', '复兴乐园'],
      road: ['雁荡路109号 INS 3F', '3F, INS, 109 Yandang Rd'],
      district: 'hp',
      kind: 'club',
      music: ['EDM', 'House', 'Pop'],
      visual: ['neon', 'open'],
      intent: ['dance'],
      join: ['dj'],
      price: [251, 400],
      hours: [
        {
          days: '0123456',
          open: 1320,
          close: 360,
        },
      ],
      anchor: 'ins',
      links: [
        'https://english.shanghai.gov.cn/en-PlanANightOut/20260810/93a10021cb334af39fa14f81865f9cd5.html',
        'https://unight.ai/en/shanghai/venues/566-radi',
      ],
      pics: [
        {
          file: '566.webp',
          source: 'https://unight.ai/en/shanghai/venues/566-radi',
        },
        {
          file: '566-2.webp',
          source:
            'https://english.shanghai.gov.cn/en-PlanANightOut/20260810/93a10021cb334af39fa14f81865f9cd5.html',
        },
      ],
      description: [
        '喜欢舞曲里突然抬起来的那段旋律，就上三楼。RADi 的灯光和大屏跟着 DJ 一起切换。',
        'A late-night dance floor with large-scale light and video cues set to EDM and house.',
      ],
    },
    {
      num: 565,
      name: 'La Fin',
      cn: '拉芬',
      aliases: ['Lafin', 'LaFin Shanghai', 'INS', 'INS LAND', '复兴公园', '新乐园', '复兴乐园'],
      road: ['雁荡路109号 INS 6F', '6F, INS, 109 Yandang Rd'],
      district: 'hp',
      kind: 'club',
      music: ['Hip-Hop', 'Pop'],
      visual: ['dim', 'neon'],
      intent: ['dance'],
      join: ['dj'],
      price: [251, 400],
      hours: [
        {
          days: '0123456',
          open: 1260,
          close: 240,
        },
      ],
      anchor: 'ins',
      links: [
        'https://www.smartshanghai.com/venue/28731/la_fin_ins',
        'https://unight.ai/en/shanghai/venues/565-la-fin',
      ],
      pics: [
        {
          file: '565.webp',
          source: 'https://unight.ai/en/shanghai/venues/565-la-fin',
        },
      ],
      description: [
        '穿过六楼的红色走廊，舞池里放的是嘻哈和流行热单。',
        'Red corridors lead to a sixth-floor club with hip-hop and chart pop on rotation.',
      ],
    },
    {
      num: 504,
      name: 'ABYSS',
      cn: '深渊',
      aliases: ['ABY’SS', 'Abyss Club', 'Abyss Shanghai', 'TX淮海'],
      road: ['淮海中路523号 TX淮海 B1', 'B1, TX Huaihai, 523 Huaihai Middle Rd'],
      district: 'hp',
      kind: 'club',
      music: ['Techno', 'Hard Techno', 'Trance'],
      visual: ['dim', 'open'],
      intent: ['dance'],
      join: ['dj'],
      price: null,
      hours: [],
      anchor: 'tx',
      links: [
        'https://www.smartshanghai.com/venue/22902/downtownhall_151_julu_lu',
        'https://www.smartshanghai.com/articles/nightlife/the-shanghai-clubbing-guide-december-2026',
        'https://ra.co/clubs/210425',
        'https://unight.ai/en/shanghai/venues/504-aby-ss-shanghai',
      ],
      pics: [
        {
          file: '504.webp',
          source: 'https://unight.ai/en/shanghai/venues/504-aby-ss-shanghai',
        },
        {
          file: '504-2.webp',
          source: 'https://unight.ai/en/shanghai/venues/504-aby-ss-shanghai',
        },
      ],
      description: [
        'TX 淮海地下的硬派舞池。这里过去常放高速 Techno 和 Trance。',
        'A basement room at TX Huaihai with a history of fast techno and trance.',
      ],
    },
    {
      num: 1210,
      name: 'JZ Club',
      cn: '爵士酒吧',
      aliases: ['JZ', '爵士俱乐部', '衡山8号'],
      road: ['衡山路8号 水塔广场 B1', 'B1, Water Tower Plaza, 8 Hengshan Rd'],
      district: 'xh',
      kind: 'musicBar',
      music: ['Jazz', 'Soul'],
      visual: ['warm', 'dim'],
      intent: ['live'],
      join: ['stage'],
      price: [120, 250],
      hours: [
        {
          days: '1',
          open: 1200,
          close: 30,
        },
        {
          days: '234',
          open: 1140,
          close: 0,
        },
        {
          days: '56',
          open: 1110,
          close: 90,
        },
        {
          days: '0',
          open: 1110,
          close: 30,
        },
      ],
      anchor: '1210',
      links: [
        'https://english.shanghai.gov.cn/en-PlanANightOut/20260810/1ca8c5e3a81c46c195b663af6dc88b6e.html',
        'https://unight.ai/en/shanghai/venues/1210-jz-club',
      ],
      pics: [
        {
          file: '1210.webp',
          source:
            'https://english.shanghai.gov.cn/en-PlanANightOut/20260810/1ca8c5e3a81c46c195b663af6dc88b6e.html',
        },
        {
          file: '1210-2.webp',
          source: 'https://unight.ai/en/shanghai/venues/1210-jz-club',
        },
      ],
      description: [
        '衡山路水塔广场的地下藏着一座爵士舞台。今晚先从一段萨克斯听起。',
        'A jazz stage beneath Water Tower Plaza. Start with a bright, quick saxophone line.',
      ],
    },
    {
      num: 24,
      name: 'Le Baron',
      cn: '男爵',
      aliases: ['LeBaron', '武金世纪大厦'],
      road: ['富民路291号2楼', '2F, 291 Fumin Rd'],
      district: 'ja',
      kind: 'club',
      music: ['House', 'Hip-Hop', 'Pop'],
      visual: ['neon', 'dim'],
      intent: ['dance'],
      join: ['dj'],
      price: [251, 400],
      hours: [
        {
          days: '34560',
          open: 1320,
          close: 270,
        },
      ],
      anchor: '24',
      links: [
        'https://www.smartshanghai.com/venue/31661/le_baron',
        'https://unight.ai/en/shanghai/venues/24-le-baron',
      ],
      pics: [
        {
          file: '24.webp',
          source: 'https://unight.ai/en/shanghai/venues/24-le-baron',
        },
        {
          file: '24-2.webp',
          source: 'https://unight.ai/en/shanghai/venues/24-le-baron',
        },
      ],
      description: [
        '红黑色卡座围着舞池，DJ 在 House、嘻哈和流行之间切换。',
        'A red-and-black room with booths, switching between house, hip-hop and chart music.',
      ],
    },
    {
      num: 1163,
      name: 'Backdrop Vinyl',
      cn: '黑胶听音酒吧',
      aliases: ['BackDrop', '黑胶唱片'],
      road: ['南苏州路1455号2号楼101室', '101, Bldg 2, 1455 S. Suzhou Rd'],
      district: 'ja',
      kind: 'bar',
      music: ['R&B', 'Jazz', 'Rock', 'Pop'],
      visual: ['warm', 'dim'],
      intent: ['talk', 'live'],
      join: ['vinyl'],
      price: [120, 250],
      hours: [
        {
          days: '134560',
          open: 1140,
          close: 120,
        },
      ],
      anchor: '1163',
      links: [
        'https://english.shanghai.gov.cn/en-PlanANightOut/20260807/703ec1e442164ff6b1a92edc1dc32f43.html',
        'https://unight.ai/en/shanghai/venues/1163-backdrop-vinyl',
      ],
      pics: [
        {
          file: '1163.webp',
          source:
            'https://english.shanghai.gov.cn/en-PlanANightOut/20260807/703ec1e442164ff6b1a92edc1dc32f43.html',
        },
        {
          file: '1163-2.webp',
          source: 'https://unight.ai/en/shanghai/venues/1163-backdrop-vinyl',
        },
      ],
      description: [
        '沿南苏州路走到唱片架前。白天听黑胶，晚上坐在吧台喝一杯。',
        'A daytime record listening room turns into a cocktail bar in the evening. The collection spans jazz, rock, R&B and pop.',
      ],
    },
    {
      num: 615,
      name: 'KZ Shanghai',
      cn: 'KZ',
      aliases: ['KZ Live', 'INS', 'INS LAND', '复兴公园', '新乐园', '复兴乐园'],
      road: ['雁荡路109号 INS 3F', '3F, INS, 109 Yandang Rd'],
      district: 'hp',
      kind: 'musicBar',
      music: ['Pop', 'K-Pop'],
      visual: ['neon', 'open'],
      intent: ['live', 'dance'],
      join: ['stage'],
      price: [null, 120],
      hours: [
        {
          days: '0123456',
          open: 1200,
          close: 240,
        },
      ],
      anchor: 'ins',
      links: [
        'https://kz-shanghai.com/contact',
        'https://english.shanghai.gov.cn/en-PlanANightOut/20260807/703ec1e442164ff6b1a92edc1dc32f43.html',
        'https://unight.ai/en/shanghai/venues/615-kz-shanghai',
      ],
      pics: [
        {
          file: '615.webp',
          source:
            'https://english.shanghai.gov.cn/en-PlanANightOut/20260807/703ec1e442164ff6b1a92edc1dc32f43.html',
        },
        {
          file: '615-2.webp',
          source: 'https://unight.ai/en/shanghai/venues/615-kz-shanghai',
        },
      ],
      description: [
        '驻唱和 DJ 轮流上台，从华语金曲唱到欧美流行和 K-Pop。',
        'Live singers and DJs take turns with Mandopop, international hits and K-pop.',
      ],
    },
    {
      num: 612,
      name: 'Dirty House',
      cn: 'Dirty',
      aliases: ['脏房子', 'INS', 'INS LAND', '复兴公园', '新乐园', '复兴乐园'],
      road: ['雁荡路109号 INS 4F', '4F, INS, 109 Yandang Rd'],
      district: 'hp',
      kind: 'club',
      music: ['Techno', 'House'],
      visual: ['dim'],
      intent: ['dance'],
      join: ['dj'],
      price: [120, 250],
      hours: [
        {
          days: '560',
          open: 1320,
          close: 300,
        },
      ],
      anchor: 'ins',
      links: [
        'https://english.shanghai.gov.cn/en-PlanANightOut/20260810/93a10021cb334af39fa14f81865f9cd5.html',
        'https://www.smartshanghai.com/venue/31827/dirty_house',
        'https://unight.ai/en/shanghai/venues/612-dirty-house',
      ],
      pics: [
        {
          file: '612.webp',
          source: 'https://unight.ai/en/shanghai/venues/612-dirty-house',
        },
        {
          file: '612-2.webp',
          source:
            'https://english.shanghai.gov.cn/en-PlanANightOut/20260810/93a10021cb334af39fa14f81865f9cd5.html',
        },
      ],
      description: [
        '四楼灯光压得很低，舞池里是连续的四拍底鼓和一层层叠进来的合成器。',
        'Low lighting draws attention to the sound system and a program centered on techno and house.',
      ],
    },
    {
      num: 240,
      name: 'Heyday',
      cn: '爵士年代',
      aliases: ['Heyday Jazz Bar'],
      road: ['泰安路50号', '50 Tai’an Rd'],
      district: 'xh',
      kind: 'musicBar',
      music: ['Jazz'],
      visual: ['warm', 'dim'],
      intent: ['live', 'talk'],
      join: ['stage'],
      price: [251, 400],
      hours: [
        {
          days: '0123456',
          open: 1170,
          close: 120,
        },
      ],
      anchor: '240',
      links: [
        'https://www.smartshanghai.com/venue/11890/heyday',
        'https://unight.ai/en/shanghai/venues/240-heyday-jazz-bar',
      ],
      pics: [
        {
          file: '240.webp',
          source: 'https://unight.ai/en/shanghai/venues/240-heyday-jazz-bar',
        },
        {
          file: '240-2.webp',
          source: 'https://unight.ai/en/shanghai/venues/240-heyday-jazz-bar',
        },
      ],
      description: [
        '泰安路的小爵士吧。找张靠近舞台的桌子，听歌手和乐队一来一回。',
        'An intimate Tai’an Road jazz bar with singers backed by a live band.',
      ],
    },
    {
      num: 650,
      name: 'MAX Club',
      cn: 'MAX',
      aliases: ['迈克斯', 'Max Shanghai'],
      road: ['淮海中路98号2楼', '2F, 98 Huaihai Middle Rd'],
      district: 'hp',
      kind: 'club',
      music: ['EDM', 'House'],
      visual: ['neon', 'open'],
      intent: ['dance'],
      join: ['dj'],
      price: [400, null],
      hours: [
        {
          days: '0123456',
          open: 1290,
          close: 360,
        },
      ],
      anchor: '650',
      links: [
        'https://www.smartshanghai.com/venue/34461/max_club',
        'https://unight.ai/en/shanghai/venues/650-max',
      ],
      pics: [
        {
          file: '650.webp',
          source: 'https://unight.ai/en/shanghai/venues/650-max',
        },
        {
          file: '650-2.webp',
          source: 'https://unight.ai/en/shanghai/venues/650-max',
        },
      ],
      description: [
        '环形灯阵下是整片舞池。想跟着大段电子旋律一起跳，可以把这里留到后半夜。',
        'A large floor under rings of lights, built for late-night EDM sets.',
      ],
    },
    {
      num: 1136,
      name: 'Black Note',
      cn: '黑胶唱片爵士酒吧',
      aliases: ['BlackNote'],
      road: ['昌化路46号2楼', '2F, 46 Changhua Rd'],
      district: 'ja',
      kind: 'bar',
      music: ['Jazz'],
      visual: ['warm', 'dim'],
      intent: ['talk', 'live'],
      join: ['vinyl', 'stage'],
      price: [120, 250],
      hours: [
        {
          days: '0123456',
          open: 1140,
          close: 120,
        },
      ],
      anchor: '1136',
      links: [
        'https://www.trip.com/restaurant/china/shanghai/detail/restaurant-143190613/',
        'https://unight.ai/en/shanghai/venues/1136-black-note',
      ],
      pics: [
        {
          file: '1136.webp',
          source: 'https://unight.ai/en/shanghai/venues/1136-black-note',
        },
        {
          file: '1136-2.webp',
          source: 'https://unight.ai/en/shanghai/venues/1136-black-note',
        },
      ],
      description: [
        '昌化路二楼，唱片架、暖黄的灯和一小段爵士。聊累了就听会儿琴。',
        'Vinyl selections, amber light and jazz in a small room. Live sessions vary by date.',
      ],
    },
    {
      num: 613,
      name: 'Culture Club',
      cn: 'Culture',
      aliases: ['文化俱乐部', 'INS', 'INS LAND', '复兴公园', '新乐园', '复兴乐园'],
      road: ['雁荡路109号 INS 4F', '4F, INS, 109 Yandang Rd'],
      district: 'hp',
      kind: 'club',
      music: ['Pop', 'K-Pop', 'EDM'],
      visual: ['neon', 'open'],
      intent: ['dance'],
      join: ['dj'],
      price: [120, 250],
      hours: [
        {
          days: '34560',
          open: 1320,
          close: 300,
        },
      ],
      anchor: 'ins',
      links: [
        'https://www.smartshanghai.com/venue/31225/culture_club',
        'https://unight.ai/en/shanghai/venues/613-culture-club',
      ],
      pics: [
        {
          file: '613.webp',
          source: 'https://unight.ai/en/shanghai/venues/613-culture-club',
        },
        {
          file: '613-2.webp',
          source: 'https://unight.ai/en/shanghai/venues/613-culture-club',
        },
      ],
      description: [
        '霓虹灯下的流行舞曲派对。想听 K-Pop，可以留意四楼的主题夜。',
        'A wide neon-lit floor for themed nights, pop, K-pop and EDM.',
      ],
    },
    {
      num: 926,
      name: 'La Social',
      cn: '拉丁酒吧',
      aliases: ['LaSocial'],
      road: ['陕西南路90号5楼', '5F, 90 Shaanxi South Rd'],
      district: 'ja',
      kind: 'club',
      music: ['Latin', 'Reggaeton', 'Salsa', 'Bachata'],
      visual: ['open', 'neon'],
      intent: ['dance'],
      join: ['dj'],
      price: [120, 250],
      hours: [
        {
          days: '01234',
          open: 1080,
          close: 150,
        },
        {
          days: '56',
          open: 1080,
          close: 210,
        },
      ],
      anchor: '926',
      links: [
        'https://www.smartshanghai.com/venue/30674/la_social',
        'https://unight.ai/en/shanghai/venues/926-la-social',
      ],
      pics: [
        {
          file: '926.webp',
          source: 'https://unight.ai/en/shanghai/venues/926-la-social',
        },
        {
          file: '926-2.webp',
          source: 'https://unight.ai/en/shanghai/venues/926-la-social',
        },
      ],
      description: [
        '露台旁边就是舞池，雷鬼顿、萨尔萨和巴恰塔轮番上场。',
        'Reggaeton, salsa and bachata take over the dance floor next to the terrace.',
      ],
    },
    {
      num: 525,
      name: 'RIINK',
      cn: '轮滑迪厅',
      aliases: ['旱冰场', '陕康里', 'RIINK Roller Disco'],
      road: ['康定路358号 陕康里18号楼102室', '102, Bldg 18, 358 Kangding Rd'],
      district: 'ja',
      kind: 'bar',
      music: ['Disco', 'Funk', 'Pop'],
      visual: ['neon', 'open'],
      intent: ['dance', 'talk'],
      join: ['dj'],
      price: [251, 400],
      hours: [
        {
          days: '0123456',
          open: 660,
          close: 60,
        },
      ],
      anchor: '525',
      links: ['https://riinkroller.com/', 'https://unight.ai/en/shanghai/venues/525-riink'],
      pics: [
        {
          file: '525.webp',
          source: 'https://unight.ai/en/shanghai/venues/525-riink',
        },
        {
          file: '525-2.webp',
          source: 'https://unight.ai/en/shanghai/venues/525-riink',
        },
      ],
      description: [
        'Disco 一响，穿上轮滑鞋绕场滑一圈。想歇脚就去旁边的餐吧。',
        'A roller rink, diner and bar with disco and funk. Listen from the side or rent skates.',
      ],
    },
    {
      num: 630,
      name: '12-Bar BLUES',
      cn: '十二小节',
      aliases: ['黑石公寓', '12 Bar Blues'],
      road: ['复兴中路1331号1号楼204室', '204, Bldg 1, 1331 Fuxing Middle Rd'],
      district: 'xh',
      kind: 'bar',
      music: ['Blues', 'Jazz'],
      visual: ['dim', 'warm'],
      intent: ['talk', 'live'],
      join: ['vinyl', 'stage'],
      price: [120, 250],
      hours: [
        {
          days: '01234',
          open: 1140,
          close: 120,
        },
        {
          days: '56',
          open: 1140,
          close: 180,
        },
      ],
      anchor: '630',
      links: [
        'https://gs.ctrip.com/html5/you/foods/fooddetail/2/108167851.html',
        'https://unight.ai/en/shanghai/venues/630-12-bar-blues',
      ],
      pics: [
        {
          file: '630.webp',
          source: 'https://unight.ai/en/shanghai/venues/630-12-bar-blues',
        },
        {
          file: '630-2.webp',
          source: 'https://unight.ai/en/shanghai/venues/630-12-bar-blues',
        },
      ],
      description: [
        '黑石园区二楼的小酒吧。蓝调吉他的尾音拖得很长，正好慢慢喝完这一杯。',
        'Blues guitar and cocktails upstairs in the Blackstone complex.',
      ],
    },
    {
      num: 864,
      name: 'Le Soir',
      cn: 'LeSoir',
      aliases: ['乐索'],
      road: ['陕西北路688号201室', '201, 688 Shaanxi North Rd'],
      district: 'ja',
      kind: 'club',
      music: ['House', 'Hip-Hop', 'Latin', 'Pop'],
      visual: ['neon', 'dim'],
      intent: ['dance', 'talk'],
      join: ['dj'],
      price: [120, 250],
      hours: [
        {
          days: '034',
          open: 1140,
          close: 120,
        },
        {
          days: '56',
          open: 1140,
          close: 240,
        },
      ],
      anchor: '864',
      links: [
        'https://www.smartshanghai.com/venue/34398/le_soir',
        'https://unight.ai/en/shanghai/venues/864-le-soir',
      ],
      pics: [
        {
          file: '864.webp',
          source: 'https://unight.ai/en/shanghai/venues/864-le-soir',
        },
        {
          file: '864-2.webp',
          source: 'https://unight.ai/en/shanghai/venues/864-le-soir',
        },
      ],
      description: [
        '从晚餐坐到深夜，等 DJ 把节奏从嘻哈和拉丁舞曲推到 House。',
        'A lounge that goes from dinner service to late-night sets with hip-hop, Latin, house and pop.',
      ],
    },
    {
      num: 867,
      name: 'FRiENDS',
      cn: '朋友',
      aliases: ['FRIENDS', 'INS', 'INS LAND', '复兴公园', '新乐园', '复兴乐园'],
      road: ['雁荡路109号 INS 5F', '5F, INS, 109 Yandang Rd'],
      district: 'hp',
      kind: 'club',
      music: ['Pop', 'Hip-Hop'],
      visual: ['open', 'neon'],
      intent: ['dance'],
      join: ['dj'],
      price: [120, 250],
      hours: [
        {
          days: '34560',
          open: 1290,
          close: 270,
        },
      ],
      anchor: 'ins',
      links: [
        'https://ep.shxwcb.com/2025/01/28/img/44-450128.pdf#page=1',
        'https://unight.ai/en/shanghai/venues/867-friends',
      ],
      pics: [
        {
          file: '867.webp',
          source: 'https://unight.ai/en/shanghai/venues/867-friends',
        },
      ],
      description: [
        '五楼舞池够宽，放的是耳熟的华语和欧美流行歌，到了副歌可以一起唱。',
        'A roomy fifth-floor dance space known for singalong pop in Chinese and English.',
      ],
    },
    {
      num: 520,
      name: 'POTENT',
      cn: 'Potent Club',
      aliases: ['TX淮海'],
      road: ['淮海中路523号 TX淮海 3F', '3F, TX Huaihai, 523 Huaihai Middle Rd'],
      district: 'hp',
      kind: 'club',
      music: ['Hip-Hop', 'Techno'],
      visual: ['dim', 'neon'],
      intent: ['dance'],
      join: ['dj'],
      price: null,
      hours: [],
      anchor: 'tx',
      links: [
        'https://www.smartshanghai.com/articles/nightlife/the-shanghai-clubbing-guide-december-2026',
        'https://unight.ai/en/shanghai/venues/520-potent',
      ],
      pics: [
        {
          file: '520.webp',
          source: 'https://unight.ai/en/shanghai/venues/520-potent',
        },
      ],
      description: [
        'TX 淮海的两种声音。一个舞池放嘻哈，另一个偏向地下电子乐。',
        'Two sides to this TX Huaihai club, from hip-hop to underground electronic sets.',
      ],
    },
  ],
};
if (typeof module !== 'undefined') module.exports = City;
