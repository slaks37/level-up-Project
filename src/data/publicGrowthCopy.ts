import type { DevelopmentDimension } from '../engine/v2/dimensions';
import type { Language } from '../types';

export type LocalCopy = readonly [indonesian: string, english: string];
export const localized = (lang: Language, copy: LocalCopy) => copy[lang === 'en' ? 1 : 0];

export const aspirations: LocalCopy[] = [
  ['merawat tubuhku', 'take better care of myself'],
  ['lebih percaya diri', 'feel more confident'],
  ['menemukan arah hidup', 'find a sense of direction'],
  ['membangun kebiasaan baik', 'build a positive habit'],
  ['belajar keterampilan baru', 'learn a new skill'],
  ['mengembangkan karierku', 'grow in my career'],
  ['mulai mewujudkan impianku', 'start working toward a dream'],
  ['mencoba ide usaha', 'explore a business idea'],
  ['lebih mandiri secara finansial', 'build financial independence'],
  ['berbagi manfaat dengan orang lain', 'do something good for others'],
];

export const growthDimensions = {
  PURPOSE: ['Pengembangan diri', 'Personal growth', 'Kenali nilai dan arah yang penting bagimu.', 'Explore the values and direction that matter to you.'],
  HEALTH: ['Kesehatan & kebiasaan', 'Health & habits', 'Rawat tubuh dan bangun rutinitas yang bisa kamu nikmati.', 'Care for your body and build routines you can enjoy.'],
  SKILLS: ['Keterampilan', 'Skills', 'Catat latihan dan buat sesuatu yang menunjukkan apa yang kamu pelajari.', 'Log your practice and make something that shows what you learned.'],
  CAREER: ['Karier', 'Career', 'Temukan langkah untuk peran atau pekerjaan yang kamu inginkan.', 'Find a step toward the role or work you want.'],
  BUSINESS: ['Kewirausahaan', 'Entrepreneurship', 'Uji ide sebelum memutuskan langkah usaha berikutnya.', 'Test an idea before deciding what to do next.'],
  FINANCIAL: ['Keuangan', 'Financial growth', 'Buat rencana menabung yang sesuai dengan keadaanmu.', 'Make a savings plan that fits your situation.'],
  IMPACT: ['Dampak sosial', 'Social impact', 'Eksplorasi cara berbagi hal baik dengan orang lain.', 'Explore ways to share what you have learned with others.'],
} as const satisfies Record<DevelopmentDimension, readonly [string, string, string, string]>;

export const growthSteps: { title: LocalCopy; description: LocalCopy }[] = [
  { title: ['Temukan yang berarti', 'Discover What Matters'], description: ['Pilih hal yang ingin kamu kembangkan terlebih dahulu.', 'Choose what you want to work on first.'] },
  { title: ['Susun langkahmu', 'Create Your Journey'], description: ['Ubah impian menjadi langkah yang bisa kamu jalani.', 'Turn a dream into steps you can take.'] },
  { title: ['Nikmati pencapaian kecil', 'Enjoy Small Wins'], description: ['Catat aktivitas yang berhasil kamu jalani hari ini.', 'Record an activity you made time for today.'] },
  { title: ['Temukan ritmemu', 'Keep Growing'], description: ['Tinjau apa yang membantu dan sesuaikan rencana berikutnya.', 'See what helped and adjust your next steps.'] },
];

type GrowthFeature = {
  id: string;
  title: LocalCopy;
  benefit: LocalCopy;
  description: LocalCopy;
  flag?: 'academy' | 'businessStudio';
  planned?: boolean;
};

