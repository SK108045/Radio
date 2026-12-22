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

// One verified YouTube upload is mapped to each music programme in SHOW_SCHEDULE.
// The news/current-affairs slot deliberately has no music mix.
export const DJ_MIXES: DJMix[] = [
  {
    id: "kenyan-old-school",
    title: "Kenyan Throwback Old School Mix 2000s — Vol. 2",
    dj: "DJ Simple Simon · Supremacy Sounds",
    category: "Kenyan Old School",
    showTitle: "Kenyan Old-School",
    description: "Kenyan Genge and Kapuka classics from the 2000s and 2010s, including Nonini, Nameless, Jaguar, Jua Cali, Redsan and E-Sir.",
    publishedLabel: "20 Aug 2026",
    duration: "75 min",
    youtubeId: "IDzCp8xBuww",
    youtubeUrl: "https://www.youtube.com/watch?v=IDzCp8xBuww",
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
    title: "Best of Gengetone & Arbantone Mix 2026",
    dj: "DJ Vancy",
    category: "Gengetone / Arbantone",
    showTitle: "Gengewuoo / Gengetone / Arbantone",
    description: "Kenyan street and club sounds featuring Tipsy Gee, Gody Tennor, Father Moh, Wakadinali, Boondocks Gang, Ssaru and Trio Mio.",
    publishedLabel: "25 Jun 2026",
    duration: "About 34 min",
    youtubeId: "BHBcE8gTFkE",
    youtubeUrl: "https://www.youtube.com/watch?v=BHBcE8gTFkE",
  },
  {
    id: "dancehall",
    title: "The Nganya 12 Mix — 2026 Dancehall Party Mix",
    dj: "DJ Muflo ft DJ Derrickstar",
    category: "Dancehall",
    showTitle: "Dancehall",
    description: "A Kenyan Nganya and dancehall party mix from Waltech Production.",
    publishedLabel: "21 Dec 2026",
    duration: "34 min 48 sec",
    youtubeId: "ZsYBt3S0otk",
    youtubeUrl: "https://www.youtube.com/watch?v=ZsYBt3S0otk",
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
    description: "One-drop, roots reggae, lovers rock and reggae classics featuring Tarrus Riley, Cecile, Christopher Martin, Chronixx and more.",
    publishedLabel: "30 Aug 2026",
    duration: "About 1 hr 33 min",
    youtubeId: "4BqbPqi-Azg",
    youtubeUrl: "https://www.youtube.com/watch?v=4BqbPqi-Azg",
  },
  {
    id: "naija-afrobeats",
    title: "Afrobeats 2026 Video Mix — Naija Party All Night",
    dj: "DJ Boat",
    category: "Naija / Afrobeats",
    showTitle: "Naija",
    description: "A long-form Naija party mix featuring Asake, Davido, Wizkid, Burna Boy, Rema, Kizz Daniel, Young Jonn and Omah Lay.",
    publishedLabel: "18 Oct 2026",
    duration: "100+ min",
    youtubeId: "4aF3huJL1oQ",
    youtubeUrl: "https://www.youtube.com/watch?v=4aF3huJL1oQ",
  },
  {
    id: "bongo-flava",
    title: "Bongo Flava Mix 2026",
    dj: "DJ Bunney × DJ Presyce · Ginger&Vanilla",
    category: "Bongo Flava",
    showTitle: "Bongo",
    description: "Tanzanian Bongo Flava and Swahili hits featuring Diamond Platnumz, Zuchu, Harmonize, Marioo and more.",
    publishedLabel: "4 Sep 2026",
    duration: "Video mix",
    youtubeId: "c0wCp5-oTBM",
    youtubeUrl: "https://www.youtube.com/watch?v=c0wCp5-oTBM",
  },
  {
    id: "lingala-rhumba",
    title: "Rhumba & Lingala Mix — Koffi Olomide, Fally Ipupa",
    dj: "DJ Falela",
    category: "Lingala / Rhumba",
    showTitle: "Lingala",
    description: "A Congolese Rhumba and Lingala selection built around Koffi Olomide, Fally Ipupa and classic Congolese sounds.",
    publishedLabel: "17 Dec 2026",
    duration: "50 min",
    youtubeId: "IY_xKOrVXys",
    youtubeUrl: "https://www.youtube.com/watch?v=IY_xKOrVXys",
  },
  {
    id: "gospel",
    title: "Latest Gospel Mix 2026 — Groove & Praise Edition",
    dj: "DJ Ricks Kenya",
    category: "Gospel",
    showTitle: "Mujadala na Mungu",
    description: "A Kenyan and East African gospel mix featuring Essence of Worship, Dr Sarah K, Karura Voices, Eunice Njeri, Guardian Angel and more.",
    publishedLabel: "5 May 2026",
    duration: "About 1 hr 15 min",
    youtubeId: "8y9Ho1NVJck",
    youtubeUrl: "https://www.youtube.com/watch?v=8y9Ho1NVJck",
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
