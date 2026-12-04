import type { Language } from '../types';

export const categories = ['chest', 'back', 'shoulder', 'arms', 'legs', 'core', 'full', 'cardio', 'mobility', 'stretch', 'warmup', 'cooldown'] as const;
export type ExerciseCategory = typeof categories[number];
export type Equipment = 'none' | 'chair' | 'band' | 'dumbbell' | 'machine' | 'cable' | 'bike';
export type Tracking = 'load' | 'reps' | 'time' | 'distance' | 'hold';
export type GymLocation = 'home' | 'equipped' | 'gym' | 'outdoor';
export interface Exercise {
  id: string;
  name: Record<Language, string>;
  category: ExerciseCategory;
  primary: ExerciseCategory;
  secondary: ExerciseCategory[];
  gear: Equipment;
  tracking: Tracking;
  difficulty: 'beginner' | 'intermediate';
  cue: Record<Language, string>;
}

export const categoryNames: Record<ExerciseCategory, [string, string]> = {
  chest:['Dada','Chest'], back:['Punggung','Back'], shoulder:['Bahu','Shoulders'], arms:['Lengan','Arms'],
  legs:['Kaki','Legs'], core:['Otot inti','Core'], full:['Seluruh tubuh','Full body'], cardio:['Kardio','Cardio'],
  mobility:['Mobilitas','Mobility'], stretch:['Peregangan','Stretching'], warmup:['Pemanasan','Warm-up'], cooldown:['Pendinginan','Cool-down'],
};
export const equipmentNames: Record<Equipment, [string,string]> = {
  none:['Tanpa alat','No equipment'], chair:['Kursi atau bangku stabil','Stable chair or bench'], band:['Resistance band','Resistance band'],
  dumbbell:['Dumbel','Dumbbells'], machine:['Mesin gym','Gym machine'], cable:['Mesin kabel','Cable machine'], bike:['Sepeda','Bike'],
};
export const locationGear: Record<GymLocation, Equipment[]> = {
  home:['none','chair'], equipped:['none','chair','band','dumbbell','bike'], gym:['none','chair','band','dumbbell','machine','cable','bike'], outdoor:['none','bike'],
};

