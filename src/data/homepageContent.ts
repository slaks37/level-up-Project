export interface PersonaPathItem {
  id: string;
  code: string;
  title: string;
  quote: string;
  cta: string;
  professionPresetId: string;
  presetCategory: 'ALL' | 'AGRI' | 'BIZ' | 'TECH' | 'EDU';
  suggestedGoal: string;
}

export const HERO_YOUTUBE_ID = 'ZP_SPrmzwo0';
export const HERO_YOUTUBE_WATCH_URL = `https://youtu.be/${HERO_YOUTUBE_ID}`;
export const HERO_PLAYER_EMBED_URL = `https://www.youtube.com/embed/${HERO_YOUTUBE_ID}?autoplay=1&rel=0&modestbranding=1&playsinline=1`;

export const PUBLIC_NAV_LINKS = [
  { href: '#beranda', label: 'Beranda', labelEn: 'Home' },
  { href: '#tentang', label: 'Tentang Kami', labelEn: 'About' },
  { href: '#perjalanan', label: 'Perjalananmu', labelEn: 'Your journey' },
  { href: '#fitur', label: 'Fitur', labelEn: 'Features' },
  { href: '#ekosistem', label: 'Ekosistem', labelEn: 'Ecosystem' },
  { href: '#kolaborasi', label: 'Kolaborasi', labelEn: 'Partner with us' },
] as const;


export const PERSONA_PATHS: PersonaPathItem[] = [
  {
    id: 'pelajar_mahasiswa',
    code: 'PATH 01',
    title: 'PELAJAR & MAHASISWA',
    quote: 'Saya ingin mengenali potensi, menemukan tujuan, mengembangkan keterampilan, dan mempersiapkan masa depan.',
    cta: 'Temukan Arahku',
    professionPresetId: 'college_student',
    presetCategory: 'EDU',
    suggestedGoal: 'Mengenali potensi, membangun keterampilan masa depan, dan merancang karya berdampak sebelum lulus.',
  },
  {
    id: 'pekerja_profesional',
    code: 'PATH 02',
    title: 'PEKERJA & PROFESIONAL',
    quote: 'Saya ingin meningkatkan kemampuan, mengembangkan karier, dan menciptakan nilai lebih melalui pekerjaan saya.',
    cta: 'Tingkatkan Kompetensiku',
    professionPresetId: 'hr_operations',
    presetCategory: 'BIZ',
    suggestedGoal: 'Meningkatkan kompetensi profesional, produktivitas kerja, dan kontribusi nyata bagi tim serta lingkungan.',
  },
  {
    id: 'pencari_kerja',
    code: 'PATH 03',
    title: 'PENCARI KERJA',
    quote: 'Saya ingin membangun keterampilan, portofolio, dan menemukan peluang untuk kembali berdaya.',
    cta: 'Persiapkan Masa Depanku',
    professionPresetId: 'freelance_consultant',
    presetCategory: 'BIZ',
    suggestedGoal: 'Membangun keterampilan terapan, portofolio bukti karya, dan kemandirian penghasilan.',
  },
  {
    id: 'pengusaha_umkm',
    code: 'PATH 04',
    title: 'PENGUSAHA & UMKM',
    quote: 'Saya ingin mengembangkan usaha, menjangkau pasar, meningkatkan penghasilan, dan memberdayakan masyarakat.',
    cta: 'Kembangkan Usahaku',
    professionPresetId: 'umkm_merchant',
    presetCategory: 'BIZ',
    suggestedGoal: 'Menata HPP, arus kas, validasi produk, serta memperluas pasar dan dampak sosial usaha.',
  },
  {
    id: 'petani_produsen',
    code: 'PATH 05',
    title: 'PETANI & PRODUSEN LOKAL',
    quote: 'Saya ingin meningkatkan nilai produk, mengembangkan potensi lokal, dan membangun peluang ekonomi yang lebih luas.',
    cta: 'Kembangkan Potensi Lokal',
    professionPresetId: 'farmer_modern',
    presetCategory: 'AGRI',
    suggestedGoal: 'Meningkatkan nilai tambah produk lokal, kualitas pascapanen, dan memperluas akses pasar komunitas.',
  },
  {
    id: 'pendidik_komunitas',
    code: 'PATH 06',
    title: 'PENDIDIK & PENGGERAK KOMUNITAS',
    quote: 'Saya ingin meningkatkan kapasitas diri, memberdayakan orang lain, dan membangun perubahan bersama.',
    cta: 'Perluas Dampakku',
    professionPresetId: 'educator_researcher',
    presetCategory: 'EDU',
    suggestedGoal: 'Memperkuat kapasitas mendampingi orang lain dan membangun inisiatif pemberdayaan berkelanjutan.',
  },
];

export const ECOSYSTEM_NODES = [
  { name: 'Sociopreneur.online', href: 'https://sociopreneur.online' },
  { name: 'Socioline', href: 'https://socioline.sociopreneur.online' },
] as const;
