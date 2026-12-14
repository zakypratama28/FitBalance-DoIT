# Sumber data demo

Bahan dasar memakai USDA FoodData Central, lisensi CC0.

| Kunci | FDC ID | Deskripsi |
|---|---|---|
| nasi putih | 168878 | Rice, white, long-grain, regular, enriched, cooked |
| nasi merah | 169704 | Rice, brown, long-grain, cooked |
| roti tawar | 174924 | Bread, white, commercially prepared |
| kentang | 170440 | Potatoes, boiled, cooked without skin, flesh, without salt |
| telur | 173424 | Egg, whole, cooked, hard-boiled |
| dada ayam | 171477 | Chicken, broilers or fryers, breast, meat only, cooked, roasted |
| ikan kembung | 175119 | Fish, mackerel, Atlantic, raw |
| tempe | 174272 | Tempeh |
| tahu | 172475 | Tofu, raw, firm, prepared with calcium sulfate |
| bayam | 168462 | Spinach, raw |
| buncis | 169961 | Beans, snap, green, raw |
| wortel | 170393 | Carrots, raw |
| brokoli | 170379 | Broccoli, raw |
| pisang | 173944 | Bananas, raw |
| pepaya | 169926 | Papayas, raw |
| jeruk | 169097 | Oranges, raw, all commercial varieties |
| apel | 171688 | Apples, raw, with skin |
| susu | 171265 | Milk, whole, 3.25% milkfat, with added vitamin D |
| yogurt | 171284 | Yogurt, plain, whole milk |
| minyak | 172336 | Oil, canola |
| gula | 169655 | Sugars, granulated |
| kacang hijau | 174257 | Mung beans, mature seeds, cooked, boiled, without salt |
| santan | 170172 | Nuts, coconut milk, raw |
| tepung | 168894 | Wheat flour, white, all-purpose, enriched, bleached |
| kacang tanah | 172430 | Peanuts, all types, raw |
| garam | 173468 | Salt, table |

Angka per 100 g diambil langsung dari file SR Legacy April 2018. Nilai serat/gula yang kosong di food.csv berarti tidak tersedia di sumber, bukan nol.

# Resep demo

Resep dihitung dari bahan di atas dengan berat gram yang tercatat. Berat akhir adalah jumlah berat bahan (termasuk air). Angka per 100 g adalah hasil bagi total dengan berat akhir, jadi ini **estimasi**, bukan resep medis.

| Menu | Bahan | Berat akhir | Per 100 g (kkal / P / L / K / serat / gula / natrium) |
|---|---|---|---|
| Nasi uduk | nasi putih 200 g, santan 50 g, garam 1 g | 251 g | 149,4 / 2,6 / 5,0 / 23,6 / 0,8 / 0,7 / 158 mg |
| Nasi goreng | nasi putih 200 g, telur 50 g, dada ayam 50 g, minyak 10 g, gula 3 g, garam 1 g | 314 g | 165,6 / 8,7 / 5,6 / 19,1 / 0,3 / 1,2 / 156 mg |
| Ayam goreng | dada ayam 200 g, minyak 10 g, garam 1 g | 211 g | 198,3 / 29,4 / 8,1 / 0 / 0 / 0 / 254 mg |
| Soto ayam | dada ayam 150 g, wortel 50 g, buncis 50 g, air 500 g, minyak 5 g, garam 1 g | 756 g | 43,4 / 6,3 / 1,4 / 1,1 / 0,4 / 0,5 / 71 mg |
| Gado-gado | kentang 100 g, buncis 50 g, bayam 50 g, tahu 50 g, telur 50 g, kacang tanah 30 g, minyak 5 g, gula 5 g, air 50 g, garam 1 g | 391 g | 126,9 / 6,8 / 7,6 / 9,5 / 2,0 / 2,5 / 130 mg |
| Sayur bening | bayam 100 g, wortel 50 g, buncis 50 g, air 500 g, gula 3 g, garam 1 g | 704 g | 10,0 / 0,6 / 0,1 / 2,1 / 0,7 / 1,1 / 72 mg |
| Tempe mendoan | tempe 100 g, tepung 30 g, air 50 g, minyak 15 g, garam 1 g | 196 g | 221,3 / 11,9 / 13,3 / 15,6 / 0,4 / 0 / 203 mg |
| Ikan panggang | ikan kembung 200 g, minyak 5 g, garam 1 g | 206 g | 220,5 / 18,1 / 15,9 / 0 / 0 / 0 / 276 mg |

Catatan: bumbu selain garam (bawang, cabai, kecap) tidak dihitung pada resep demo. Untuk data produksi, resep harus lebih lengkap dan ditinjau.
