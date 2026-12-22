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

export const DJ_MIXES: DJMix[] = [
  {
    id: "kenyan-old-school",
    title: "Kenyan Throwback Old School Mix 2000s — Vol. 2",
    dj: "DJ Simple Simon · Supremacy Sounds",
    category: "Old School",
    showTitle: "Kenyan Old-School",
    description: "Genge and Kapuka classics from Kenya’s 2000s and 2010s era.",
    publishedLabel: "20 Aug 2026",
    duration: "75 min",
    youtubeId: "IDzCp8xBuww",
    youtubeUrl: "https://www.youtube.com/watch?v=IDzCp8xBuww",
  },
  {
    id: "kenyan-rnb",
    title: "Kenyan R&B Session Vol. 1",
    dj: "DJ ADONIS",
    category: "Kenyan R&B",
    showTitle: "Kenyan RnBs",
    description: "Kenyan soul and R&B featuring Njerae, Bensoul, Charisma, Bridget Blue and Mutoriah.",
    publishedLabel: "2026",
    duration: "Tracklist in video description",
    youtubeId: "AEwQTcmgen4",
    youtubeUrl: "https://www.youtube.com/watch?v=AEwQTcmgen4",
  },
  {
    id: "gengetone-arbantone",
    title: "Gengetone vs Arbantone Mix 2026 — Nairobi Street Vibes",
    dj: "DJ Brad Ora",
    category: "Gengetone / Arbantone",
    showTitle: "Gengewuoo / Gengetone / Arbantone",
    description: "A Kenyan urban mix featuring Mejja, Wakadinali, Ethic, Tipsy Gee and more.",
    publishedLabel: "15 Aug 2026",
    duration: "21 min",
    youtubeId: "lVG9vmtamfY",
    youtubeUrl: "https://www.youtube.com/watch?v=lVG9vmtamfY",
  },
  {
    id: "dancehall",
    title: "Mixx 102 — Konshens, Dancehall & Riddims",
    dj: "DJ Joe Mfalme",
    category: "Dancehall",
    showTitle: "Dancehall",
    description: "A dancehall session built around Konshens anthems, Caribbean riddims and party tracks.",
    publishedLabel: "1 May 2025",
    duration: "1 hr 27 min",
    youtubeId: "THOV64Ipfyk",
    youtubeUrl: "https://www.youtube.com/watch?v=THOV64Ipfyk",
  },
  {
    id: "shrap-underground",
    title: "Best Of Wakadinali 2 — Video Mix 2026",
    dj: "DJ Draiz",
    category: "Shrap / Underground Hip-Hop",
    showTitle: "Kenyan Underground Hip-Hop / Shrap",
    description: "A Kenyan underground rap session focused on Wakadinali and the Eastlands hip-hop sound.",
    publishedLabel: "2 Mar 2026",
    duration: "1 hr 26 min",
    youtubeId: "ZZL3X2pIycg",
    youtubeUrl: "https://www.youtube.com/watch?v=ZZL3X2pIycg",
  },
  {
    id: "reggae",
    title: "One Drop Reggae Riddim Mix 2026",
    dj: "DJ Ricks Kenya",
    category: "Reggae",
    showTitle: "Reggae",
    description: "Roots reggae, lovers rock and one-drop selections featuring Tarrus Riley, Cecile, Christopher Martin and more.",
    publishedLabel: "30 Aug 2026",
    duration: "1 hr 36 min",
    youtubeId: "4BqbPqi-Azg",
    youtubeUrl: "https://www.youtube.com/watch?v=4BqbPqi-Azg",
  },
  {
    id: "naija-afrobeats",
    title: "Afrobeats 2026 Video Mix — Naija Party All Night",
    dj: "DJ Boat",
    category: "Naija",
    showTitle: "Naija",
    description: "A long-form Afrobeats mix featuring Asake, Davido, Wizkid, Burna Boy, Rema and more.",
    publishedLabel: "18 Oct 2026",
    duration: "100+ min",
    youtubeId: "4aF3huJL1oQ",
    youtubeUrl: "https://www.youtube.com/watch?v=4aF3huJL1oQ",
  },
  {
    id: "bongo-flava",
    title: "Bongo Flava Mix 2026 — Diamond, Harmonize, Marioo & More",
    dj: "DJ Bunney × DJ Presyce",
    category: "Bongo Flava",
    showTitle: "Bongo",
    description: "Tanzanian Bongo Flava and Swahili hits featuring Diamond Platnumz, Zuchu, Harmonize and Marioo.",
    publishedLabel: "4 Sep 2026",
    duration: "Video mix",
    youtubeId: "c0wCp5-oTBM",
    youtubeUrl: "https://www.youtube.com/watch?v=c0wCp5-oTBM",
  },
  {
    id: "lingala-rhumba",
    title: "Best Rhumba Mix 2026 — Franco, Fally, Werrason & Lingala Hits",
    dj: "DJ Spyce Trix",
    category: "Lingala / Rhumba",
    showTitle: "Lingala",
    description: "Congolese Rhumba, Lingala and Soukous classics featuring Franco, Fally Ipupa, Werrason and more.",
    publishedLabel: "21 Aug 2026",
    duration: "Tracklist in video description",
    youtubeId: "hsuZabWiIdM",
    youtubeUrl: "https://www.youtube.com/watch?v=hsuZabWiIdM",
  },
  {
    id: "gospel",
    title: "Best Kikuyu Gospel Mix 2025",
    dj: "DJ Stan · The Gospel Plug",
    category: "Gospel",
    showTitle: "Mujadala na Mungu",
    description: "A Kenyan gospel selection featuring Edith Wairimu, Shiru wa GP, Sammy K and Loise Kim.",
    publishedLabel: "14 Nov 2025",
    duration: "1 hr 02 min",
    youtubeId: "GYe4QKqUIhU",
    youtubeUrl: "https://www.youtube.com/watch?v=GYe4QKqUIhU",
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
