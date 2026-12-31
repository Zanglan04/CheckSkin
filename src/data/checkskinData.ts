import type { Article, RoutineGroup, SkincareProduct } from "../types";

export const CHECKSKIN_ASSETS = {
  articleRetinol: "/src/assets/images/article_retinol_bottles_1798689234368.jpg",
  articleCream: "/src/assets/images/article_cream_texture_1798689232790.jpg",
  articleCentella: "/src/assets/images/article_centella_flatlay_1798689233907.jpg",
  articleAcne: "/src/assets/images/article_acne_care_1798689232994.jpg",
  articleSunscreen: "/src/assets/images/article_sunscreen_spf_1798694202607.jpg",
  articleNiacinamide: "/src/assets/images/article_niacinamide_serum_1798694202197.jpg",
  articleVitaminC: "/src/assets/images/article_vitamin_c_serum_1798694203750.jpg",
  articleDoubleCleansing: "/src/assets/images/article_double_cleansing_1798694203605.jpg",
  articleSkinBarrier: "/src/assets/images/article_skin_barrier_1798694203713.jpg",
  articleExfoliatingAha: "/src/assets/images/article_exfoliating_aha_1798694204741.jpg",
  articleEyeCare: "/src/assets/images/article_eye_care_1798694217889.jpg",
  articleHyaluronic: "/src/assets/images/article_hyaluronic_hydration_1798694218597.jpg",
  articleClayPores: "/src/assets/images/article_clay_pores_1798694217633.jpg",
  articleFungalSoothing: "/src/assets/images/article_fungal_soothing_1798694218660.jpg",
  articleDarkSpots: "/src/assets/images/article_dark_spots_1798694218618.jpg",
  articleAllergyCalm: "/src/assets/images/article_allergy_calm_1798694218332.jpg",
  articleSalicylicBha: "/src/assets/images/article_salicylic_bha_1798694268852.jpg",
  articleAzelaicAcid: "/src/assets/images/article_azelaic_acid_1798694268006.jpg",
  articleAlcoholLab: "/src/assets/images/article_alcohol_lab_1798694267234.jpg",
  articlePurgingRoutine: "/src/assets/images/article_purging_routine_1798694267811.jpg",
  articleOilySkin: "/src/assets/images/article_oily_skin_1798694269083.jpg",
  articleDehydratedSkin: "/src/assets/images/article_dehydrated_skin_1798694269263.jpg",
  doctorAvatar: "/src/assets/images/doctor_aisyah_avatar_1798689234173.jpg",
  samplePortrait: "/src/assets/images/scan_sample_portrait_1798689234036.jpg",
} as const;

