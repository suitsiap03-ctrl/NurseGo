/**
 * NurseGo postoperative nursing-care catalogue.
 * Educational decision support for the 7 MVP procedures.
 * Summaries are original paraphrases; verify exact 3S wording in the official PPNI books.
 */

export interface CareDiagnosisTemplate {
  id: string;
  code: string;
  name: string;
  category: string;
  diagnosisDraft: string;
  outcomeCode: string;
  outcomeName: string;
  outcomeIndicators: string[];
  interventionCode: string;
  interventionName: string;
  interventionGroups: {
    observasi: string[];
    terapeutik: string[];
    edukasi: string[];
    kolaborasi: string[];
  };
  clinicalCheck: string;
}

export interface SurgerySopTemplate {
  id: string;
  name: string;
  purpose: string;
  steps: string[];
  escalation: string[];
}

const COMMON_DIAGNOSES: Record<string, CareDiagnosisTemplate> = {
  pain: {
    id: 'pain',
    code: 'D.0077',
    name: 'Nyeri Akut',
    category: 'Nyeri dan Kenyamanan',
    diagnosisDraft: 'Nyeri Akut (D.0077) berhubungan dengan agen pencedera fisik (prosedur pembedahan).',
    outcomeCode: 'L.08066',
    outcomeName: 'Tingkat Nyeri — menurun',
    outcomeIndicators: ['Keluhan nyeri menurun', 'Ekspresi meringis menurun', 'Sikap protektif dan gelisah menurun', 'Kemampuan beristirahat meningkat'],
    interventionCode: 'I.08238',
    interventionName: 'Manajemen Nyeri',
    interventionGroups: {
      observasi: ['Kaji lokasi, karakteristik, durasi, frekuensi, kualitas, dan intensitas nyeri.', 'Nilai skala nyeri dengan instrumen yang konsisten.', 'Amati respons nonverbal dan faktor yang memperberat atau mengurangi nyeri.', 'Evaluasi respons dan efek samping terapi yang sedang digunakan.'],
      terapeutik: ['Bantu pasien menemukan posisi yang nyaman dan mendukung istirahat.', 'Fasilitasi teknik nonfarmakologis yang sesuai, misalnya napas terkontrol atau distraksi.', 'Dukung penyanggaan area insisi saat batuk atau bergerak bila sesuai jenis operasi.'],
      edukasi: ['Jelaskan cara melaporkan nyeri sebelum menjadi berat.', 'Ajarkan teknik nonfarmakologis dan penggunaan obat sesuai resep.', 'Jelaskan bahwa peningkatan nyeri mendadak atau tidak terkendali perlu dilaporkan.'],
      kolaborasi: ['Kolaborasikan analgesik sesuai instruksi dokter dan evaluasi responsnya.'],
    },
    clinicalCheck: 'Pilih hanya bila hasil pengkajian menunjukkan nyeri aktual. Catat skala awal dan target individual.',
  },
  infection: {
    id: 'infection',
    code: 'D.0142',
    name: 'Risiko Infeksi',
    category: 'Keamanan dan Proteksi',
    diagnosisDraft: 'Risiko Infeksi (D.0142) dibuktikan dengan faktor risiko berupa efek prosedur invasif/luka operasi.',
    outcomeCode: 'L.14137',
    outcomeName: 'Tingkat Infeksi — menurun/tidak terjadi',
    outcomeIndicators: ['Demam tidak terjadi atau menurun', 'Kemerahan, bengkak, nyeri, dan drainase abnormal pada luka tidak meningkat', 'Kondisi luka membaik', 'Tanda infeksi sistemik tidak ditemukan'],
    interventionCode: 'I.14539',
    interventionName: 'Pencegahan Infeksi',
    interventionGroups: {
      observasi: ['Pantau suhu dan tanda infeksi lokal maupun sistemik.', 'Amati luka: kemerahan meluas, bengkak, hangat, nyeri bertambah, bau, atau cairan purulen.', 'Tinjau faktor risiko pasien, termasuk komorbiditas dan kondisi luka.'],
      terapeutik: ['Lakukan kebersihan tangan sebelum dan sesudah kontak.', 'Gunakan teknik bersih/aseptik sesuai jenis tindakan dan kebijakan fasilitas.', 'Jaga balutan dan area luka sesuai instruksi perawatan.'],
      edukasi: ['Ajarkan pasien/keluarga kebersihan tangan dan perawatan luka sesuai instruksi.', 'Jelaskan tanda infeksi dan kapan harus menghubungi tenaga kesehatan.', 'Anjurkan tidak mengoleskan bahan atau obat pada luka tanpa instruksi.'],
      kolaborasi: ['Kolaborasikan pemeriksaan atau terapi antimikroba bila diindikasikan oleh dokter.'],
    },
    clinicalCheck: 'Diagnosis risiko digunakan bila belum ada tanda infeksi aktual. Bila tanda infeksi muncul, lakukan pengkajian dan eskalasi klinis.',
  },
  mobility: {
    id: 'mobility',
    code: 'D.0054',
    name: 'Gangguan Mobilitas Fisik',
    category: 'Aktivitas dan Istirahat',
    diagnosisDraft: 'Gangguan Mobilitas Fisik (D.0054) berhubungan dengan nyeri/penurunan kekuatan atau keterbatasan gerak pascaoperasi.',
    outcomeCode: 'L.05042',
    outcomeName: 'Mobilitas Fisik — meningkat',
    outcomeIndicators: ['Pergerakan ekstremitas meningkat', 'Kekuatan otot membaik', 'Rentang gerak meningkat sesuai batas aman', 'Kemampuan berpindah dan ambulasi meningkat', 'Nyeri saat bergerak menurun'],
    interventionCode: 'I.05173',
    interventionName: 'Dukungan Mobilisasi',
    interventionGroups: {
      observasi: ['Kaji kemampuan bergerak, kekuatan, keseimbangan, nyeri, dan kebutuhan alat bantu.', 'Pantau toleransi aktivitas dan kondisi umum sebelum, selama, serta setelah mobilisasi.', 'Periksa pembatasan gerak atau tumpuan beban dari dokter/fisioterapis.'],
      terapeutik: ['Bantu perubahan posisi dan mobilisasi bertahap sesuai toleransi.', 'Pastikan lingkungan aman, alas kaki sesuai, dan alat bantu tersedia.', 'Libatkan keluarga sebagai pendamping bila pasien menyetujui.'],
      edukasi: ['Jelaskan tujuan dan tahapan mobilisasi yang aman.', 'Ajarkan latihan yang memang diizinkan dalam rencana rehabilitasi.', 'Tekankan untuk tidak melampaui batas tumpuan atau rentang gerak yang ditetapkan.'],
      kolaborasi: ['Kolaborasikan program fisioterapi dan alat bantu dengan tim rehabilitasi.'],
    },
    clinicalCheck: 'Sesuaikan program dengan jenis operasi, instruksi weight-bearing, kondisi hemodinamik, dan risiko jatuh.',
  },
  knowledge: {
    id: 'knowledge',
    code: 'D.0111',
    name: 'Defisit Pengetahuan',
    category: 'Perilaku dan Edukasi Kesehatan',
    diagnosisDraft: 'Defisit Pengetahuan (D.0111) berhubungan dengan kurang terpapar informasi tentang perawatan pascaoperasi.',
    outcomeCode: 'L.12111',
    outcomeName: 'Tingkat Pengetahuan — meningkat',
    outcomeIndicators: ['Kemampuan menjelaskan perawatan meningkat', 'Perilaku sesuai anjuran meningkat', 'Kemampuan mengenali tanda bahaya meningkat'],
    interventionCode: 'I.12383',
    interventionName: 'Edukasi Kesehatan',
    interventionGroups: {
      observasi: ['Kaji pengetahuan awal, kesiapan belajar, bahasa, dan kebutuhan informasi pasien/keluarga.', 'Identifikasi hambatan memahami instruksi.'],
      terapeutik: ['Sediakan materi edukasi ringkas dan libatkan keluarga sesuai persetujuan pasien.', 'Gunakan metode teach-back atau demonstrasi ulang.'],
      edukasi: ['Jelaskan perawatan luka, aktivitas, nutrisi, obat sesuai resep, dan jadwal kontrol.', 'Jelaskan tanda bahaya spesifik operasi dan jalur menghubungi layanan kesehatan.', 'Berikan instruksi tertulis agar dapat dibaca kembali di rumah.'],
      kolaborasi: ['Koordinasikan edukasi lanjutan dengan dokter, perawat, fisioterapis, atau tenaga terkait.'],
    },
    clinicalCheck: 'Gunakan bila ditemukan kesenjangan pengetahuan; jangan menyimpulkan defisit hanya karena pasien belum pernah menerima edukasi.',
  },
  skin: {
    id: 'skin',
    code: 'D.0129',
    name: 'Gangguan Integritas Kulit/Jaringan',
    category: 'Keamanan dan Proteksi',
    diagnosisDraft: 'Gangguan Integritas Kulit/Jaringan (D.0129) berhubungan dengan faktor mekanis/prosedur pembedahan.',
    outcomeCode: 'L.14125',
    outcomeName: 'Integritas Kulit dan Jaringan — meningkat',
    outcomeIndicators: ['Kerusakan jaringan menurun', 'Kerusakan lapisan kulit menurun', 'Kemerahan dan drainase abnormal menurun', 'Penyembuhan luka menunjukkan perkembangan'],
    interventionCode: 'I.14564',
    interventionName: 'Perawatan Luka',
    interventionGroups: {
      observasi: ['Amati lokasi, ukuran, tepi, kondisi kulit sekitar, drainase, warna, dan bau luka.', 'Pantau tanda infeksi, perdarahan, dehisensi, atau nekrosis.'],
      terapeutik: ['Lakukan perawatan luka sesuai instruksi klinis, jenis balutan, dan kebijakan fasilitas.', 'Pertahankan teknik aseptik sesuai prosedur.', 'Pastikan balutan tidak terlalu ketat dan alat drain tetap aman bila ada.'],
      edukasi: ['Ajarkan cara menjaga luka tetap bersih dan kering sesuai instruksi.', 'Jelaskan tanda dehisensi, perdarahan, dan infeksi yang perlu segera dilaporkan.'],
      kolaborasi: ['Kolaborasikan evaluasi luka atau kebutuhan perawatan lanjutan dengan tim bedah.'],
    },
    clinicalCheck: 'Luka insisi yang tertutup dan sedang sembuh tidak otomatis berarti diagnosis aktual; nilai kondisi jaringan dan dokumentasikan temuan objektif.',
  },
  nausea: {
    id: 'nausea',
    code: 'D.0076',
    name: 'Nausea',
    category: 'Nyeri dan Kenyamanan',
    diagnosisDraft: 'Nausea (D.0076) berhubungan dengan efek agen farmakologis/iritasi gastrointestinal, bila sesuai hasil pengkajian.',
    outcomeCode: 'L.08065',
    outcomeName: 'Tingkat Nausea — menurun',
    outcomeIndicators: ['Keluhan mual menurun', 'Perasaan ingin muntah menurun', 'Nafsu makan membaik', 'Toleransi asupan meningkat'],
    interventionCode: 'I.03117',
    interventionName: 'Manajemen Mual',
    interventionGroups: {
      observasi: ['Kaji pengalaman, frekuensi, intensitas, dan faktor pemicu mual.', 'Pantau muntah, asupan cairan/makanan, dan tanda dehidrasi.'],
      terapeutik: ['Kurangi bau atau rangsangan lingkungan yang memicu mual.', 'Fasilitasi porsi kecil dan bertahap sesuai toleransi serta diet yang diizinkan.'],
      edukasi: ['Anjurkan melaporkan muntah berulang atau tidak mampu mempertahankan cairan.', 'Jelaskan cara mengurangi pemicu mual yang teridentifikasi.'],
      kolaborasi: ['Kolaborasikan antiemetik sesuai resep dan pantau respons.'],
    },
    clinicalCheck: 'Pilih hanya bila pasien mengeluh mual atau menunjukkan indikator yang sesuai; muntah persisten memerlukan evaluasi medis.',
  },
  bleeding: {
    id: 'bleeding',
    code: 'D.0012',
    name: 'Risiko Perdarahan',
    category: 'Sirkulasi',
    diagnosisDraft: 'Risiko Perdarahan (D.0012) dibuktikan dengan faktor risiko terkait prosedur pembedahan/terapi yang meningkatkan risiko perdarahan.',
    outcomeCode: 'L.02017',
    outcomeName: 'Tingkat Perdarahan — menurun/tidak terjadi',
    outcomeIndicators: ['Tidak terdapat perdarahan baru atau bertambah', 'Tanda vital tetap dalam rentang target individual', 'Kondisi balutan/drain tidak menunjukkan peningkatan darah yang tidak wajar', 'Hemoglobin/hematokrit membaik bila diperiksa'],
    interventionCode: 'I.02067',
    interventionName: 'Pencegahan Perdarahan',
    interventionGroups: {
      observasi: ['Pantau perdarahan pada luka, balutan, drain, dan perdarahan lain.', 'Amati pucat, lemah, pusing, sinkop, takikardia, atau penurunan tekanan darah.', 'Tinjau hasil hemoglobin/hematokrit dan koagulasi bila tersedia.'],
      terapeutik: ['Pastikan balutan dan drain terpasang aman; jangan melepas atau memanipulasi tanpa instruksi.', 'Bantu pasien menghindari aktivitas yang dilarang oleh tim bedah.'],
      edukasi: ['Ajarkan tanda perdarahan yang harus segera dilaporkan.', 'Jelaskan agar pasien tidak menghentikan atau menambah obat pengencer darah tanpa arahan dokter.'],
      kolaborasi: ['Segera koordinasikan temuan perdarahan dengan dokter/tim bedah; pemeriksaan dan terapi mengikuti instruksi medis.'],
    },
    clinicalCheck: 'Diagnosis risiko hanya untuk faktor risiko tanpa perdarahan aktual. Perdarahan aktif atau tanda syok adalah kondisi darurat.',
  },
  falls: {
    id: 'falls',
    code: 'D.0143',
    name: 'Risiko Jatuh',
    category: 'Keamanan dan Proteksi',
    diagnosisDraft: 'Risiko Jatuh (D.0143) dibuktikan dengan faktor risiko berupa keterbatasan mobilitas/kelemahan atau gangguan keseimbangan pascaoperasi.',
    outcomeCode: 'L.14138',
    outcomeName: 'Tingkat Jatuh — menurun',
    outcomeIndicators: ['Jatuh saat berdiri, berjalan, berpindah, atau di kamar mandi tidak terjadi', 'Kemampuan menggunakan alat bantu meningkat', 'Lingkungan rumah lebih aman'],
    interventionCode: 'I.14540',
    interventionName: 'Pencegahan Jatuh',
    interventionGroups: {
      observasi: ['Kaji riwayat jatuh, keseimbangan, kekuatan, pusing saat berdiri, dan efek obat.', 'Nilai risiko lingkungan: lantai licin, pencahayaan, tangga, kamar mandi, dan hambatan berjalan.'],
      terapeutik: ['Pastikan jalur berjalan bebas hambatan dan penerangan cukup.', 'Pastikan alat bantu sesuai dan digunakan dengan benar.', 'Dampingi perpindahan atau ambulasi bila diperlukan.'],
      edukasi: ['Anjurkan pasien meminta bantuan saat belum aman berjalan sendiri.', 'Ajarkan penggunaan alas kaki antiselip dan alat bantu sesuai instruksi.', 'Edukasi keluarga untuk menata lingkungan rumah agar aman.'],
      kolaborasi: ['Kolaborasikan evaluasi fisioterapi dan peninjauan obat yang dapat meningkatkan risiko jatuh.'],
    },
    clinicalCheck: 'Pilih bila hasil skrining menunjukkan faktor risiko jatuh. Sesuaikan dengan kemampuan pasien dan lingkungan rumah.',
  },
  lactation: {
    id: 'lactation',
    code: 'D.0029',
    name: 'Menyusui Tidak Efektif',
    category: 'Nutrisi dan Cairan',
    diagnosisDraft: 'Menyusui Tidak Efektif (D.0029) berhubungan dengan kurang terpapar informasi/ketidaknyamanan pascaoperasi, bila didukung pengkajian.',
    outcomeCode: 'L.03029',
    outcomeName: 'Status Menyusui — membaik',
    outcomeIndicators: ['Perlekatan bayi meningkat', 'Kemampuan ibu memposisikan bayi meningkat', 'Tetesan/pancaran ASI membaik', 'Kepercayaan diri ibu meningkat'],
    interventionCode: 'I.12393',
    interventionName: 'Edukasi Menyusui',
    interventionGroups: {
      observasi: ['Kaji tujuan, kesiapan, kenyamanan, dan masalah menyusui yang dialami ibu.', 'Amati posisi, perlekatan, dan tanda kecukupan asupan bayi sesuai kompetensi.'],
      terapeutik: ['Bantu ibu menemukan posisi menyusui yang tidak menekan area insisi.', 'Fasilitasi dukungan keluarga dan privasi.'],
      edukasi: ['Ajarkan posisi dan perlekatan yang nyaman serta tanda bayi menyusu efektif.', 'Jelaskan cara meminta bantuan bila nyeri atau produksi ASI menjadi kendala.'],
      kolaborasi: ['Kolaborasikan dengan konselor laktasi/bidan/dokter bila masalah menetap atau bayi berisiko.'],
    },
    clinicalCheck: 'Khusus ibu pasca-SC atau operasi payudara bila terdapat masalah menyusui aktual; jangan dipilih otomatis hanya karena pasien menjalani operasi.',
  },

  activityIntolerance: {
    id: 'activityIntolerance', code: 'D.0056', name: 'Intoleransi Aktivitas',
    category: 'Aktivitas dan Istirahat',
    diagnosisDraft: 'Intoleransi Aktivitas (D.0056) berhubungan dengan kelemahan/ketidakseimbangan antara suplai dan kebutuhan oksigen, bila didukung keluhan lelah atau respons fisiologis saat aktivitas.',
    outcomeCode: 'L.05047', outcomeName: 'Toleransi Aktivitas — meningkat',
    outcomeIndicators: ['Keluhan lelah menurun', 'Frekuensi nadi dan napas lebih stabil setelah aktivitas', 'Kemampuan melakukan aktivitas sehari-hari meningkat', 'Jarak atau durasi aktivitas meningkat sesuai toleransi'],
    interventionCode: 'I.05178', interventionName: 'Manajemen Energi',
    interventionGroups: {
      observasi: ['Identifikasi gangguan fungsi tubuh yang menyebabkan kelelahan.', 'Monitor kelelahan fisik dan emosional serta respons nadi, napas, dan tekanan darah sebelum-sesudah aktivitas.', 'Identifikasi pola tidur dan aktivitas harian.'],
      terapeutik: ['Atur keseimbangan aktivitas dan istirahat.', 'Bantu aktivitas perawatan diri sesuai kemampuan dan tingkatkan secara bertahap.', 'Fasilitasi latihan rentang gerak atau mobilisasi sesuai batas aman pascaoperasi.'],
      edukasi: ['Anjurkan aktivitas bertahap dan berhenti bila timbul sesak, pusing, nyeri dada, atau kelelahan berat.', 'Ajarkan teknik menghemat energi dan menyusun prioritas aktivitas.'],
      kolaborasi: ['Kolaborasikan program rehabilitasi atau fisioterapi bila diperlukan.'],
    },
    clinicalCheck: 'Jangan disamakan dengan Gangguan Mobilitas Fisik. Pilih bila aktivitas menimbulkan kelelahan atau respons fisiologis tidak adekuat; nilai anemia, nyeri, dan komplikasi lain.',
  },
  anxiety: {
    id: 'anxiety', code: 'D.0080', name: 'Ansietas',
    category: 'Psikologis',
    diagnosisDraft: 'Ansietas (D.0080) berhubungan dengan krisis situasional/perubahan status kesehatan, bila didukung rasa khawatir, gelisah, atau tegang.',
    outcomeCode: 'L.09093', outcomeName: 'Tingkat Ansietas — menurun',
    outcomeIndicators: ['Verbalisasi khawatir menurun', 'Perilaku gelisah dan tegang menurun', 'Frekuensi napas dan nadi lebih stabil', 'Konsentrasi dan pola tidur membaik'],
    interventionCode: 'I.09314', interventionName: 'Reduksi Ansietas',
    interventionGroups: {
      observasi: ['Identifikasi waktu, situasi, dan pemicu perubahan ansietas.', 'Monitor tanda ansietas verbal maupun nonverbal.', 'Kaji pemahaman pasien mengenai kondisi dan rencana pemulihan.'],
      terapeutik: ['Bangun suasana terapeutik, dengarkan kekhawatiran, dan dampingi pasien bila memungkinkan.', 'Berikan kesempatan pasien mengungkapkan perasaan dan libatkan keluarga atas persetujuan pasien.'],
      edukasi: ['Jelaskan informasi pemulihan dengan bahasa sederhana dan bertahap.', 'Ajarkan napas terkontrol atau teknik relaksasi yang dapat dilakukan pasien.'],
      kolaborasi: ['Kolaborasikan dukungan psikologis atau terapi lain bila ansietas berat atau menetap.'],
    },
    clinicalCheck: 'Gunakan bila ditemukan tanda dan gejala ansietas. Rasa khawatir sesaat tanpa gangguan fungsi tidak otomatis menjadi diagnosis.',
  },
  sleep: {
    id: 'sleep', code: 'D.0055', name: 'Gangguan Pola Tidur',
    category: 'Aktivitas dan Istirahat',
    diagnosisDraft: 'Gangguan Pola Tidur (D.0055) berhubungan dengan hambatan lingkungan/ketidaknyamanan fisik pascaoperasi, bila didukung keluhan gangguan tidur.',
    outcomeCode: 'L.05045', outcomeName: 'Pola Tidur — membaik',
    outcomeIndicators: ['Keluhan sulit tidur menurun', 'Keluhan sering terjaga menurun', 'Keluhan tidak puas tidur menurun', 'Pola dan durasi tidur membaik'],
    interventionCode: 'I.05174', interventionName: 'Dukungan Tidur',
    interventionGroups: {
      observasi: ['Identifikasi pola, kebiasaan, dan faktor yang mengganggu tidur.', 'Kaji nyeri, sesak, kecemasan, nokturia, atau efek obat yang mengganggu tidur.'],
      terapeutik: ['Atur pencahayaan, kebisingan, suhu, dan kenyamanan posisi tidur.', 'Kelompokkan tindakan keperawatan bila memungkinkan agar waktu istirahat tidak sering terputus.', 'Bantu mengatasi ketidaknyamanan sebelum waktu tidur.'],
      edukasi: ['Jelaskan pentingnya tidur untuk pemulihan.', 'Anjurkan rutinitas tidur dan membatasi kafein menjelang tidur bila sesuai.'],
      kolaborasi: ['Kolaborasikan penanganan nyeri atau gejala penyerta yang mengganggu tidur.'],
    },
    clinicalCheck: 'Pilih bila ada keluhan atau perubahan pola tidur yang bermakna. Cari penyebab yang dapat diperbaiki, terutama nyeri dan lingkungan.',
  },
  nutrition: {
    id: 'nutrition', code: 'D.0019', name: 'Defisit Nutrisi',
    category: 'Nutrisi dan Cairan',
    diagnosisDraft: 'Defisit Nutrisi (D.0019) berhubungan dengan asupan tidak adekuat/peningkatan kebutuhan metabolisme, bila didukung data pengkajian nutrisi.',
    outcomeCode: 'L.03030', outcomeName: 'Status Nutrisi — membaik',
    outcomeIndicators: ['Porsi makan yang dihabiskan meningkat', 'Nafsu makan membaik', 'Berat badan dan indikator antropometri membaik sesuai target', 'Keluhan cepat kenyang atau mual menurun'],
    interventionCode: 'I.03119', interventionName: 'Manajemen Nutrisi',
    interventionGroups: {
      observasi: ['Identifikasi status nutrisi, berat badan, perubahan berat badan, dan pola asupan.', 'Identifikasi alergi, intoleransi, preferensi makanan, serta hambatan makan.', 'Monitor asupan makanan dan minuman serta toleransi diet pascaoperasi.'],
      terapeutik: ['Sajikan makanan sesuai diet yang diresepkan dan toleransi pasien.', 'Berikan porsi kecil tetapi sering bila sesuai.', 'Bantu perawatan mulut dan ciptakan lingkungan makan yang nyaman.'],
      edukasi: ['Jelaskan kebutuhan protein, energi, dan cairan selama pemulihan sesuai kondisi pasien.', 'Anjurkan mengikuti diet pascaoperasi dan melaporkan mual atau kesulitan makan.'],
      kolaborasi: ['Kolaborasikan konsultasi ahli gizi dan suplementasi nutrisi bila diindikasikan.'],
    },
    clinicalCheck: 'Jangan menetapkan Defisit Nutrisi hanya dari nafsu makan menurun. Perlu data asupan dan/atau indikator objektif sesuai kriteria SDKI.',
  },
  constipation: {
    id: 'constipation', code: 'D.0049', name: 'Konstipasi',
    category: 'Eliminasi',
    diagnosisDraft: 'Konstipasi (D.0049) berhubungan dengan penurunan motilitas gastrointestinal/aktivitas fisik atau efek obat, bila didukung perubahan pola defekasi.',
    outcomeCode: 'L.04033', outcomeName: 'Eliminasi Fekal — membaik',
    outcomeIndicators: ['Keluhan defekasi lama dan sulit menurun', 'Mengejan dan distensi abdomen menurun', 'Konsistensi serta frekuensi feses membaik', 'Peristaltik usus membaik'],
    interventionCode: 'I.04155', interventionName: 'Manajemen Konstipasi',
    interventionGroups: {
      observasi: ['Kaji frekuensi, konsistensi, warna feses, kebiasaan BAB, dan keluhan mengejan.', 'Monitor bising usus, distensi, nyeri abdomen, serta kemampuan buang gas.', 'Identifikasi faktor risiko seperti imobilisasi, asupan rendah, dan obat opioid.'],
      terapeutik: ['Fasilitasi privasi dan posisi yang mendukung defekasi.', 'Dukung mobilisasi bertahap serta asupan cairan/serat bila diizinkan dalam diet pascaoperasi.'],
      edukasi: ['Anjurkan rutinitas BAB dan tidak menahan dorongan defekasi.', 'Ajarkan pasien melaporkan nyeri abdomen berat, muntah, atau tidak dapat buang gas/BAB.'],
      kolaborasi: ['Kolaborasikan penyesuaian diet atau laksatif sesuai instruksi klinis bila diperlukan.'],
    },
    clinicalCheck: 'Pastikan tidak ada ileus atau obstruksi. Nyeri abdomen berat, muntah, distensi progresif, atau tidak dapat buang gas perlu evaluasi segera; jangan menganjurkan serat/cairan tanpa mempertimbangkan instruksi diet.',
  },

};