type Row = [string, string, string, ExerciseCategory, Equipment, Tracking, string, string, ExerciseCategory[]?, boolean?];
const rows: Row[] = [
  ['wall-push','Push-up dinding','Wall push-up','chest','none','reps','Tumpu tangan pada dinding dan tekuk siku perlahan.','Place hands on a wall and bend the elbows slowly.',['arms']],
  ['incline-push','Push-up miring','Incline push-up','chest','chair','reps','Gunakan bangku yang tidak bergeser. Jaga tubuh tetap panjang.','Use a bench that cannot slide. Keep your body long.',['core','arms']],
  ['knee-push','Push-up lutut','Knee push-up','chest','none','reps','Tumpu lutut dan tangan. Turunkan dada sambil menjaga pinggul stabil.','Support yourself on knees and hands. Lower your chest with hips steady.',['arms']],
  ['chest-press','Chest press mesin','Machine chest press','chest','machine','load','Atur pegangan setinggi dada. Dorong dan kembalikan dengan pelan.','Set the handles at chest height. Press and return slowly.',['arms']],
  ['floor-press','Floor press dumbel','Dumbbell floor press','chest','dumbbell','load','Berbaring dan tekuk lutut. Turunkan siku sampai menyentuh lantai perlahan.','Lie with knees bent. Lower your elbows gently to the floor.',['arms']],
  ['band-press','Chest press band','Band chest press','chest','band','reps','Periksa titik jangkar, lalu dorong tangan ke depan dari dada.','Check the anchor, then press your hands forward from your chest.',['arms']],
  ['elbow-pull','Tarik siku tanpa beban','Unloaded elbow row','back','none','reps','Tarik siku ke belakang tanpa mengangkat bahu.','Pull your elbows back without shrugging.',['shoulder']],
  ['band-row','Row dengan band','Band row','back','band','reps','Tarik tangan ke arah rusuk dan lepaskan pelan.','Pull your hands toward your ribs and release slowly.',['arms']],
  ['cable-row','Row kabel duduk','Seated cable row','back','cable','load','Duduk tegak, tarik dari siku, lalu luruskan lengan perlahan.','Sit tall, pull through the elbows, then straighten your arms slowly.',['arms']],
  ['db-row','Row dumbel satu tangan','One-arm dumbbell row','back','dumbbell','load','Sangga satu tangan pada bangku stabil. Tarik dumbel ke sisi pinggang.','Support one hand on a stable bench. Row toward your hip.',['core','arms']],
  ['lat-pulldown','Lat pulldown mesin','Lat pulldown','back','machine','load','Tarik palang ke arah dada atas tanpa mengayun.','Pull the bar toward your upper chest without swinging.',['arms']],
  ['machine-row','Row mesin','Machine row','back','machine','load','Atur penyangga dada, lalu tarik pegangan tanpa mengangkat bahu.','Adjust the chest pad and row without shrugging.',['arms']],
  ['wall-slide','Wall slide bahu','Wall slide','shoulder','none','reps','Geser lengan di dinding sejauh nyaman, lalu turunkan.','Slide your arms up a wall within a comfortable range, then lower.',['back']],
  ['scaption','Angkat lengan diagonal','Scaption','shoulder','none','reps','Angkat lengan sedikit ke depan dari sisi tubuh.','Raise your arms slightly forward of your sides.'],
  ['db-shoulder','Tekan dumbel di atas kepala','Dumbbell shoulder press','shoulder','dumbbell','load','Mulai setinggi bahu dan dorong ke atas sejauh nyaman.','Start at shoulder level and press overhead within a comfortable range.',['arms'],true],
  ['side-raise','Angkat dumbel ke samping','Dumbbell lateral raise','shoulder','dumbbell','load','Angkat beban ringan ke samping tanpa mengayun.','Raise light weights to the sides without swinging.'],
  ['band-external','Rotasi luar bahu dengan band','Band external rotation','shoulder','band','reps','Jaga siku di sisi tubuh. Putar lengan bawah ke luar.','Keep the elbow at your side. Rotate the forearm out.',['back']],
  ['db-curl','Biceps curl dumbel','Dumbbell curl','arms','dumbbell','load','Tekuk siku dengan pergelangan stabil. Turunkan terkontrol.','Bend the elbows with wrists steady. Lower under control.'],
  ['hammer-curl','Hammer curl dumbel','Dumbbell hammer curl','arms','dumbbell','load','Hadapkan telapak tangan ke dalam dan hindari ayunan tubuh.','Keep palms facing in and avoid swinging your body.'],
  ['band-curl','Biceps curl band','Band curl','arms','band','reps','Injak band dengan aman, lalu tekuk siku.','Stand securely on the band and bend your elbows.'],
  ['cable-extension','Triceps pushdown kabel','Cable triceps pushdown','arms','cable','load','Jaga siku di sisi tubuh lalu luruskan lengan ke bawah.','Keep elbows at your sides and extend your arms down.'],
  ['sit-stand','Duduk-berdiri dari kursi','Chair sit-to-stand','legs','chair','reps','Berdiri dari kursi stabil, lalu duduk kembali perlahan.','Stand from a stable chair, then sit down slowly.',['core']],
  ['squat','Squat tanpa beban','Bodyweight squat','legs','none','reps','Tekuk lutut dan pinggul sejauh nyaman. Berdiri kembali tanpa melompat.','Bend knees and hips to a comfortable depth. Stand without jumping.',['core']],
  ['bridge','Glute bridge','Glute bridge','legs','none','reps','Tekuk lutut sambil berbaring. Angkat pinggul tanpa melengkungkan punggung.','Lie with knees bent. Lift hips without arching the back.',['core']],
  ['heel-raise','Jinjit berdiri','Standing heel raise','legs','none','reps','Dekatkan tangan pada penopang dan angkat tumit perlahan.','Keep support nearby and raise heels slowly.'],
  ['reverse-lunge','Lunge mundur','Reverse lunge','legs','none','reps','Langkahkan satu kaki ke belakang dan kembali tanpa kehilangan keseimbangan.','Step one foot back and return without losing balance.',['core'],true],
  ['leg-press','Leg press','Leg press','legs','machine','load','Atur kursi. Dorong platform tanpa mengunci lutut.','Adjust the seat. Press without locking your knees.'],
  ['leg-curl','Leg curl mesin','Machine leg curl','legs','machine','load','Atur bantalan di atas tumit dan tekuk lutut perlahan.','Set the pad above your heels and bend your knees slowly.'],
  ['leg-extension','Leg extension mesin','Machine leg extension','legs','machine','load','Sejajarkan lutut dengan poros mesin. Luruskan tanpa hentakan.','Align knees with the pivot. Extend without jerking.'],
  ['goblet','Goblet squat','Goblet squat','legs','dumbbell','load','Pegang dumbel dekat dada dan pilih kedalaman yang nyaman.','Hold a dumbbell close to the chest and use a comfortable depth.',['core'],true],
  ['dead-bug','Dead bug','Dead bug','core','none','reps','Gerakkan lengan dan kaki berlawanan sambil menjaga punggung stabil.','Move opposite arm and leg while keeping your back steady.'],
  ['bird-dog','Bird dog','Bird dog','core','none','reps','Dari posisi merangkak, rentangkan lengan dan kaki berlawanan.','From hands and knees, reach opposite arm and leg.',['back']],
  ['knee-plank','Plank bertumpu lutut','Knee plank','core','none','hold','Tumpu siku dan lutut. Bernapas selama menahan posisi.','Support yourself on elbows and knees. Breathe while holding.',['shoulder']],
  ['side-knee-plank','Plank samping lutut','Kneeling side plank','core','none','hold','Tumpu lengan dan lutut bawah. Angkat pinggul sejauh nyaman.','Support yourself on your lower arm and knee. Lift your hips comfortably.'],
  ['pallof','Pallof press dengan band','Band Pallof press','core','band','reps','Berdiri menyamping dari jangkar. Dorong tangan sambil menjaga badan menghadap depan.','Stand sideways to the anchor. Press hands forward without rotating.'],
  ['march-reach','Jalan di tempat dan raih','March and reach','full','none','time','Angkat kaki bergantian dan raih lengan sejauh nyaman.','Alternate lifting your feet and reaching comfortably.',['legs','shoulder']],
  ['farmers-walk','Jalan membawa dumbel','Dumbbell farmer carry','full','dumbbell','time','Pegang beban di sisi tubuh dan berjalan tegak di jalur kosong.','Hold weights at your sides and walk tall along a clear path.',['arms','core']],
  ['wall-squat-hold','Tahan squat dinding','Wall squat hold','legs','none','hold','Bersandar pada dinding, turunkan badan sedikit dan tetap bernapas.','Lean on a wall, slide down slightly, and keep breathing.',['core']],
  ['walk','Jalan kaki','Walking','cardio','none','distance','Pilih rute datar dan kecepatan yang memungkinkan bercakap.','Choose a level route and a pace that lets you talk.',['legs']],
  ['easy-walk','Jalan santai berbatas waktu','Easy timed walk','cardio','none','time','Mulai pelan di jalur yang bebas rintangan.','Start slowly on a clear path.',['legs']],
  ['bike-ride','Bersepeda','Cycling','cardio','bike','distance','Pilih jalur atau alat yang sesuai. Tambah kecepatan secara bertahap.','Choose a suitable route or machine. Build pace gradually.',['legs']],
  ['treadmill','Jalan di treadmill','Treadmill walk','cardio','machine','distance','Mulai dari kecepatan rendah dan gunakan pengaman alat.','Start at a low speed and use the machine safety clip.',['legs']],
  ['step-touch','Langkah menyamping','Side step touch','cardio','none','time','Langkah ke samping dan rapatkan kaki, bergantian arah.','Step sideways and bring your feet together, alternating sides.',['legs']],
  ['ankle-circle','Putaran pergelangan kaki','Ankle circles','mobility','none','reps','Putar pergelangan kaki sambil duduk, berganti arah.','Circle the ankle while seated, then change direction.',['legs']],
  ['cat-cow','Cat-cow','Cat-cow','mobility','none','reps','Dari posisi merangkak, lengkungkan punggung pelan ke dua arah.','On hands and knees, gently curve your back in both directions.',['back']],
  ['thoracic-turn','Rotasi punggung atas','Thoracic rotation','mobility','none','reps','Putar dada perlahan tanpa memaksa jangkauan.','Rotate your upper body slowly without forcing the range.',['back']],
  ['hip-hinge','Latihan hip hinge','Hip hinge practice','mobility','none','reps','Dorong pinggul ke belakang dengan lutut sedikit tekuk.','Move hips back with knees slightly bent.',['legs']],
  ['calf-stretch','Peregangan betis','Calf stretch','stretch','none','hold','Letakkan satu kaki di belakang dan pertahankan tumit di lantai.','Step one foot back and keep the heel on the floor.',['legs']],
  ['chest-stretch','Peregangan dada di pintu','Doorway chest stretch','stretch','none','hold','Letakkan lengan pada bingkai pintu yang kokoh dan maju sedikit.','Rest your arm on a sturdy doorframe and step forward gently.',['chest']],
  ['seated-hamstring','Peregangan paha belakang duduk','Seated hamstring stretch','stretch','chair','hold','Luruskan satu kaki dan condong sedikit dari pinggul.','Extend one leg and lean slightly from the hips.',['legs']],
  ['warm-march','Pemanasan jalan di tempat','Warm-up march','warmup','none','time','Mulai dengan langkah pendek dan ritme nyaman.','Start with small steps at a comfortable pace.',['legs']],
  ['warm-shoulders','Pemanasan putar bahu','Warm-up shoulder circles','warmup','none','reps','Putar bahu perlahan, lalu ganti arah.','Roll your shoulders slowly, then reverse direction.',['shoulder']],
  ['cool-walk','Pendinginan jalan pelan','Cool-down walk','cooldown','none','time','Turunkan kecepatan berjalan secara bertahap.','Slow your walking pace gradually.',['legs']],
  ['cool-breathe','Pendinginan napas tenang','Cool-down breathing','cooldown','none','time','Duduk atau berdiri nyaman dan biarkan napas melambat.','Sit or stand comfortably and let your breathing slow.',['core']],
];

export const exercises: Exercise[] = rows.map(([id, idName, enName, category, gear, tracking, idCue, enCue, secondary = [], intermediate]) => ({
  id, name:{id:idName,en:enName}, category, primary: ['cardio','mobility','stretch','warmup','cooldown'].includes(category) ? secondary[0] || 'full' : category,
  secondary, gear, tracking, difficulty: intermediate ? 'intermediate' : 'beginner', cue:{id:idCue,en:enCue},
}));
export const exerciseById = new Map(exercises.map(exercise => [exercise.id, exercise]));

export function alternatives(exercise: Exercise, available?: Equipment[]): Exercise[] {
  return exercises.filter(candidate => candidate.id !== exercise.id && candidate.category === exercise.category &&
    candidate.difficulty === 'beginner' && (!available || available.includes(candidate.gear))).slice(0, 4);
}