export const SKINCARE_PRODUCTS: SkincareProduct[] = [
  {
    id: "skin-aqua-uv-milk",
    name: "Skin Aqua UV Whitening Milk",
    brand: "Rohto Skin Aqua",
    defaultStepLabel: "Sunscreen",
    category: "Perlindungan UV",
    tintColor: "#D1FAE5",
    accentColor: "#059669",
    attributes: {
      alcoholFree: true,
      parabenFree: true,
      sulfateFree: true,
      fragranceFree: true,
    },
    benefits: [
      "SPF 50+ PA++++ melindungi dari sinar UVA & UVB",
      "Tekstur susu ringan cepat meresap tanpa whitecast berlebih",
      "Mengandung Arbutin dan Hyaluronic Acid untuk mencerahkan & melembapkan",
    ],
    ewg: { low: 18, moderate: 4, high: 0, noData: 1, safePercent: 86 },
    keyIngredients: [
      { name: "Hyaluronic Acid", risk: "low", function: "Menghidrasi lapisan kulit" },
      { name: "Arbutin", risk: "low", function: "Membantu meratakan warna kulit" },
      { name: "Ethylhexyl Methoxycinnamate", risk: "moderate", function: "Filter UV kimiawi" },
      { name: "Zinc Oxide", risk: "low", function: "Filter UV fisik lembut" },
    ],
    description:
      "Tabir surya harian bertekstur ringan yang cocok digunakan untuk kulit normal hingga kombinasi dan kulit rentan berjerawat.",
    bottleStyle: "milk",
  },
  {
    id: "originote-hyalucera",
    name: "The Originote Hyalucera Moisturizer",
    brand: "The Originote",
    defaultStepLabel: "Pelembap",
    category: "Moisturizer",
    tintColor: "#FEF3C7",
    accentColor: "#D97706",
    attributes: {
      alcoholFree: true,
      parabenFree: true,
      sulfateFree: true,
      fragranceFree: true,
    },
    benefits: [
      "Menjaga dan membantu memperbaiki skin barrier",
      "Tekstur gel ringan yang nyaman di iklim tropis",
      "Mengunci kelembapan tanpa menyumbat pori",
    ],
    ewg: { low: 21, moderate: 2, high: 0, noData: 1, safePercent: 91 },
    keyIngredients: [
      { name: "Hyaluronic Acid", risk: "low", function: "Menarik & mengunci hidrasi" },
      { name: "Ceramide NP", risk: "low", function: "Memperkuat pelindung kulit" },
      { name: "Chlorella Vulgaris", risk: "low", function: "Antioksidan penenang kulit" },
      { name: "Glycerin", risk: "low", function: "Humektan alami kulit" },
    ],
    description:
      "Pelembap gel ringan dengan kombinasi Hyaluronic Acid dan Ceramide untuk membantu menenangkan kulit kering atau iritasi ringan.",
    bottleStyle: "jar",
  },
  {
    id: "liz-earle-cleanse-polish",
    name: "Cleanse & Polish Hot Cloth Cleanser",
    brand: "Liz Earle",
    defaultStepLabel: "Pembersih",
    category: "Cleanser",
    tintColor: "#F3E8FF",
    accentColor: "#7C3AED",
    attributes: {
      alcoholFree: true,
      parabenFree: true,
      sulfateFree: true,
      fragranceFree: false,
    },
    benefits: [
      "Membersihkan kotoran, minyak berlebih, dan sisa riasan harian",
      "Membantu eksfoliasi lembut dengan kain muslin hangat",
      "Menjaga kulit terasa halus tanpa rasa kering tertarik",
    ],
    ewg: { low: 32, moderate: 7, high: 1, noData: 0, safePercent: 80 },
    keyIngredients: [
      { name: "Cocoa Butter", risk: "low", function: "Emolien melembutkan kulit" },
      { name: "Eucalyptus Leaf Oil", risk: "moderate", function: "Memberi sensasi segar & antiseptik ringan" },
      { name: "Chamomile Flower Extract", risk: "low", function: "Menenangkan kemerahan" },
      { name: "Parfum (Fragrance)", risk: "high", function: "Pewangi alami/sintetik; pantau bila kulit sensitif" },
    ],
    description:
      "Pembersih krim klasik bebas sulfat dan paraben yang efektif mengangkat residu harian sekaligus menjaga kelembapan kulit.",
    bottleStyle: "tube",
  },
  {
    id: "cosrx-salicylic-cleanser",
    name: "Salicylic Acid Daily Gentle Cleanser",
    brand: "COSRX",
    defaultStepLabel: "Pembersih",
    category: "Cleanser",
    tintColor: "#FFE4E6",
    accentColor: "#E11D48",
    attributes: {
      alcoholFree: true,
      parabenFree: true,
      sulfateFree: true,
      fragranceFree: false,
    },
    benefits: [
      "Membantu membersihkan pori-pori tersumbat dan komedo",
      "Mengontrol sebum berlebih pada zona T",
      "Cocok untuk kulit berminyak dan rentan berjerawat",
    ],
    ewg: { low: 20, moderate: 5, high: 0, noData: 1, safePercent: 82 },
    keyIngredients: [
      { name: "Salicylic Acid 0.5%", risk: "moderate", function: "BHA eksfoliator larut minyak" },
      { name: "Tea Tree Leaf Oil", risk: "moderate", function: "Menenangkan jerawat ringan" },
      { name: "Salix Alba Bark Water", risk: "low", function: "Sumber BHA botani lembut" },
    ],
    description:
      "Sabun cuci muka harian dengan kadar BHA rendah yang membantu mengurangi bruntusan serta minyak berlebih.",
    bottleStyle: "tube",
  },
  {
    id: "skintific-5x-ceramide",
    name: "5X Ceramide Barrier Moisture Gel",
    brand: "Skintific",
    defaultStepLabel: "Pelembap",
    category: "Moisturizer",
    tintColor: "#E0F2FE",
    accentColor: "#0284C7",
    attributes: {
      alcoholFree: true,
      parabenFree: true,
      sulfateFree: true,
      fragranceFree: true,
    },
    benefits: [
      "5 jenis Ceramide untuk mendukung pemulihan skin barrier",
      "Membantu meredakan kemerahan akibat iritasi",
      "Sensasi dingin dan ringan untuk pemakaian pagi & malam",
    ],
    ewg: { low: 24, moderate: 3, high: 0, noData: 0, safePercent: 89 },
    keyIngredients: [
      { name: "Ceramide EOP/NS/NP/AS/AP", risk: "low", function: "Memulihkan struktur barrier kulit" },
      { name: "Centella Asiatica", risk: "low", function: "Anti-inflamasi penenang kulit" },
      { name: "Marine Collagen", risk: "low", function: "Menjaga kekenyalan" },
    ],
    description:
      "Pelembap populer untuk kulit sensitif, berjerawat meradang, atau sedang mengalami over-exfoliation.",
    bottleStyle: "jar",
  },
  {
    id: "somethinc-niacinamide",
    name: "Niacinamide + Moisture Sabi Beet Serum",
    brand: "Somethinc",
    defaultStepLabel: "Serum",
    category: "Serum",
    tintColor: "#FCE7F3",
    accentColor: "#DB2777",
    attributes: {
      alcoholFree: true,
      parabenFree: true,
      sulfateFree: true,
      fragranceFree: true,
    },
    benefits: [
      "Membantu menyamarkan noda bekas jerawat (PIH) & hiperpigmentasi",
      "Mengurangi tampilan pori-pori besar",
      "Menyeimbangkan produksi minyak harian",
    ],
    ewg: { low: 19, moderate: 1, high: 0, noData: 1, safePercent: 95 },
    keyIngredients: [
      { name: "Niacinamide 5%", risk: "low", function: "Mencerahkan & memperkuat barrier" },
      { name: "Sabiwhite", risk: "low", function: "Membantu meratakan rona kulit" },
      { name: "Centella Asiatica Water", risk: "low", function: "Menenangkan iritasi ringan" },
    ],
    description:
      "Serum pencerah dan penyeimbang sebum berformula lembut yang aman dikombinasikan dengan mayoritas bahan aktif.",
    bottleStyle: "dropper",
  },
  {
    id: "laroche-effaclar-duo",
    name: "Effaclar Duo+M Corrective Care",
    brand: "La Roche-Posay",
    defaultStepLabel: "Obat Totol",
    category: "Perawatan Jerawat",
    tintColor: "#EDE9FE",
    accentColor: "#6D28D9",
    attributes: {
      alcoholFree: true,
      parabenFree: true,
      sulfateFree: true,
      fragranceFree: false,
    },
    benefits: [
      "Menargetkan jerawat aktif, komedo, dan noda pasca-jerawat",
      "Membantu mengurangi risiko munculnya bekas kemerahan/kecokelatan",
      "Formula non-komedogenik telah teruji klinis",
    ],
    ewg: { low: 22, moderate: 5, high: 1, noData: 0, safePercent: 81 },
    keyIngredients: [
      { name: "Salicylic Acid", risk: "moderate", function: "Membuka pori tersumbat" },
      { name: "Niacinamide", risk: "low", function: "Meredakan kemerahan jerawat" },
      { name: "Procerad", risk: "low", function: "Mencegah bekas jerawat gelap" },
    ],
    description:
      "Perawatan korektif khusus kulit berjerawat untuk digunakan pada area bermasalah saat malam hari.",
    bottleStyle: "tube",
  },
  {
    id: "azarine-hydrasoothe",
    name: "Hydrasoothe Sunscreen Gel SPF45 PA++++",
    brand: "Azarine",
    defaultStepLabel: "Sunscreen",
    category: "Perlindungan UV",
    tintColor: "#DCFCE7",
    accentColor: "#16A34A",
    attributes: {
      alcoholFree: true,
      parabenFree: true,
      sulfateFree: true,
      fragranceFree: true,
    },
    benefits: [
      "Gel dingin bebas minyak, bebas alkohol, dan bebas silikon",
      "Mengandung Propolis, Aloe Vera, dan Green Tea",
      "Sangat nyaman untuk kulit berminyak dan mudah berjerawat",
    ],
    ewg: { low: 23, moderate: 3, high: 0, noData: 0, safePercent: 88 },
    keyIngredients: [
      { name: "Aloe Barbadensis Leaf Extract", risk: "low", function: "Menenangkan & melembapkan" },
      { name: "Camellia Sinensis (Green Tea)", risk: "low", function: "Antioksidan & kontrol minyak" },
      { name: "Propolis Extract", risk: "low", function: "Membantu meredakan peradangan ringan" },
    ],
    description:
      "Sunscreen gel berbasis air yang cepat meresap tanpa rasa lengket serta ramah bagi kulit acne-prone.",
    bottleStyle: "tube",
  },
  {
    id: "npure-centella-toner",
    name: "Centella Asiatica Face Toner",
    brand: "NPURE",
    defaultStepLabel: "Toner",
    category: "Toner",
    tintColor: "#CCFBF1",
    accentColor: "#0D9488",
    attributes: {
      alcoholFree: true,
      parabenFree: true,
      sulfateFree: true,
      fragranceFree: true,
    },
    benefits: [
      "Menyegarkan dan menenangkan kulit setelah mencuci muka",
      "Membantu mengembalikan keseimbangan pH kulit",
      "Mengandung daun Centella Asiatica asli",
    ],
    ewg: { low: 17, moderate: 1, high: 0, noData: 0, safePercent: 94 },
    keyIngredients: [
      { name: "Centella Asiatica Extract", risk: "low", function: "Menenangkan kemerahan & jerawat" },
      { name: "Green Tea Extract", risk: "low", function: "Antioksidan ringan" },
      { name: "Niacinamide", risk: "low", function: "Meratakan tekstur & warna kulit" },
    ],
    description:
      "Toner hidrasi lokal yang dirancang khusus untuk kulit sensitif maupun berjerawat.",
    bottleStyle: "pump",
  },
];

