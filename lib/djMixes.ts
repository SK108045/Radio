export type DJMix = {
  id: string
  title: string
  dj: string
  category: string
  showTitle: string
  description: string
  publishedLabel: string
  duration: string
  mixcloudPath: string | null
  mixcloudUrl: string | null
}

// Each music slot uses a creator-published Mixcloud audio show.
// The talk/news programme intentionally has no mix.
export const DJ_MIXES: DJMix[] = [
  {
    id: 'kenyan-old-school',
    title: 'Kenyan Throwback Old School Mix 2000s',
    dj: 'Supremacy Sounds · DJ Simple Simon',
    category: 'Kenyan Old School',
    showTitle: 'Kenyan Old-School',
    description: 'Golden-era Kenyan Genge and Kapuka classics featuring E-Sir, Nameless, Jua Cali, Nonini, Kleptomaniax and more.',
    publishedLabel: '2025',
    duration: '50 min',
    mixcloudPath: '/supremacysounds/kenyan-throwback-old-school-mix-2000s-e-sir-nameless-jua-cali/',
    mixcloudUrl: 'https://www.mixcloud.com/supremacysounds/kenyan-throwback-old-school-mix-2000s-e-sir-nameless-jua-cali/',
  },
  {
    id: 'kenyan-rnb',
    title: 'Double Ignition Mixx 93 · Kenyan Soul Edition',
    dj: 'DJ Ricks Kenya',
    category: 'Kenyan R&B',
    showTitle: 'Kenyan RnBs',
    description: 'A soulful Kenyan R&B set blending Benga, Afropop, love songs and contemporary Kenyan favourites.',
    publishedLabel: '2026',
    duration: '1 hr 53 min',
    mixcloudPath: '/djrickskenya/double-ignition-mixx-93kenyan-soul-edition-2026/',
    mixcloudUrl: 'https://www.mixcloud.com/djrickskenya/double-ignition-mixx-93kenyan-soul-edition-2026/',
  },
  {
    id: 'gengetone-arbantone',
    title: 'Double Ignition Mixxes 89 · Street Bangers Edition',
    dj: 'DJ Ricks Kenya',
    category: 'Gengetone / Arbantone',
    showTitle: 'Gengewuoo / Gengetone / Arbantone',
    description: 'A Kenyan street rotation built around Gengetone, Arbantone and current party sounds.',
    publishedLabel: '2026',
    duration: '1 hr 28 min',
    mixcloudPath: '/djrickskenya/double-ignition-mixxes-89street-bangers-edition-april-2026/',
    mixcloudUrl: 'https://www.mixcloud.com/djrickskenya/double-ignition-mixxes-89street-bangers-edition-april-2026/',
  },
  {
    id: 'dancehall',
    title: 'Double Ignition Mixx 98 · Dancehall ReUnion',
    dj: 'DJ Ricks Kenya',
    category: 'Dancehall',
    showTitle: 'Dancehall',
    description: 'A 2026 Dancehall session with Jamaican bashment, reggae-dancehall and club selections.',
    publishedLabel: '2026',
    duration: '1 hr 38 min',
    mixcloudPath: '/djrickskenya/double-ignition-mixx-98dancehall-reunion-edition-2026/',
    mixcloudUrl: 'https://www.mixcloud.com/djrickskenya/double-ignition-mixx-98dancehall-reunion-edition-2026/',
  },
  {
    id: 'shrap-underground',
    title: 'Kenyan Hip-Hop · Toxic Lyrikali & Buruklyn Boyz',
    dj: 'DJ Perez',
    category: 'Kenyan Hip-Hop / Shrap',
    showTitle: 'Kenyan Underground Hip-Hop / Shrap',
    description: 'A Kenyan Hip-Hop set featuring Toxic Lyrikali, Buruklyn Boyz and Dyana Cods.',
    publishedLabel: '2026',
    duration: '1 hr 09 min',
    mixcloudPath: '/DJ_PEREZ_254/dj-perez-kenyan-hip-hop-best-of-toxic-lyrikali-buruklyn-boyz-ft-dyana-cods/',
    mixcloudUrl: 'https://www.mixcloud.com/DJ_PEREZ_254/dj-perez-kenyan-hip-hop-best-of-toxic-lyrikali-buruklyn-boyz-ft-dyana-cods/',
  },
  {
    id: 'reggae',
    title: 'Double Ignition Mixx 94 · One Drop Reggae Jamsession',
    dj: 'DJ Ricks Kenya',
    category: 'Reggae',
    showTitle: 'Reggae',
    description: 'One-drop, roots reggae, lovers rock and reggae-dancehall favourites.',
    publishedLabel: '2026',
    duration: '1 hr 36 min',
    mixcloudPath: '/djrickskenya/double-ignition-mixx-94one-drop-reggae-jamsession-2026/',
    mixcloudUrl: 'https://www.mixcloud.com/djrickskenya/double-ignition-mixx-94one-drop-reggae-jamsession-2026/',
  },
  {
    id: 'naija-afrobeats',
    title: 'Double Ignition Mixx 97 · Club TakeOver',
    dj: 'DJ Ricks Kenya',
    category: 'Naija / Afrobeats',
    showTitle: 'Naija',
    description: 'An Afrobeat, Afropop and Amapiano-heavy club session for the late-night slot.',
    publishedLabel: '2026',
    duration: '1 hr 48 min',
    mixcloudPath: '/djrickskenya/double-ignition-mixx-97club-takeover-edition-2026/',
    mixcloudUrl: 'https://www.mixcloud.com/djrickskenya/double-ignition-mixx-97club-takeover-edition-2026/',
  },
  {
    id: 'bongo-flava',
    title: 'Best of Bongo Mix 2026 · New Songs',
    dj: 'Supremacy Sounds · DJ Simple Simon',
    category: 'Bongo Flava',
    showTitle: 'Bongo',
    description: 'A Tanzanian Bongo Flava mix with current songs from Diamond Platnumz, Zuchu, Mbosso, Marioo and more.',
    publishedLabel: 'Dec 2026',
    duration: '1 hr 33 min',
    mixcloudPath: '/supremacysounds/best-of-bongo-mix-2026-new-songs-bongo-flava-2026-diamond-platnumz-zuchu-mbosso-marioo/',
    mixcloudUrl: 'https://www.mixcloud.com/supremacysounds/best-of-bongo-mix-2026-new-songs-bongo-flava-2026-diamond-platnumz-zuchu-mbosso-marioo/',
  },
  {
    id: 'lingala-rhumba',
    title: 'Best of Congo Rhumba Mix 2026',
    dj: 'Smarta_bravo',
    category: 'Lingala / Rhumba',
    showTitle: 'Lingala',
    description: 'Modern and classic Congolese Rhumba featuring Fally Ipupa, Ferre Gola, Héritier Watanabe, Werrason and more.',
    publishedLabel: '2026',
    duration: '1 hr 02 min',
    mixcloudPath: '/Smarta_bravo/rhumba-mi/',
    mixcloudUrl: 'https://www.mixcloud.com/Smarta_bravo/rhumba-mi/',
  },
  {
    id: 'gospel',
    title: 'Double Ignition Mixxes 90 · Praise & Groove',
    dj: 'DJ Ricks Kenya',
    category: 'Gospel',
    showTitle: 'Mujadala na Mungu',
    description: 'A Swahili and contemporary Gospel set featuring Sarah K, Eunice Njeri, Essence of Worship, Joel Lwaga and more.',
    publishedLabel: '2026',
    duration: '1 hr 16 min',
    mixcloudPath: '/djrickskenya/double-igniton-mixx-90praise-groove-edition-may-2026/',
    mixcloudUrl: 'https://www.mixcloud.com/djrickskenya/double-igniton-mixx-90praise-groove-edition-may-2026/',
  },
  {
    id: 'politriks-newsment',
    title: 'Politriks & Newsment',
    dj: 'RIENG',
    category: 'Talk / News',
    showTitle: 'Politriks & Newsment',
    description: 'A talk and current-affairs slot. It is intentionally not filled with an unrelated DJ mix.',
    publishedLabel: 'Scheduled RIENG segment',
    duration: '90 min',
    mixcloudPath: null,
    mixcloudUrl: null,
  },
]

export function getMixForShow(showTitle: string): DJMix | null {
  return DJ_MIXES.find((mix) => mix.showTitle === showTitle) ?? null
}
