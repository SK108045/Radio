export type DJMix = {
  id: string
  title: string
  dj: string
  category: string
  showTitle: string
  description: string
  publishedLabel: string
  duration: string
  youtubeId: string | null
  youtubeUrl: string | null
}

// One real YouTube DJ upload is assigned to each music programme.
// The talk/news programme intentionally has no music video.
export const DJ_MIXES: DJMix[] = [
  {
    id: "kenyan-old-school",
    title: "Kenyan Throwback Old School Local Mix — Part 2",
    dj: "DJ Dennoh Official",
    category: "Kenyan Old School",
    showTitle: "Kenyan Old-School",
    description: "A 2000s Kenyan throwback set built around the Ogopa Deejays era, classic Genge and Kapuka, including Nameless, Jua Cali, Jaguar, E-Sir, Redsan, Madtraxx and Kleptomaniax.",
    publishedLabel: "19 Jan 2026",
    duration: "1 hr 42 min",
    youtubeId: "oyqj3FrM5p8",
    youtubeUrl: "https://www.youtube.com/watch?v=oyqj3FrM5p8",
  },
  {
    id: "kenyan-rnb",
    title: "Kenyan RNB Soul Mix 2026",
    dj: "DJ Ricks Kenya",
    category: "Kenyan R&B",
    showTitle: "Kenyan RnBs",
    description: "A Kenyan soul and R&B session featuring Njerae, Bridget Blue, Mutoriah, Nikita Kering, Nviiri, Bensoul and more.",
    publishedLabel: "27 Jul 2026",
    duration: "1 hr 53 min",
    youtubeId: "EceSbFeg-3E",
    youtubeUrl: "https://www.youtube.com/watch?v=EceSbFeg-3E",
  },
  {
    id: "gengetone-arbantone",
    title: "Take Off Nganya Mix 2027 — Club Bangers",
    dj: "DJ Joni 254",
    category: "Gengetone / Arbantone",
    showTitle: "Gengewuoo / Gengetone / Arbantone",
    description: "A Kenyan Nganya and club rotation tagged for Gengetone, Arbantone, Kenyan anthems and street sounds.",
    publishedLabel: "21 Dec 2026",
    duration: "1 hr 12 min",
    youtubeId: "g76uI7IXmTA",
    youtubeUrl: "https://www.youtube.com/watch?v=g76uI7IXmTA",
  },
  {
    id: "dancehall",
    title: "Downtown Dancehall Video Songs Mixx — Mid December 2026",
    dj: "DJ Shamalla 254 · The SGR Captain",
    category: "Dancehall",
    showTitle: "Dancehall",
    description: "A long-form Dancehall selection featuring Masicka, Likkle Addi, Vybz Kartel, Shenseea, Skeng, Mavado, Popcaan and more.",
    publishedLabel: "22 Dec 2026",
    duration: "2 hr 08 min",
    youtubeId: "Rdb3U7nIASc",
    youtubeUrl: "https://www.youtube.com/watch?v=Rdb3U7nIASc",
  },
  {
    id: "shrap-underground",
    title: "Kenyan Rap Hip-Hop & Party Mix 2026",
    dj: "DJ Antel",
    category: "Kenyan Hip-Hop / Shrap",
    showTitle: "Kenyan Underground Hip-Hop / Shrap",
    description: "A Kenyan rap and underground-leaning session featuring Wakadinali, Octopizzo, OnlyMoh, Toxic Lyrikali, Buruklyn Boyz, Virusi Mbaya and more.",
    publishedLabel: "15 May 2026",
    duration: "1 hr 03 min",
    youtubeId: "hofa15FWy9A",
    youtubeUrl: "https://www.youtube.com/watch?v=hofa15FWy9A",
  },
  {
    id: "reggae",
    title: "One Drop Reggae Riddim Mix 2026",
    dj: "DJ Ricks Kenya",
    category: "Reggae",
    showTitle: "Reggae",
    description: "One-drop, roots reggae, lovers rock and sing-along reggae featuring Tarrus Riley, Cecile, Christopher Martin, Chronixx and more.",
    publishedLabel: "30 Aug 2026",
    duration: "1 hr 36 min",
    youtubeId: "4BqbPqi-Azg",
    youtubeUrl: "https://www.youtube.com/watch?v=4BqbPqi-Azg",
  },
  {
    id: "naija-afrobeats",
    title: "Afrobeats 2026 Video Mix — All Time Best Vol. I",
    dj: "DJ Boat",
    category: "Naija / Afrobeats",
    showTitle: "Naija",
    description: "A two-hour Naija and Afrobeats mix featuring Burna Boy, Wizkid, Ayra Starr, Rema, Asake, Davido, Tyla, Tems and more.",
    publishedLabel: "10 Jul 2026",
    duration: "2 hr 02 min",
    youtubeId: "2QRPMtnUSJM",
    youtubeUrl: "https://www.youtube.com/watch?v=2QRPMtnUSJM",
  },
  {
    id: "bongo-flava",
    title: "Best Old School Bongo Video Mix — Vol. 2",
    dj: "Deejay Saki ft DJ Paul Official · Exclusive Mixes TV",
    category: "Bongo Flava",
    showTitle: "Bongo",
    description: "A long-form old-school Bongo Flava set built around classic Tanzanian hits and nostalgia.",
    publishedLabel: "21 Dec 2026",
    duration: "1 hr 39 min",
    youtubeId: "eADig287fU0",
    youtubeUrl: "https://www.youtube.com/watch?v=eADig287fU0",
  },
  {
    id: "lingala-rhumba",
    title: "Top Rhumba Lingala Part Mix 2026",
    dj: "DJ DaboTrambo",
    category: "Lingala / Rhumba",
    showTitle: "Lingala",
    description: "Congolese Rhumba and Lingala songs with Soukous influences, presented by DJ DaboTrambo.",
    publishedLabel: "20 Nov 2026",
    duration: "1 hr 20 min",
    youtubeId: "OXxZNXJqL5w",
    youtubeUrl: "https://www.youtube.com/watch?v=OXxZNXJqL5w",
  },
  {
    id: "gospel",
    title: "Latest Gospel Mix 2026 — Vol. 1",
    dj: "DJ Onyifranko Kenya",
    category: "Gospel",
    showTitle: "Mujadala na Mungu",
    description: "A Kenyan gospel selection for the faith and reflection slot.",
    publishedLabel: "7 Jan 2026",
    duration: "1 hr 20 min",
    youtubeId: "-lhAHnA4Y90",
    youtubeUrl: "https://www.youtube.com/watch?v=-lhAHnA4Y90",
  },
  {
    id: "politriks-newsment",
    title: "Politriks & Newsment",
    dj: "RIENG",
    category: "Talk / News",
    showTitle: "Politriks & Newsment",
    description: "A talk and current-affairs slot. It is intentionally not filled with an unrelated DJ mix.",
    publishedLabel: "Scheduled RIENG segment",
    duration: "90 min",
    youtubeId: null,
    youtubeUrl: null,
  },
]

export function getMixForShow(showTitle: string): DJMix | null {
  return DJ_MIXES.find((mix) => mix.showTitle === showTitle) ?? null
}