export function getInitialRoutines(todayKey: string): RoutineGroup[] {
  return [
    {
      id: "morning",
      title: "Rutinitas pagi hari",
      scheduleLabel: "Setiap hari",
      colorScheme: "amber",
      steps: [
        {
          id: "step-am-1",
          productId: "skin-aqua-uv-milk",
          productName: "Skin Aqua UV Whitening Milk",
          brand: "Rohto Skin Aqua",
          stepLabel: "Sunscreen",
          tintColor: "#D1FAE5",
          bottleStyle: "milk",
          completedByDate: { [todayKey]: true },
        },
        {
          id: "step-am-2",
          productId: "originote-hyalucera",
          productName: "The Originote Hyalucera Moisturizer",
          brand: "The Originote",
          stepLabel: "Pelembap",
          tintColor: "#FEF3C7",
          bottleStyle: "jar",
          completedByDate: { [todayKey]: false },
        },
      ],
    },
    {
      id: "evening",
      title: "Rutinitas malam hari",
      scheduleLabel: "Setiap hari",
      colorScheme: "violet",
      steps: [
        {
          id: "step-pm-1",
          productId: "liz-earle-cleanse-polish",
          productName: "Cleanse & Polish Hot Cloth Cleanser",
          brand: "Liz Earle",
          stepLabel: "Pembersih",
          tintColor: "#F3E8FF",
          bottleStyle: "tube",
          completedByDate: { [todayKey]: true },
        },
        {
          id: "step-pm-2",
          productId: "somethinc-niacinamide",
          productName: "Niacinamide + Moisture Sabi Beet Serum",
          brand: "Somethinc",
          stepLabel: "Serum",
          tintColor: "#FCE7F3",
          bottleStyle: "dropper",
          completedByDate: { [todayKey]: false },
        },
      ],
    },
  ];
}