export const SURGERY_CARE_CATALOG: Record<string, { label: string; diagnosisIds: string[]; sop: SurgerySopTemplate }> = {
  apendektomi: {
    label: 'Apendektomi',
    diagnosisIds: ['pain', 'infection', 'nausea', 'mobility', 'bleeding', 'knowledge', 'anxiety', 'sleep', 'nutrition', 'constipation', 'activityIntolerance'],
    sop: {
      id: 'sop-appendectomy',
      name: 'Pemantauan dan perawatan pascaapendektomi',
      purpose: 'Membantu pemantauan pemulihan luka dan fungsi gastrointestinal setelah apendektomi.',
      steps: ['Konfirmasi identitas, jenis operasi, tanggal operasi, instruksi pulang, alergi, dan kontak tim bedah.', 'Kaji nyeri, suhu, kondisi umum, asupan cairan/makanan, mual-muntah, dan pola eliminasi.', 'Amati luka dan balutan; dokumentasikan kemerahan, bengkak, cairan, bau, atau perdarahan.', 'Tinjau toleransi aktivitas dan anjurkan berjalan bertahap sesuai instruksi operator.', 'Tinjau kemampuan pasien memahami perawatan luka, obat sesuai resep, diet, dan jadwal kontrol.'],
      escalation: ['Nyeri perut makin berat atau perut membesar/kaku.', 'Demam, muntah berulang, tidak mampu minum, atau tidak dapat buang gas/BAB disertai gejala memburuk.', 'Luka bernanah, terbuka, perdarahan, atau kemerahan meluas.'],
    },
  },
  'sectio-caesarea': {
    label: 'Sectio Caesarea (SC)',
    diagnosisIds: ['pain', 'infection', 'mobility', 'bleeding', 'lactation', 'knowledge', 'anxiety', 'sleep', 'nutrition', 'activityIntolerance'],
    sop: {
      id: 'sop-sc',
      name: 'Pemantauan ibu pasca-sectio caesarea',
      purpose: 'Mendukung pemulihan ibu, pemantauan luka, keselamatan mobilisasi, dan keberhasilan menyusui.',
      steps: ['Konfirmasi instruksi pulang, riwayat komplikasi, obat, alergi, dan rencana kontrol ibu serta bayi.', 'Kaji nyeri, suhu, kondisi umum, kemampuan aktivitas, asupan, dan eliminasi.', 'Tanyakan jumlah/perubahan perdarahan pervaginam dan keluhan yang menyertai; ikuti instruksi klinis untuk pemantauan nifas.', 'Amati luka operasi terhadap nyeri bertambah, kemerahan, bengkak, cairan, bau, atau luka terbuka.', 'Dukung mobilisasi bertahap, istirahat, posisi menyusui yang nyaman, dan edukasi perawatan ibu-bayi.'],
      escalation: ['Perdarahan banyak atau mendadak, pusing berat, pingsan, atau lemah sekali.', 'Demam, nyeri perut/luka memburuk, luka bernanah/terbuka.', 'Sesak napas, nyeri dada, sakit kepala berat, gangguan penglihatan, atau bengkak/nyeri tungkai sebelah.'],
    },
  },
  herniorafi: {
    label: 'Herniorafi',
    diagnosisIds: ['pain', 'infection', 'mobility', 'bleeding', 'knowledge', 'anxiety', 'sleep', 'constipation', 'activityIntolerance'],
    sop: {
      id: 'sop-hernia',
      name: 'Pemantauan dan perawatan pascaherniorafi',
      purpose: 'Mendukung penyembuhan luka dan pemulihan aktivitas tanpa meningkatkan tekanan berlebihan pada area operasi.',
      steps: ['Konfirmasi lokasi dan teknik operasi, instruksi pembatasan aktivitas, serta jadwal kontrol.', 'Kaji nyeri, kondisi luka, suhu, asupan, mual, dan pola BAB/BAK.', 'Amati luka terhadap perdarahan, pembengkakan, kemerahan, cairan, atau benjolan baru.', 'Dorong berjalan ringan sesuai toleransi; ikuti batas angkat beban dan aktivitas dari operator.', 'Edukasi pencegahan mengejan/konstipasi sesuai anjuran, perawatan luka, dan penggunaan obat sesuai resep.'],
      escalation: ['Nyeri atau pembengkakan yang meningkat tajam.', 'Muntah menetap, perut kembung berat, tidak dapat BAB/buang gas, atau sulit BAK.', 'Demam, luka terbuka, perdarahan, atau cairan purulen.'],
    },
  },
  tkr: {
    label: 'Total Knee Replacement (TKR)',
    diagnosisIds: ['pain', 'infection', 'mobility', 'falls', 'bleeding', 'knowledge', 'activityIntolerance', 'anxiety', 'sleep', 'nutrition'],
    sop: {
      id: 'sop-tkr',
      name: 'Pemantauan pemulihan pasca-TKR',
      purpose: 'Mendukung mobilisasi aman, pemantauan luka, dan pencegahan komplikasi imobilitas.',
      steps: ['Konfirmasi instruksi weight-bearing, alat bantu, latihan fisioterapi, dan profilaksis tromboemboli yang diresepkan.', 'Kaji nyeri, bengkak, kondisi luka, kemampuan berjalan, dan toleransi latihan.', 'Pantau ekstremitas distal: warna, suhu, sensasi, gerak, pengisian kapiler, dan perubahan nyeri.', 'Dukung latihan dan mobilisasi hanya sesuai rencana fisioterapis/operator; pastikan pencegahan jatuh.', 'Tinjau penggunaan alat bantu, kepatuhan latihan, perawatan luka, dan jadwal kontrol.'],
      escalation: ['Nyeri/bengkak tungkai mendadak atau bertambah, betis nyeri/merah/hangat.', 'Sesak napas atau nyeri dada mendadak (darurat).', 'Kaki menjadi pucat/dingin, kebas baru, kelemahan baru, nyeri hebat, atau luka bernanah.'],
    },
  },
  orif: {
    label: 'ORIF',
    diagnosisIds: ['pain', 'infection', 'mobility', 'falls', 'skin', 'bleeding', 'knowledge', 'activityIntolerance', 'anxiety', 'sleep', 'nutrition'],
    sop: {
      id: 'sop-orif',
      name: 'Pemantauan ekstremitas pasca-ORIF',
      purpose: 'Mendukung penyembuhan fraktur, keselamatan ekstremitas, dan kepatuhan pembatasan beban.',
      steps: ['Konfirmasi lokasi fraktur, instruksi imobilisasi, weight-bearing, elevasi, dan jadwal kontrol.', 'Kaji nyeri, bengkak, kondisi luka/balutan/gips, dan kemampuan menggerakkan ekstremitas sesuai izin.', 'Bandingkan kondisi distal dengan sisi lain: warna, suhu, sensasi, gerak, dan pengisian kapiler.', 'Jaga alat imobilisasi tetap kering dan aman; jangan memasukkan benda atau mengubah posisi fiksasi sendiri.', 'Bantu mobilisasi dengan alat bantu sesuai instruksi dan edukasi pencegahan jatuh.'],
      escalation: ['Nyeri hebat tidak sebanding atau meningkat, ekstremitas terasa sangat tegang.', 'Kebas, kesemutan baru, kelemahan, jari pucat/kebiruan/dingin, atau gerak menurun.', 'Demam, luka bernanah, perdarahan, atau gips/balutan terlalu ketat/basah/berbau.'],
    },
  },
  kolesistektomi: {
    label: 'Kolesistektomi',
    diagnosisIds: ['pain', 'infection', 'nausea', 'mobility', 'bleeding', 'knowledge', 'anxiety', 'sleep', 'nutrition', 'constipation', 'activityIntolerance'],
    sop: {
      id: 'sop-chole',
      name: 'Pemantauan dan perawatan pascakolesistektomi',
      purpose: 'Mendukung pemulihan luka, toleransi makan, dan deteksi dini komplikasi abdomen atau saluran empedu.',
      steps: ['Konfirmasi teknik operasi (laparoskopi/terbuka), instruksi diet, aktivitas, drain, dan kontrol.', 'Kaji nyeri abdomen/bahu, mual-muntah, suhu, asupan, dan pola BAB.', 'Amati luka dan balutan; bila ada drain, catat jumlah serta karakter cairan sesuai instruksi.', 'Dukung berjalan bertahap dan peningkatan diet sesuai toleransi serta instruksi dokter.', 'Edukasi perawatan luka, hidrasi, diet sesuai toleransi, dan tanda komplikasi.'],
      escalation: ['Nyeri abdomen berat/memburuk, demam, muntah berulang, atau perut membesar.', 'Kulit/mata menguning, urin sangat gelap, atau tinja pucat.', 'Drainase berdarah banyak, cairan seperti empedu meningkat, atau luka bernanah.'],
    },
  },
  mastektomi: {
    label: 'Mastektomi',
    diagnosisIds: ['pain', 'infection', 'mobility', 'skin', 'bleeding', 'knowledge', 'anxiety', 'sleep', 'nutrition', 'activityIntolerance'],
    sop: {
      id: 'sop-mastectomy',
      name: 'Pemantauan dan perawatan pascamastektomi',
      purpose: 'Mendukung penyembuhan luka, pemantauan drain, dan pemulihan fungsi lengan sesuai instruksi tim bedah.',
      steps: ['Konfirmasi jenis operasi, sisi operasi, instruksi drain, batas aktivitas, dan jadwal kontrol.', 'Kaji nyeri, pembengkakan, kondisi luka, serta kemampuan gerak lengan sesuai izin.', 'Bila drain terpasang, catat volume, warna, dan perubahan karakter cairan; jangan melepas atau mengubah sistem tanpa instruksi.', 'Amati tanda hematoma/seroma, infeksi, luka terbuka, dan perubahan pembengkakan lengan.', 'Ajarkan perawatan drain/luka sesuai instruksi, latihan lengan yang diizinkan, dan perlindungan kulit lengan.'],
      escalation: ['Pembengkakan cepat, perdarahan, nyeri mendadak, atau luka terbuka.', 'Demam, kemerahan meluas, cairan bernanah/berbau.', 'Sesak napas atau nyeri dada mendadak (darurat).'],
    },
  },
};