export const growthFeatures: GrowthFeature[] = [
  { id: 'dashboard', title: ['Dasbor pribadi', 'Personal dashboard'], benefit: ['Tahu apa yang ingin kamu mulai.', 'Know where you want to start.'], description: ['Lihat aktivitas hari ini dan tujuan yang sedang kamu jalani.', 'See today’s activities and the goal you are working toward.'] },
  { id: 'dream', title: ['Peta Impian', 'Dream Map'], benefit: ['Ubah impian menjadi rencana.', 'Turn dreams into plans.'], description: ['Susun langkah yang bisa kamu coba satu per satu.', 'Break a big dream into steps you can try one at a time.'] },
  { id: 'daily', title: ['Langkah Hari Ini', 'Daily Quest'], benefit: ['Hargai pencapaian kecil.', 'Make small wins count.'], description: ['Catat aktivitas yang kamu pilih untuk hari ini.', 'Log the activities you have chosen for today.'] },
  { id: 'progress', title: ['Progresku', 'Growth Progress'], benefit: ['Lihat usahamu dari waktu ke waktu.', 'See how far you have come.'], description: ['Ikuti aktivitas dan level di aplikasi sepanjang perjalananmu.', 'Follow your activity and in-app level over time.'] },
  { id: 'gym', title: ['Gym & Kesehatan', 'Gym & Wellness'], benefit: ['Sedikit lebih kuat setiap hari.', 'A little stronger every day.'], description: ['Catat set, repetisi, dan kondisi tubuhmu. Sesuaikan latihan atau ambil waktu untuk istirahat.', 'Log sets, reps, and how you feel. Adjust your session or take time to recover.'] },
  { id: 'career', title: ['Pengembangan Karier', 'Career Development'], benefit: ['Buka kemungkinan baru.', 'Open new possibilities.'], description: ['Temukan langkah yang sesuai dengan pekerjaan dan keterampilan yang ingin kamu kembangkan.', 'Find next steps for your current role and the skills you want to develop.'] },
  { id: 'agnes', title: ['Level Up Coach', 'Level Up Coach'], benefit: ['Teman menyusun langkah.', 'A companion for your journey.'], description: ['Saat tersedia, Level Up Coach membantu memecah langkah di Peta Impian. Kamu yang memilih mana yang ingin dicoba.', 'When available, Level Up Coach helps break down Dream Map steps. You choose what to try.'] },
  { id: 'academy', title: ['Level Up Academy', 'Level Up Academy'], benefit: ['Pelajari hal baru.', 'Learn something new.'], description: ['Latih keterampilan yang bisa kamu gunakan dalam hidup dan pekerjaan.', 'Practice skills you can use in life and at work.'], flag: 'academy' },
  { id: 'studio', title: ['Business Studio', 'Business Studio'], benefit: ['Bawa ide ke dunia nyata.', 'Bring your ideas to life.'], description: ['Catat asumsi dan rancang cara untuk menguji idemu.', 'Record assumptions and plan a way to test your idea.'], flag: 'businessStudio' },
  { id: 'portfolio', title: ['Portofolioku', 'My Portfolio'], benefit: ['Simpan karya yang berarti bagimu.', 'Keep a record of work that matters to you.'], description: ['Dokumentasikan karya dan bukti belajar untuk melihat perjalananmu.', 'Keep work samples and learning evidence to see how your practice evolves.'] },
  { id: 'rewards', title: ['Hadiah untuk Diriku', 'Rewards'], benefit: ['Apresiasi usahamu.', 'Celebrate your progress.'], description: ['Pilih hadiah pribadi yang ingin kamu hubungkan dengan progresmu di aplikasi.', 'Choose a personal reward to connect with the progress you track in the app.'] },
  { id: 'community', title: ['Komunitas', 'Community'], benefit: ['Bertumbuh bersama.', 'Grow together.'], description: ['Ruang untuk belajar dan berbagi pengalaman dengan orang lain.', 'A space to learn and share experiences with other people.'], planned: true },
];

export const previewActivities: LocalCopy[] = [
  ['Membaca selama 15 menit', 'Read for 15 minutes'],
  ['Bergerak selama 20 menit', 'Move for 20 minutes'],
  ['Sisihkan tabungan untuk impian', 'Set aside savings for a dream'],
  ['Luangkan waktu untuk beristirahat', 'Make time to rest'],
];