export const ARTICLES: Article[] = [
  {
    id: "retinol-skincare",
    title: "Ketahui 4 Cara Pemakaian Retinol yang Benar untuk Pemula",
    category: "Perawatan Kulit",
    date: "Sumber Alodokter",
    readTime: "4 mnt baca",
    sourceName: "Alodokter",
    sourceUrl: "https://www.alodokter.com/ketahui-4-cara-pemakaian-retinol-yang-benar",
    imageUrl: CHECKSKIN_ASSETS.articleRetinol,
    excerpt:
      "Retinol adalah turunan vitamin A yang membantu regenerasi sel kulit, mengatasi jerawat, dan merangsang kolagen bila digunakan secara bertahap.",
    sections: [
      {
        paragraphs: [
          "Retinol termasuk kelompok retinoid (turunan vitamin A) yang bekerja hingga lapisan dermis untuk membantu mempercepat regenerasi sel kulit mati, merangsang produksi kolagen, membersihkan pori tersumbat, serta menyamarkan garis halus dan noda bekas jerawat.",
          "Karena sifatnya cukup kuat, penggunaan yang kurang tepat dapat memicu kulit kering, kemerahan, atau iritasi. Bagi pemula, kunci utamanya adalah adaptasi kulit secara perlahan.",
        ],
      },
      {
        heading: "Cara Pakai Retinol yang Aman bagi Pemula",
        paragraphs: [
          "Mulailah dari konsentrasi terendah (sekitar 0,01% hingga 0,25%) dan gunakan cukup 1–2 kali seminggu pada malam hari. Bila kulit sudah beradaptasi tanpa keluhan perih atau kemerahan, frekuensi dapat ditingkatkan perlahan.",
          "Cuci wajah dengan pembersih lembut, pastikan wajah benar-benar kering sebelum mengoleskan retinol seukuran biji jagung (hindari area mata, sudut hidung, dan bibir). Kunci kelembapan dengan pelembap (atau metode sandwich: pelembap tipis → retinol → pelembap), lalu wajib gunakan sunscreen minimal SPF 30 di pagi hari.",
        ],
      },
    ],
  },
  {
    id: "alkohol-skincare",
    title: "Alkohol untuk Muka: Mana yang Baik dan Mana yang Perlu Diwaspadai?",
    category: "Keamanan Bahan",
    date: "Sumber Halodoc",
    readTime: "5 mnt baca",
    sourceName: "Halodoc",
    sourceUrl: "https://www.halodoc.com/artikel/alkohol-untuk-muka-mana-yang-baik-mana-yang-buruk",
    imageUrl: CHECKSKIN_ASSETS.articleAlcoholLab,
    excerpt:
      "Tidak semua alkohol membuat wajah kering. Kenali perbedaan fatty alcohol yang melembapkan dengan volatile alcohol seperti alcohol denat.",
    sections: [
      {
        paragraphs: [
          "Dalam formulasi skincare, alkohol terbagi menjadi dua kelompok besar dengan fungsi yang sangat berbeda: fatty alcohol (alkohol lemak) yang umumnya lembut di kulit, dan volatile alcohol (alkohol mudah menguap) termasuk alcohol denat.",
          "Memahami perbedaan keduanya membantu Anda membaca label komposisi dengan tepat sesuai kebutuhan jenis kulit.",
        ],
      },
      {
        heading: "Fatty Alcohol vs. Volatile Alcohol",
        paragraphs: [
          "Fatty alcohol seperti Cetyl Alcohol, Stearyl Alcohol, Cetearyl Alcohol, dan Behenyl Alcohol berasal dari lemak nabati dengan molekul besar. Bahan ini berfungsi sebagai emolien, pengental, dan penstabil emulsi sehingga umumnya aman serta membantu melembutkan kulit kering maupun sensitif.",
          "Sebaliknya, volatile alcohol (Alcohol Denat, Ethanol, Isopropyl Alcohol) dipakai sebagai pelarut agar formula cepat meresap dan terasa ringan. Bila konsentrasinya tinggi pada kulit kering atau sensitif, jenis ini dapat mengangkat minyak alami kulit, memicu kering, iritasi, dan mengganggu skin barrier.",
        ],
      },
    ],
  },
  {
    id: "centella-asiatica",
    title: "4 Manfaat Centella Asiatica untuk Wajah Kemerahan dan Sensitif",
    category: "Perawatan Kulit",
    date: "Sumber Alodokter",
    readTime: "3 mnt baca",
    sourceName: "Alodokter",
    sourceUrl: "https://www.alodokter.com/4-manfaat-centella-asiatica-untuk-wajah-cantik-bersinar",
    imageUrl: CHECKSKIN_ASSETS.articleCentella,
    excerpt:
      "Daun pegagan (Centella asiatica / Cica) kaya antioksidan dan triterpenoid untuk menenangkan peradangan, mengunci kelembapan, dan menjaga skin barrier.",
    sections: [
      {
        paragraphs: [
          "Centella asiatica atau daun pegagan (dikenal luas sebagai Cica) mengandung senyawa aktif saponin triterpenoid (asiaticoside, madecassoside, asiatic acid, dan madecassic acid), flavonoid, serta tanin yang bersifat antioksidan dan antiradang.",
          "Kandungan ini populer untuk kulit sensitif, mudah memerah, maupun rentan berjerawat karena membantu menenangkan iritasi ringan akibat paparan sinar UV, polusi, atau bahan aktif yang terlalu kuat.",
        ],
      },
      {
        heading: "Manfaat Utama Centella Asiatica",
        paragraphs: [
          "Centella asiatica membantu meredakan peradangan dan kemerahan, mempertahankan kadar air agar kelembapan kulit terjaga, mendukung pembentukan kolagen untuk memperkuat skin barrier, serta membantu proses pemulihan luka dan noda bekas jerawat.",
          "Karena sifatnya yang lembut, ekstrak Cica umumnya mudah dipadukan dengan Niacinamide, Hyaluronic Acid, maupun Ceramide dalam rutinitas harian.",
        ],
      },
    ],
  },
  {
    id: "kulit-sensitif-hindari",
    title: "5 Kandungan Skincare yang Tidak Boleh Dipakai Bersamaan",
    category: "Jerawat",
    date: "Sumber Alodokter",
    readTime: "4 mnt baca",
    sourceName: "Alodokter",
    sourceUrl: "https://www.alodokter.com/5-kandungan-skincare-yang-tidak-boleh-dipakai-bersamaan",
    imageUrl: CHECKSKIN_ASSETS.articleAcne,
    excerpt:
      "Menumpuk bahan aktif seperti retinol, AHA/BHA, benzoyl peroxide, dan vitamin C sekaligus dapat memicu iritasi serta menurunkan efektivitas produk.",
    sections: [
      {
        paragraphs: [
          "Menggabungkan produk skincare secara berlapis memang bertujuan memaksimalkan hasil, namun beberapa pasangan bahan aktif justru dapat memicu eksfoliasi berlebihan, merusak skin barrier, atau saling menonaktifkan fungsinya bila dipakai bersamaan.",
          "Hindari mencampur Retinol dengan AHA/BHA (glycolic, lactic, atau salicylic acid) dalam satu waktu karena keduanya mempercepat pergantian sel kulit dan rentan memicu kering parah serta pengelupasan.",
        ],
      },
      {
        heading: "Pasangan Lain yang Perlu Dipisah Waktu Pemakaiannya",
        paragraphs: [
          "Retinol dan Benzoyl Peroxide sebaiknya tidak ditumpuk karena benzoyl peroxide dapat memecah efektivitas retinoid sekaligus membuat kulit sangat kering. Demikian pula Vitamin C dan Retinol (berbeda kebutuhan pH) maupun Vitamin C dengan AHA/BHA yang sama-sama bersifat asam.",
          "Solusi amannya adalah memisahkan jadwal pemakaian: gunakan Vitamin C atau benzoyl peroxide di pagi hari, dan simpan retinol atau AHA/BHA untuk malam hari secara bergantian.",
        ],
      },
    ],
  },
  {
    id: "mengatasi-jerawat-medis",
    title: "5 Cara Menghilangkan Jerawat dan Bekasnya Secara Medis",
    category: "Jerawat",
    date: "Sumber Alodokter",
    readTime: "5 mnt baca",
    sourceName: "Alodokter",
    sourceUrl: "https://www.alodokter.com/5-cara-menghilangkan-jerawat-dan-bekasnya",
    imageUrl: CHECKSKIN_ASSETS.doctorAvatar,
    excerpt:
      "Penanganan jerawat disesuaikan tingkat keparahannya—mulai dari salicylic acid dan benzoyl peroxide hingga tindakan dokter kulit untuk bekas bopeng.",
    sections: [
      {
        paragraphs: [
          "Jerawat ringan (komedo dan papula kecil) umumnya dapat dirawat menggunakan produk bebas yang mengandung asam salisilat (membantu membersihkan pori), benzoil peroksida (membantu mengurangi bakteri), atau sulfur.",
          "Untuk jerawat sedang hingga berat, dokter spesialis kulit dapat meresepkan retinoid topikal, asam azelaic, antibiotik oles/oral, hingga tindakan klinis seperti injeksi kortikosteroid pada jerawat kistik, chemical peeling, atau terapi laser.",
        ],
      },
      {
        heading: "Mencegah dan Menangani Bekas Jerawat",
        paragraphs: [
          "Kebiasaan memencet jerawat berisiko mendorong bakteri lebih dalam, memperparah peradangan, serta meninggalkan bekas kehitaman atau jaringan parut (bopeng). Gunakan produk berlabel non-comedogenic dan rutin memakai sunscreen setiap pagi.",
          "Untuk noda hiperpigmentasi, bahan seperti niacinamide, retinoid, atau asam azelaic sering direkomendasikan; sedangkan bekas cekung (bopeng) membutuhkan prosedur medis seperti laser fraksional, microneedling, atau subcision bersama dokter kulit.",
        ],
      },
    ],
  },
  {
    id: "infeksi-kulit-vs-jerawat",
    title: "Berbeda dari Jerawat Biasa, Ini Ciri-Ciri Fungal Acne dan Cara Mengatasinya",
    category: "Infeksi Kulit",
    date: "Sumber Alodokter",
    readTime: "4 mnt baca",
    sourceName: "Alodokter",
    sourceUrl: "https://www.alodokter.com/berbeda-dari-jerawat-biasa-ini-ciri-ciri-fungal-acne-dan-cara-mengatasinya",
    imageUrl: CHECKSKIN_ASSETS.articleFungalSoothing,
    excerpt:
      "Fungal acne (folikulitis Malassezia) dipicu pertumbuhan berlebih jamur dengan ciri bintil kecil seragam dan terasa gatal, sehingga butuh terapi antijamur.",
    sections: [
      {
        paragraphs: [
          "Berbeda dari jerawat biasa (acne vulgaris) yang disebabkan sumbatan pori dan bakteri dengan ukuran bervariasi, fungal acne sebenarnya adalah folikulitis Malassezia—peradangan folikel rambut akibat pertumbuhan berlebih jamur/ragi Malassezia.",
          "Cirinya bersifat monomorfik: bintil kecil berkelompok dengan ukuran hampir seragam, tidak memiliki mata komedo, dan umumnya disertai rasa gatal terutama saat berkeringat atau berada di udara panas dan lembap.",
        ],
      },
      {
        heading: "Pemicu dan Penanganan yang Tepat",
        paragraphs: [
          "Fungal acne sering muncul di area berkeringat seperti dahi, garis rambut, dada, dan punggung. Obat jerawat konvensional biasanya tidak efektif meredakan kondisi ini karena penyebabnya adalah jamur, bukan bakteri.",
          "Jaga kebersihan kulit segera setelah berolahraga, ganti pakaian lembap, dan konsultasikan ke dokter kulit bila bruntusan tak kunjung membaik untuk mendapatkan terapi antijamur yang tepat.",
        ],
      },
    ],
  },
  {
    id: "manfaat-niacinamide",
    title: "Inilah 5 Manfaat Niacinamide untuk Wajah dan Cara Pakainya",
    category: "Perawatan Kulit",
    date: "Sumber Alodokter",
    readTime: "4 mnt baca",
    sourceName: "Alodokter",
    sourceUrl: "https://www.alodokter.com/inilah-5-manfaat-niacinamide-untuk-wajah",
    imageUrl: CHECKSKIN_ASSETS.articleNiacinamide,
    excerpt:
      "Vitamin B3 (niacinamide) membantu memperkuat skin barrier, mengontrol minyak, menyamarkan noda hitam, dan meredakan kemerahan jerawat.",
    sections: [
      {
        paragraphs: [
          "Niacinamide adalah bentuk vitamin B3 yang lembut dan serbaguna untuk berbagai jenis kulit. Bahan ini membantu merangsang produksi ceramide dan asam lemak alami guna memperkuat skin barrier serta mengunci kelembapan.",
          "Selain itu, niacinamide memiliki sifat antiradang yang membantu meredakan kemerahan jerawat, mengontrol sebum berlebih agar pori tampak lebih ringkas, serta menghambat perpindahan melanin sehingga noda hitam tampak memudar.",
        ],
      },
      {
        heading: "Cara Pakai Niacinamide untuk Pemula",
        paragraphs: [
          "Mulailah dari konsentrasi rendah sekitar 2% hingga 5% sebelum beralih ke kadar lebih tinggi. Aplikasikan serum niacinamide setelah mencuci muka dan toner pada pagi maupun malam hari.",
          "Lakukan uji tempel (patch test) selama 24 jam pada area lipatan siku atau pergelangan tangan sebelum pemakaian menyeluruh, dan selalu tutup rutinitas pagi dengan sunscreen.",
        ],
      },
    ],
  },
  {
    id: "memilih-sunscreen",
    title: "Cara Memilih Sunscreen yang Tepat Sesuai Jenis Kulit",
    category: "Perawatan Kulit",
    date: "Sumber Halodoc",
    readTime: "5 mnt baca",
    sourceName: "Halodoc",
    sourceUrl: "https://www.halodoc.com/artikel/cara-memilih-sunscreen-yang-tepat-sesuai-jenis-kulit",
    imageUrl: CHECKSKIN_ASSETS.articleSunscreen,
    excerpt:
      "Panduan memilih SPF, PA, serta tekstur gel, krim, atau physical sunscreen yang nyaman untuk kulit berminyak, kering, maupun sensitif.",
    sections: [
      {
        paragraphs: [
          "Pilih tabir surya berlabel broad-spectrum dengan minimal SPF 30 (perlindungan sinar UVB) dan PA+++ hingga PA++++ (perlindungan sinar UVA penyebab penuaan dini dan flek hitam).",
          "Untuk kulit berminyak atau rentan berjerawat, utamakan tekstur gel atau watery essence berbahan dasar air dengan label oil-free dan non-comedogenic. Kulit kering lebih cocok memakai krim dengan kandungan ceramide atau hyaluronic acid.",
        ],
      },
      {
        heading: "Takaran dan Reaplikasi yang Benar",
        paragraphs: [
          "Untuk kulit sensitif, physical sunscreen berbahan zinc oxide atau titanium dioxide umumnya lebih lembut di kulit. Oleskan sekitar dua ruas jari 15–20 menit sebelum beraktivitas di luar ruangan.",
          "Ulangi pemakaian (re-apply) setiap 2–3 jam sekali, terutama setelah berkeringat atau terpapar matahari langsung.",
        ],
      },
    ],
  },
  {
    id: "memperbaiki-skin-barrier",
    title: "Apa Saja Tanda Skin Barrier Rusak dan Cara Mengatasinya?",
    category: "Perawatan Kulit",
    date: "Sumber Alodokter",
    readTime: "4 mnt baca",
    sourceName: "Alodokter",
    sourceUrl: "https://www.alodokter.com/komunitas/topic/apa-saja-tanda-skin-barrier-rusak-dan-bagaimana-cara-mengatasinya-",
    imageUrl: CHECKSKIN_ASSETS.articleSkinBarrier,
    excerpt:
      "Kenali gejala skin barrier lemah seperti kulit perih, mengelupas, dan mudah kemerahan, serta langkah pemulihan ke basic skincare.",
    sections: [
      {
        paragraphs: [
          "Ketika skin barrier melemah, kulit kehilangan kemampuan menahan air dan menangkal iritan luar. Tanda umumnya meliputi kulit terasa kencang/kering, kemerahan, bersisik, terasa perih saat memakai produk biasa, hingga mudah breakout.",
          "Langkah utama pemulihan adalah kembali ke rutinitas dasar: pembersih lembut bebas pewangi dan SLS (hindari air panas), pelembap kaya ceramide/hyaluronic acid/panthenol, serta sunscreen setiap pagi.",
        ],
      },
      {
        heading: "Hindari Bahan Aktif Sementara",
        paragraphs: [
          "Hentikan sementara eksfoliator kuat seperti AHA/BHA, retinol, dan vitamin C kadar tinggi hingga kulit kembali tenang. Keringkan wajah cukup dengan menepuk lembut menggunakan handuk bersih.",
        ],
      },
    ],
  },
  {
    id: "salicylic-acid-jerawat",
    title: "Salicylic Acid untuk Wajah: Manfaat dan Tips Penggunaannya",
    category: "Jerawat",
    date: "Sumber Alodokter",
    readTime: "4 mnt baca",
    sourceName: "Alodokter",
    sourceUrl: "https://www.alodokter.com/salicylic-acid-untuk-wajah-ketahui-manfaat-dan-tips-penggunaannya",
    imageUrl: CHECKSKIN_ASSETS.articleSalicylicBha,
    excerpt:
      "Asam salisilat (BHA) bersifat larut dalam minyak sehingga mampu menembus pori-pori untuk membantu mengatasi komedo dan jerawat ringan.",
    sections: [
      {
        paragraphs: [
          "Sebagai asam beta-hidroksi (BHA) yang larut dalam minyak, salicylic acid dapat masuk ke dalam pori-pori untuk melarutkan tumpukan sebum dan sel kulit mati. Efek keratolitiknya membantu mencegah komedo hitam, komedo putih, serta jerawat ringan hingga sedang.",
          "Bahan ini juga memiliki sifat antiradang ringan untuk membantu meredakan kemerahan di sekitar jerawat.",
        ],
      },
      {
        heading: "Tips Aman Pemakaian",
        paragraphs: [
          "Mulailah secara bertahap agar kulit tidak kering atau mengelupas berlebihan. Selalu kombinasikan dengan pelembap yang menghidrasi serta sunscreen minimal SPF 30 di pagi hari karena bahan eksfoliasi meningkatkan sensitivitas terhadap sinar UV.",
        ],
      },
    ],
  },
  {
    id: "flek-hitam-hiperpigmentasi",
    title: "Cara Jitu Hilangkan Flek Hitam dan Bekas Jerawat agar Cerah Merata",
    category: "Perawatan Kulit",
    date: "Sumber Halodoc",
    readTime: "5 mnt baca",
    sourceName: "Halodoc",
    sourceUrl: "https://www.halodoc.com/artikel/cara-jitu-hilangkan-flek-hitam-wajah-cerah-merata",
    imageUrl: CHECKSKIN_ASSETS.articleDarkSpots,
    excerpt:
      "Flek hitam dan bekas jerawat menghitam (PIH) dipicu melanin berlebih. Kombinasi bahan pencerah dan sunscreen rutin adalah kuncinya.",
    sections: [
      {
        paragraphs: [
          "Hiperpigmentasi pascainflamasi (PIH) dan flek hitam muncul akibat produksi pigmen melanin berlebih setelah peradangan jerawat atau paparan sinar matahari tanpa perlindungan.",
          "Bahan aktif yang umum dipakai untuk membantu memudarkannya secara bertahap antara lain vitamin C, niacinamide, retinoid, alpha arbutin, kojic acid, serta eksfoliasi ringan AHA/BHA sesuai toleransi kulit.",
        ],
      },
      {
        heading: "Pencegahan dan Tindakan Medis",
        paragraphs: [
          "Pemakaian sunscreen setiap pagi dan menghindari kebiasaan memencet jerawat sangat menentukan agar noda tidak makin gelap. Jika flek terasa membandel, dokter spesialis kulit dapat menilai opsi prosedur seperti chemical peeling atau terapi laser.",
        ],
      },
    ],
  },
  {
    id: "ceramide-kulit-kering",
    title: "Ceramide untuk Apa? Kunci Kulit Lembap, Kenyal, dan Sehat",
    category: "Keamanan Bahan",
    date: "Sumber Halodoc",
    readTime: "4 mnt baca",
    sourceName: "Halodoc",
    sourceUrl: "https://www.halodoc.com/artikel/ceramide-untuk-apa-kunci-kulit-lembap-dan-sehat",
    imageUrl: CHECKSKIN_ASSETS.articleCream,
    excerpt:
      "Ceramide bekerja layaknya semen alami pelindung kulit untuk mencegah penguapan air dan menenangkan kulit kering atau sensitif.",
    sections: [
      {
        paragraphs: [
          "Ceramide adalah lipid alami yang menyusun sebagian besar lapisan terluar kulit (stratum korneum). Fungsinya membantu merekatkan sel-sel kulit agar skin barrier tetap kuat dan mencegah hilangnya kelembapan (Trans Epidermal Water Loss).",
          "Ketika digabungkan dengan humektan seperti hyaluronic acid—yang menarik air ke kulit—ceramide membantu mengunci hidrasi tersebut sepanjang hari.",
        ],
      },
      {
        heading: "Siapa yang Paling Membutuhkannya?",
        paragraphs: [
          "Ceramide sangat ideal bagi kulit kering, bersisik, sensitif, maupun kulit yang sedang mengalami iritasi akibat bahan aktif kuat, dan aman dipakai pagi maupun malam hari.",
        ],
      },
    ],
  },
  {
    id: "purging-vs-breakout",
    title: "Kenali Purging pada Kulit dan Perbedaannya dengan Breakout",
    category: "Jerawat",
    date: "Sumber Alodokter",
    readTime: "4 mnt baca",
    sourceName: "Alodokter",
    sourceUrl: "https://www.alodokter.com/kenali-purging-pada-kulit-dan-perbedaannya-dengan-breakout",
    imageUrl: CHECKSKIN_ASSETS.articlePurgingRoutine,
    excerpt:
      "Salah membedakan purging dan breakout bisa bikin perawatan keliru. Pelajari perbedaan lokasi, durasi, dan bentuk jerawatnya.",
    sections: [
      {
        paragraphs: [
          "Purging terjadi setelah memakai produk baru berbahan aktif yang mempercepat pergantian sel (AHA, BHA, retinol, vitamin C, benzoyl peroxide). Biasanya muncul di area yang memang sering berjerawat dan membaik dalam 2–6 minggu.",
          "Sebaliknya, breakout merupakan reaksi iritasi atau ketidakcocokan produk. Cirinya muncul di area baru yang sebelumnya bersih, bisa berupa jerawat besar meradang, nyeri, atau makin parah bila produk terus dilanjutkan.",
        ],
      },
      {
        heading: "Langkah yang Tepat",
        paragraphs: [
          "Saat mengalami purging ringan, kurangi frekuensi pemakaian produk aktif dan fokus pada hidrasi serta sunscreen. Bila mengalami breakout atau tanda iritasi berat, segera hentikan produk pemicu dan kembali ke basic skincare.",
        ],
      },
    ],
  },
  {
    id: "double-cleansing",
    title: "Double Cleansing untuk Kulit Wajah yang Lebih Bersih",
    category: "Keamanan Bahan",
    date: "Sumber Alodokter",
    readTime: "3 mnt baca",
    sourceName: "Alodokter",
    sourceUrl: "https://www.alodokter.com/double-cleansing-untuk-kulit-wajah-yang-lebih-bersih",
    imageUrl: CHECKSKIN_ASSETS.articleDoubleCleansing,
    excerpt:
      "Membersihkan wajah dua tahap di malam hari membantu mengangkat sisa sunscreen, makeup, dan polusi tanpa menyumbat pori-pori.",
    sections: [
      {
        paragraphs: [
          "Double cleansing memadukan pembersih tahap pertama berbasis minyak atau micellar water untuk melarutkan sunscreen tahan air dan makeup, diikuti facial wash lembut berbasis air untuk mengangkat sisa kotoran serta keringat.",
          "Metode ini membantu mencegah pori-pori tersumbat, mengurangi risiko komedo dan jerawat, serta membantu produk skincare berikutnya meresap lebih maksimal.",
        ],
      },
      {
        heading: "Cukup Sekali Sehari",
        paragraphs: [
          "Lakukan double cleansing cukup sekali sehari pada malam hari sebelum tidur. Pilih pembersih yang tidak membuat wajah terasa tertarik atau perih agar minyak alami kulit tetap terjaga.",
        ],
      },
    ],
  },
  {
    id: "dermatitis-eksim-wajah",
    title: "Atasi Dermatitis Wajah dan Kenali Ciri Dermatitis Kontak Alergi",
    category: "Infeksi Kulit",
    date: "Sumber Halodoc",
    readTime: "4 mnt baca",
    sourceName: "Halodoc",
    sourceUrl: "https://www.halodoc.com/artikel/atasi-dermatitis-wajah-kulit-sehat-bebas-gatal",
    imageUrl: CHECKSKIN_ASSETS.samplePortrait,
    excerpt:
      "Ruam merah, gatal, dan bersisik di wajah bisa menandakan dermatitis kontak alergi atau eksim wajah. Kenali pemicu umumnya.",
    sections: [
      {
        paragraphs: [
          "Dermatitis kontak alergi muncul di area yang bersentuhan langsung dengan zat pemicu alergi (misalnya parfum, bahan kosmetik, atau logam kacamata) dengan tanda ruam merah, gatal intens, perih, bahkan lepuh kecil berair.",
          "Sementara eksim wajah seperti dermatitis atopik atau seboroik cenderung bersifat kambuhan, ditandai kulit sangat kering, bersisik di pipi, alis, atau sekitar hidung, dan dipengaruhi faktor genetik, cuaca, atau stres.",
        ],
      },
      {
        heading: "Kapan Harus ke Dokter Kulit?",
        paragraphs: [
          "Hentikan sementara produk yang dicurigai memicu reaksi, jaga kelembapan kulit dengan pelembap lembut tanpa pewangi, dan periksakan ke dokter spesialis kulit bila keluhan meluas, nyeri hebat, atau tak kunjung membaik.",
        ],
      },
    ],
  },
  {
    id: "manfaat-vitamin-c",
    title: "6 Manfaat Vitamin C untuk Wajah Beserta Cara Penggunaannya",
    category: "Perawatan Kulit",
    date: "Sumber Alodokter",
    readTime: "4 mnt baca",
    sourceName: "Alodokter",
    sourceUrl: "https://www.alodokter.com/6-manfaat-vitamin-c-untuk-wajah-beserta-cara-penggunaannya",
    imageUrl: CHECKSKIN_ASSETS.articleVitaminC,
    excerpt:
      "Serum vitamin C kaya antioksidan yang membantu mencerahkan kulit kusam, memudarkan noda hitam, dan melindungi wajah dari radikal bebas.",
    sections: [
      {
        paragraphs: [
          "Vitamin C merupakan antioksidan populer dalam perawatan kulit yang membantu melawan kerusakan akibat paparan sinar UV dan polusi. Pemakaian rutin membantu meratakan warna kulit, menyamarkan noda hitam, serta mendukung pembentukan kolagen agar kulit terasa lebih kenyal.",
          "Untuk pemula atau kulit sensitif, mulailah dari kadar rendah (sekitar 5%–10%) atau pilih turunan vitamin C yang lebih lembut seperti sodium ascorbyl phosphate.",
        ],
      },
      {
        heading: "Waktu Terbaik Memakai Vitamin C",
        paragraphs: [
          "Gunakan serum vitamin C pada pagi hari setelah mencuci muka dan toner, sebelum pelembap dan sunscreen. Kombinasi vitamin C dengan tabir surya membantu memaksimalkan perlindungan kulit dari sinar matahari.",
          "Simpan botol serum di tempat sejuk dan jauh dari sinar matahari langsung agar formula tidak mudah teroksidasi atau berubah warna menjadi cokelat pekat.",
        ],
      },
    ],
  },
  {
    id: "eksfoliasi-aha-bha-pha",
    title: "Kegunaan AHA, BHA, dan PHA untuk Kulit Bersih, Cerah, dan Mulus",
    category: "Perawatan Kulit",
    date: "Sumber Halodoc",
    readTime: "5 mnt baca",
    sourceName: "Halodoc",
    sourceUrl: "https://www.halodoc.com/artikel/kegunaan-aha-bha-pha-kulit-bersih-cerah-mulus",
    imageUrl: CHECKSKIN_ASSETS.articleExfoliatingAha,
    excerpt:
      "Kenali perbedaan AHA untuk permukaan kulit kusam, BHA untuk pori berminyak, serta PHA yang lebih lembut bagi kulit sensitif.",
    sections: [
      {
        paragraphs: [
          "AHA (Alpha Hydroxy Acid) seperti glycolic dan lactic acid bersifat larut dalam air, efektif membantu mengangkat sel kulit mati di permukaan agar kulit tampak lebih cerah dan halus. BHA (Beta Hydroxy Acid) seperti salicylic acid larut dalam minyak sehingga mampu menjangkau pori-pori yang tersumbat.",
          "Sementara itu, PHA (Polyhydroxy Acid) memiliki ukuran molekul lebih besar sehingga bekerja lebih perlahan dan lembut, cocok bagi kulit kering atau sensitif yang tetap ingin melakukan eksfoliasi kimiawi.",
        ],
      },
      {
        heading: "Aturan Eksfoliasi yang Aman",
        paragraphs: [
          "Cukup lakukan eksfoliasi 1–3 kali seminggu pada malam hari sesuai toleransi kulit. Hindari menumpuk eksfoliator dengan retinol pada malam yang sama, dan wajib oleskan sunscreen keesokan paginya.",
        ],
      },
    ],
  },
  {
    id: "mengatasi-komedo-hidung",
    title: "7 Cara Menghilangkan Komedo di Hidung dengan Aman dan Efektif",
    category: "Jerawat",
    date: "Sumber Alodokter",
    readTime: "4 mnt baca",
    sourceName: "Alodokter",
    sourceUrl: "https://www.alodokter.com/7-cara-menghilangkan-komedo-di-hidung-dengan-cepat",
    imageUrl: CHECKSKIN_ASSETS.articleClayPores,
    excerpt:
      "Komedo muncul akibat pori tersumbat minyak dan sel kulit mati. Gunakan clay mask, BHA, dan produk non-komedogenik secara rutin.",
    sections: [
      {
        paragraphs: [
          "Komedo hitam (terbuka) dan komedo putih (tertutup) merupakan bentuk jerawat ringan akibat penumpukan sebum, kotoran, serta sel kulit mati di pori-pori hidung.",
          "Alih-alih memencet komedo yang bisa memicu peradangan dan pori tampak makin besar, bersihkan wajah dua kali sehari dengan pembersih lembut serta gunakan produk berlabel non-comedogenic.",
        ],
      },
      {
        heading: "Kandungan yang Membantu Mengurangi Komedo",
        paragraphs: [
          "Eksfoliasi lembut dengan salicylic acid (BHA), pemakaian masker tanah liat (clay mask) seminggu sekali untuk menyerap minyak berlebih, serta retinoid topikal secara bertahap dapat membantu menjaga pori-pori tetap bersih.",
        ],
      },
    ],
  },
  {
    id: "manfaat-hyaluronic-acid",
    title: "7 Manfaat Kandungan Hyaluronic Acid pada Skincare untuk Hidrasi",
    category: "Perawatan Kulit",
    date: "Sumber Halodoc",
    readTime: "4 mnt baca",
    sourceName: "Halodoc",
    sourceUrl: "https://www.halodoc.com/artikel/7-manfaat-kandungan-hyaluronic-acid-pada-skincare",
    imageUrl: CHECKSKIN_ASSETS.articleHyaluronic,
    excerpt:
      "Humektan andalan yang mampu menarik dan menahan air di permukaan kulit sehingga wajah terasa lebih lembap, kenyal, dan segar.",
    sections: [
      {
        paragraphs: [
          "Hyaluronic acid adalah senyawa humektan alami yang ada di kulit dan mampu mengikat molekul air dalam jumlah tinggi. Saat dipakai dalam serum atau pelembap, bahan ini membantu menghidrasi kulit yang terasa kering, kusam, atau kencang.",
          "Teksturnya ringan dan ramah untuk semua jenis kulit, termasuk kulit berminyak maupun berjerawat yang tetap membutuhkan hidrasi seimbang.",
        ],
      },
      {
        heading: "Tips Agar Bekerja Maksimal",
        paragraphs: [
          "Aplikasikan serum hyaluronic acid saat wajah masih sedikit lembap setelah mencuci muka atau toner, lalu segera kunci dengan pelembap (seperti ceramide atau squalane) agar kelembapan tidak kembali menguap.",
        ],
      },
    ],
  },
  {
    id: "mengatasi-mata-panda",
    title: "Mata Panda: Kenali Penyebab dan 5 Cara Mengatasinya",
    category: "Perawatan Kulit",
    date: "Sumber Halodoc",
    readTime: "4 mnt baca",
    sourceName: "Halodoc",
    sourceUrl: "https://www.halodoc.com/artikel/mata-panda-ini-penyebab-dan-5-cara-mengatasinya",
    imageUrl: CHECKSKIN_ASSETS.articleEyeCare,
    excerpt:
      "Lingkaran hitam di bawah mata tidak hanya akibat kurang tidur, tetapi juga faktor genetik, dehidrasi, paparan UV, dan kebiasaan mengucek mata.",
    sections: [
      {
        paragraphs: [
          "Kulit di area bawah mata jauh lebih tipis dibandingkan bagian wajah lain sehingga pembuluh darah dan perubahan pigmen lebih mudah terlihat. Kurang istirahat, kelelahan layar, dehidrasi, alergi, dan paparan sinar matahari dapat memperjelas tampilan mata panda.",
          "Langkah sederhana seperti mencukupi waktu tidur, minum air putih cukup, mengompres dingin area bawah mata, serta tidak mengucek mata terlalu keras sangat membantu meringankan sembab.",
        ],
      },
      {
        heading: "Perawatan Area Bawah Mata",
        paragraphs: [
          "Pilih krim mata lembut berbahan kafein, niacinamide, hyaluronic acid, atau vitamin C konsentrasi ringan, dan selalu lindungi area wajah dengan sunscreen serta kacamata hitam saat beraktivitas di luar ruangan.",
        ],
      },
    ],
  },
  {
    id: "merawat-kulit-berminyak",
    title: "Cara Tepat Melakukan Perawatan Kulit untuk Wajah Berminyak",
    category: "Perawatan Kulit",
    date: "Sumber Halodoc",
    readTime: "4 mnt baca",
    sourceName: "Halodoc",
    sourceUrl: "https://www.halodoc.com/artikel/cara-tepat-lakukan-perawatan-kulit-untuk-wajah-berminyak",
    imageUrl: CHECKSKIN_ASSETS.articleOilySkin,
    excerpt:
      "Kulit berminyak tetap butuh pelembap! Simak cara mengontrol kilap berlebih tanpa memicu produksi sebum makin meningkat.",
    sections: [
      {
        paragraphs: [
          "Mencuci muka terlalu sering atau memakai pembersih yang membuat kulit terasa kesat justru bisa mengikis minyak alami dan mendorong kelenjar minyak memproduksi sebum lebih banyak lagi.",
          "Gunakan facial wash lembut dua kali sehari, toner atau serum ringan berbahan niacinamide maupun green tea, serta selalu pilih produk bertanda oil-free dan non-comedogenic.",
        ],
      },
      {
        heading: "Jangan Lewatkan Pelembap dan Sunscreen",
        paragraphs: [
          "Kulit berminyak tetap membutuhkan pelembap bertekstur gel ringan agar kadar air kulit seimbang. Untuk siang hari, gunakan sunscreen berbentuk gel atau watery essence serta kertas minyak (blotting paper) dengan cara ditepuk perlahan.",
        ],
      },
    ],
  },
  {
    id: "manfaat-azelaic-acid",
    title: "Asam Azaleat (Azelaic Acid): Manfaat untuk Jerawat, Kemerahan, dan Noda",
    category: "Jerawat",
    date: "Sumber Alodokter",
    readTime: "4 mnt baca",
    sourceName: "Alodokter",
    sourceUrl: "https://www.alodokter.com/asam-azaleat",
    imageUrl: CHECKSKIN_ASSETS.articleAzelaicAcid,
    excerpt:
      "Asam azaleat bersifat antibakteri dan antiradang lembut yang sering digunakan untuk meredakan jerawat, rosacea, dan bekas kemerahan.",
    sections: [
      {
        paragraphs: [
          "Asam azaleat (azelaic acid) adalah asam dikarboksilat alami yang dikenal memiliki sifat antiradang, antibakteri ringan, dan membantu menormalisasi pergantian sel kulit di pori-pori.",
          "Bahan ini banyak dipilih untuk meredakan jerawat ringan hingga sedang, mengurangi kemerahan pada rosacea, serta membantu memudarkan noda hitam maupun kemerahan bekas jerawat (PIH dan PIE).",
        ],
      },
      {
        heading: "Peringatan Penggunaan",
        paragraphs: [
          "Pada awal pemakaian, kulit mungkin terasa sedikit gatal atau hangat sementara. Gunakan sesuai petunjuk kemasan atau anjuran dokter kulit, terutama untuk sediaan konsentrasi tinggi (15%–20%), dan imbangi dengan pelembap serta sunscreen.",
        ],
      },
    ],
  },
  {
    id: "kering-vs-dehidrasi",
    title: "Skincare yang Tepat untuk Mengatasi Kulit Dehidrasi dan Terasa Kencang",
    category: "Perawatan Kulit",
    date: "Sumber Halodoc",
    readTime: "4 mnt baca",
    sourceName: "Halodoc",
    sourceUrl: "https://www.halodoc.com/artikel/skincare-yang-tepat-untuk-atasi-kulit-dehidrasi",
    imageUrl: CHECKSKIN_ASSETS.articleDehydratedSkin,
    excerpt:
      "Kulit dehidrasi adalah kondisi kurang air yang bisa dialami kulit berminyak sekalipun. Kenali cara mengembalikan hidrasinya.",
    sections: [
      {
        paragraphs: [
          "Berbeda dari kulit kering yang merupakan tipe kulit karena minim minyak alami, kulit dehidrasi adalah kondisi sementara saat kulit kekurangan kadar air. Tandanya wajah tampak kusam, muncul garis halus sementara, terasa kencang setelah cuci muka, tetapi area zona T tetap bisa berminyak.",
          "Pemicunya beragam, mulai dari paparan AC sepanjang hari, kurang asupan cairan, cuaca kering, hingga pemakaian pembersih atau eksfoliator yang terlalu keras.",
        ],
      },
      {
        heading: "Fokus pada Humektan dan Kunci Kelembapan",
        paragraphs: [
          "Gunakan pembersih lembut ber-pH seimbang tanpa sulfat keras, lapisi toner atau serum berbahan hyaluronic acid, gliserin, atau panthenol, lalu kunci dengan pelembap mengandung ceramide.",
        ],
      },
    ],
  },
  {
    id: "tanda-skincare-tidak-cocok",
    title: "Alergi Skincare: Kenali Gejala dan Cara Mengatasinya dengan Tepat",
    category: "Infeksi Kulit",
    date: "Sumber Halodoc",
    readTime: "4 mnt baca",
    sourceName: "Halodoc",
    sourceUrl: "https://www.halodoc.com/artikel/alergi-skincare-kenali-gejala-dan-cara-mengatasinya",
    imageUrl: CHECKSKIN_ASSETS.articleAllergyCalm,
    excerpt:
      "Gatal, ruam merah, perih, atau bruntusan tiba-tiba setelah mencoba produk baru bisa menjadi sinyal alergi skincare.",
    sections: [
      {
        paragraphs: [
          "Reaksi alergi atau iritasi skincare sering dipicu pewangi (fragrance), pengawet tertentu, alkohol konsentrasi tinggi, minyak esensial, atau bahan aktif kuat yang tidak sesuai dengan toleransi kulit.",
          "Gejalanya dapat muncul segera atau beberapa hari setelah pemakaian, meliputi kemerahan, gatal, sensasi panas/perih, bengkak ringan, hingga kulit mengelupas atau muncul bintik berair.",
        ],
      },
      {
        heading: "Pertolongan Pertama & Pencegahan",
        paragraphs: [
          "Segera hentikan produk yang dicurigai, bilas wajah dengan air sejuk, lalu istirahatkan kulit hanya dengan pembersih lembut dan pelembap penenang tanpa pewangi. Selalu lakukan patch test di area kecil belakang telinga atau lipatan siku sebelum memakai produk baru ke seluruh wajah.",
        ],
      },
    ],
  },
];

export const INDO_DAYS = [
  "Minggu",
  "Senin",
  "Selasa",
  "Rabu",
  "Kamis",
  "Jumat",
  "Sabtu",
];

export const INDO_MONTHS = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

export function formatDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function formatIndoDate(date: Date): string {
  return `${date.getDate()} ${INDO_MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

export function getGreetingByHour(hour: number): string {
  if (hour < 11) return "Selamat pagi";
  if (hour < 15) return "Selamat siang";
  if (hour < 18) return "Selamat sore";
  return "Selamat malam";
}