export function getSurgeryCareEntry(surgeryName?: string | null) {
  const value = (surgeryName || '').toLowerCase();
  if (value.includes('apend') || value.includes('append')) return SURGERY_CARE_CATALOG.apendektomi;
  if (value.includes('sectio') || value.includes('caesar') || value.includes('sesar') || value.includes('sc)')) return SURGERY_CARE_CATALOG['sectio-caesarea'];
  if (value.includes('hernio') || value.includes('hernia')) return SURGERY_CARE_CATALOG.herniorafi;
  if (value.includes('knee') || value.includes('tkr')) return SURGERY_CARE_CATALOG.tkr;
  if (value.includes('orif') || value.includes('fraktur')) return SURGERY_CARE_CATALOG.orif;
  if (value.includes('koles') || value.includes('chole') || value.includes('empedu')) return SURGERY_CARE_CATALOG.kolesistektomi;
  if (value.includes('mastektomi') || value.includes('mastectomy')) return SURGERY_CARE_CATALOG.mastektomi;
  return null;
}

export function getCareDiagnosisTemplates(surgeryName?: string | null): CareDiagnosisTemplate[] {
  const entry = getSurgeryCareEntry(surgeryName);
  const ids = entry?.diagnosisIds || ['pain', 'infection', 'mobility', 'knowledge', 'skin', 'nausea', 'bleeding'];
  return ids.map((id) => COMMON_DIAGNOSES[id]).filter(Boolean);
}