export const growthPersonas: { id: string; preset?: string; returning?: boolean; title: LocalCopy; description: LocalCopy }[] = [
  { id: 'student', preset: 'pelajar_mahasiswa', title: ['Pelajar & mahasiswa', 'Students'], description: ['Temukan arah dan pilih keterampilan yang ingin kamu coba.', 'Find direction and choose a skill you want to try.'] },
  { id: 'professional', preset: 'pekerja_profesional', title: ['Pekerja dengan jadwal padat', 'Busy professionals'], description: ['Rencanakan satu langkah karier di sela kesibukan.', 'Plan a career step around your other commitments.'] },
  { id: 'fitness', title: ['Baru mulai berolahraga', 'Fitness beginners'], description: ['Temukan latihan yang sesuai dengan pengalaman dan tenagamu.', 'Find a routine that fits your experience and energy.'] },
  { id: 'entrepreneur', preset: 'pengusaha_umkm', title: ['Wirausaha', 'Entrepreneurs'], description: ['Mulai dari satu uji coba untuk ide usahamu.', 'Start with one small test for your business idea.'] },
  { id: 'returning', returning: true, title: ['Kembali setelah jeda', 'Returning after a break'], description: ['Lihat perjalananmu dan pilih dari mana kamu ingin melanjutkan.', 'Review your journey and decide where to pick up.'] },
  { id: 'rest', title: ['Butuh waktu istirahat', 'Taking it easy'], description: ['Istirahat atau pilih aktivitas ringan yang sesuai dengan kondisimu hari ini.', 'Rest or choose a lighter activity that suits how you feel today.'] },
  { id: 'impact', preset: 'pendidik_komunitas', title: ['Penggerak komunitas', 'Community builders'], description: ['Mulai dari kebutuhan nyata orang yang ingin kamu bantu.', 'Start with a real need in the community you want to support.'] },
  { id: 'job', preset: 'pencari_kerja', title: ['Pencari kerja', 'Job seekers'], description: ['Siapkan satu contoh karya untuk peluang yang ingin kamu kejar.', 'Prepare one work sample for an opportunity you want to pursue.'] },
  { id: 'local', preset: 'petani_produsen', title: ['Produsen lokal', 'Local producers'], description: ['Telusuri cara meningkatkan nilai produk atau menjangkau pelanggan.', 'Explore ways to improve a product or reach customers.'] },
];

export const growthFaq: { q: LocalCopy; a: LocalCopy }[] = [
  { q: ['Untuk siapa Level Up?', 'Who is Level Up for?'], a: ['Level Up cocok untuk kamu yang ingin menata satu bagian hidup, seperti kebiasaan, kesehatan, keterampilan, atau karier.', 'Level Up is for anyone who wants to work on one area of life, such as habits, wellness, skills, or career.'] },
  { q: ['Bagaimana cara memulai?', 'How do I start?'], a: ['Buat akun dengan email atau Google. Pilih satu tujuan, lalu tentukan langkah awal dari rencanamu.', 'Create an account with email or Google. Choose one goal and pick a first step from your plan.'] },
  { q: ['Bagaimana catatan pribadi digunakan?', 'How are my personal notes used?'], a: ['Catatan pribadi seperti jurnal dan mood tidak dibagikan otomatis ke mentor atau platform lain. Kamu bisa meninjau akses data Level Up Coach di Pengaturan → Privasi.', 'Personal notes such as journals and mood are not shared automatically with mentors or other platforms. Review Level Up Coach data access under Settings → Privacy.'] },
  { q: ['Apakah semua fitur langsung tersedia?', 'Can I use every feature right away?'], a: ['Fitur inti bisa digunakan setelah membuat profil. Akses Academy dan Business Studio mengikuti pengaturan peluncuran. Komunitas masih direncanakan.', 'Core tools are available after you set up a profile. Academy and Business Studio access depends on rollout settings. Community is planned.'] },
];
