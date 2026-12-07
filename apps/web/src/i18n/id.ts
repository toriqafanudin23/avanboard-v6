/** Sumber teks UI. en.ts harus memenuhi tipe yang sama (kunci kurang = galat kompilasi). */
export const id = {
  app: { name: 'Avanboard' },
  landing: {
    tagline: 'Papan tulis matematika yang cepat dan aman.',
    soon: 'Segera hadir',
  },
  notFound: {
    message: 'Halaman tidak ditemukan.',
    home: 'Ke beranda',
  },
};

export type Messages = typeof id;