export function getCareDiagnosisTemplate(id?: string | null): CareDiagnosisTemplate | undefined {
  return id ? COMMON_DIAGNOSES[id] : undefined;
}

export function getSurgerySop(surgeryName?: string | null): SurgerySopTemplate | null {
  return getSurgeryCareEntry(surgeryName)?.sop || null;
}

export const CARE_CATALOG_REFERENCES = [
  'PPNI. (2017). Standar Diagnosis Keperawatan Indonesia (SDKI). DPP PPNI.',
  'PPNI. (2018). Standar Intervensi Keperawatan Indonesia (SIKI). DPP PPNI.',
  'PPNI. (2019). Standar Luaran Keperawatan Indonesia (SLKI). DPP PPNI.',
  'https://pubmed.ncbi.nlm.nih.gov/40335351/ — ERAS Society postoperative cesarean recommendations, 2025 update.',
  'https://pmc.ncbi.nlm.nih.gov/articles/PMC7006728/ — ERAS Society recommendations for total knee/hip replacement.',
  'https://pmc.ncbi.nlm.nih.gov/articles/PMC12427039/ — Nursing review of postoperative cholecystectomy care.',
  'https://pmc.ncbi.nlm.nih.gov/articles/PMC10638550/ — European Hernia Society guideline.',
  'https://www.nice.org.uk/guidance/ng192/chapter/recommendations — NICE caesarean recovery and wound-care recommendations.',
  'https://choc.org/wp-content/uploads/careguidelines/Appendicitis_Care_Guideline_2024_Final.pdf — Postoperative appendectomy care guideline.',
];
