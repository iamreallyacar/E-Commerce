export interface PostcodeAddress {
  postcode: string;
  prefecture: string;
  city: string;
  streetPrefix: string;
}

export type PostcodeLookupResult =
  | { status: "invalid" }
  | { status: "not_found"; postcode: string }
  | ({ status: "found" } & PostcodeAddress);

const POSTCODE_PATTERN = /^(\d{3})-?(\d{4})$/;

const POSTCODE_RECORDS: readonly PostcodeAddress[] = [
  { postcode: "401-0301", prefecture: "Yamanashi", city: "Minamitsuru-gun Fujikawaguchiko-machi", streetPrefix: "Funatsu" },
  { postcode: "401-0302", prefecture: "Yamanashi", city: "Minamitsuru-gun Fujikawaguchiko-machi", streetPrefix: "Kodachi" },
  { postcode: "401-0303", prefecture: "Yamanashi", city: "Minamitsuru-gun Fujikawaguchiko-machi", streetPrefix: "Asagawa" },
  { postcode: "401-0304", prefecture: "Yamanashi", city: "Minamitsuru-gun Fujikawaguchiko-machi", streetPrefix: "Kawaguchi" },
  { postcode: "401-0310", prefecture: "Yamanashi", city: "Minamitsuru-gun Fujikawaguchiko-machi", streetPrefix: "Katsuyama" },
  { postcode: "401-0501", prefecture: "Yamanashi", city: "Minamitsuru-gun Yamanakako-mura", streetPrefix: "Yamanaka" },
  { postcode: "403-0004", prefecture: "Yamanashi", city: "Fujiyoshida-shi", streetPrefix: "Shimoyoshida" },
  { postcode: "400-0031", prefecture: "Yamanashi", city: "Kofu-shi", streetPrefix: "Marunouchi" },
  { postcode: "100-0001", prefecture: "Tokyo", city: "Chiyoda-ku", streetPrefix: "Chiyoda" },
  { postcode: "100-0005", prefecture: "Tokyo", city: "Chiyoda-ku", streetPrefix: "Marunouchi" },
  { postcode: "104-0061", prefecture: "Tokyo", city: "Chuo-ku", streetPrefix: "Ginza" },
  { postcode: "106-0032", prefecture: "Tokyo", city: "Minato-ku", streetPrefix: "Roppongi" },
  { postcode: "111-0032", prefecture: "Tokyo", city: "Taito-ku", streetPrefix: "Asakusa" },
  { postcode: "150-0001", prefecture: "Tokyo", city: "Shibuya-ku", streetPrefix: "Jingumae" },
  { postcode: "150-0043", prefecture: "Tokyo", city: "Shibuya-ku", streetPrefix: "Dogenzaka" },
  { postcode: "160-0022", prefecture: "Tokyo", city: "Shinjuku-ku", streetPrefix: "Shinjuku" },
  { postcode: "220-0011", prefecture: "Kanagawa", city: "Yokohama-shi Nishi-ku", streetPrefix: "Takashima" },
  { postcode: "248-0012", prefecture: "Kanagawa", city: "Kamakura-shi", streetPrefix: "Onarimachi" },
  { postcode: "330-0854", prefecture: "Saitama", city: "Saitama-shi Omiya-ku", streetPrefix: "Sakuragicho" },
  { postcode: "260-0015", prefecture: "Chiba", city: "Chiba-shi Chuo-ku", streetPrefix: "Fujimi" },
  { postcode: "418-0066", prefecture: "Shizuoka", city: "Fujinomiya-shi", streetPrefix: "Omiyacho" },
  { postcode: "420-0851", prefecture: "Shizuoka", city: "Shizuoka-shi Aoi-ku", streetPrefix: "Kuroganecho" },
  { postcode: "390-0811", prefecture: "Nagano", city: "Matsumoto-shi", streetPrefix: "Chuo" },
  { postcode: "389-0102", prefecture: "Nagano", city: "Kitasaku-gun Karuizawa-machi", streetPrefix: "Karuizawa" },
  { postcode: "060-0001", prefecture: "Hokkaido", city: "Sapporo-shi Chuo-ku", streetPrefix: "Kita 1-jo Nishi" },
  { postcode: "030-0801", prefecture: "Aomori", city: "Aomori-shi", streetPrefix: "Shinmachi" },
  { postcode: "020-0034", prefecture: "Iwate", city: "Morioka-shi", streetPrefix: "Morioka Ekimaedori" },
  { postcode: "980-0021", prefecture: "Miyagi", city: "Sendai-shi Aoba-ku", streetPrefix: "Chuo" },
  { postcode: "010-0001", prefecture: "Akita", city: "Akita-shi", streetPrefix: "Nakadori" },
  { postcode: "990-0039", prefecture: "Yamagata", city: "Yamagata-shi", streetPrefix: "Kasumicho" },
  { postcode: "960-8031", prefecture: "Fukushima", city: "Fukushima-shi", streetPrefix: "Sakaemachi" },
  { postcode: "310-0015", prefecture: "Ibaraki", city: "Mito-shi", streetPrefix: "Miyamachi" },
  { postcode: "320-0811", prefecture: "Tochigi", city: "Utsunomiya-shi", streetPrefix: "Odori" },
  { postcode: "371-0023", prefecture: "Gunma", city: "Maebashi-shi", streetPrefix: "Honmachi" },
  { postcode: "950-0086", prefecture: "Niigata", city: "Niigata-shi Chuo-ku", streetPrefix: "Hanazono" },
  { postcode: "930-0002", prefecture: "Toyama", city: "Toyama-shi", streetPrefix: "Shintomicho" },
  { postcode: "920-0858", prefecture: "Ishikawa", city: "Kanazawa-shi", streetPrefix: "Kinoshinbomachi" },
  { postcode: "910-0006", prefecture: "Fukui", city: "Fukui-shi", streetPrefix: "Chuo" },
  { postcode: "500-8833", prefecture: "Gifu", city: "Gifu-shi", streetPrefix: "Kandamachi" },
  { postcode: "450-0002", prefecture: "Aichi", city: "Nagoya-shi Nakamura-ku", streetPrefix: "Meieki" },
  { postcode: "514-0009", prefecture: "Mie", city: "Tsu-shi", streetPrefix: "Hadoricho" },
  { postcode: "520-0055", prefecture: "Shiga", city: "Otsu-shi", streetPrefix: "Kasugacho" },
  { postcode: "600-8216", prefecture: "Kyoto", city: "Kyoto-shi Shimogyo-ku", streetPrefix: "Higashishiokojicho" },
  { postcode: "604-8006", prefecture: "Kyoto", city: "Kyoto-shi Nakagyo-ku", streetPrefix: "Shimokorikicho" },
  { postcode: "530-0001", prefecture: "Osaka", city: "Osaka-shi Kita-ku", streetPrefix: "Umeda" },
  { postcode: "542-0076", prefecture: "Osaka", city: "Osaka-shi Chuo-ku", streetPrefix: "Namba" },
  { postcode: "650-0001", prefecture: "Hyogo", city: "Kobe-shi Chuo-ku", streetPrefix: "Kanocho" },
  { postcode: "630-8224", prefecture: "Nara", city: "Nara-shi", streetPrefix: "Tsunofuricho" },
  { postcode: "640-8331", prefecture: "Wakayama", city: "Wakayama-shi", streetPrefix: "Misonocho" },
  { postcode: "680-0835", prefecture: "Tottori", city: "Tottori-shi", streetPrefix: "Higashihonjicho" },
  { postcode: "690-0003", prefecture: "Shimane", city: "Matsue-shi", streetPrefix: "Asahimachi" },
  { postcode: "700-0901", prefecture: "Okayama", city: "Okayama-shi Kita-ku", streetPrefix: "Honmachi" },
  { postcode: "732-0822", prefecture: "Hiroshima", city: "Hiroshima-shi Minami-ku", streetPrefix: "Matsubaracho" },
  { postcode: "753-0047", prefecture: "Yamaguchi", city: "Yamaguchi-shi", streetPrefix: "Dojomonzen" },
  { postcode: "770-0831", prefecture: "Tokushima", city: "Tokushima-shi", streetPrefix: "Terashimahoncho Nishi" },
  { postcode: "760-0021", prefecture: "Kagawa", city: "Takamatsu-shi", streetPrefix: "Nishinomarucho" },
  { postcode: "790-0012", prefecture: "Ehime", city: "Matsuyama-shi", streetPrefix: "Minatomachi" },
  { postcode: "780-0056", prefecture: "Kochi", city: "Kochi-shi", streetPrefix: "Kitahonmachi" },
  { postcode: "812-0011", prefecture: "Fukuoka", city: "Fukuoka-shi Hakata-ku", streetPrefix: "Hakata Ekimae" },
  { postcode: "840-0801", prefecture: "Saga", city: "Saga-shi", streetPrefix: "Ekimae Chuo" },
  { postcode: "850-0058", prefecture: "Nagasaki", city: "Nagasaki-shi", streetPrefix: "Onouemachi" },
  { postcode: "860-0808", prefecture: "Kumamoto", city: "Kumamoto-shi Chuo-ku", streetPrefix: "Tetorihoncho" },
  { postcode: "870-0831", prefecture: "Oita", city: "Oita-shi", streetPrefix: "Kanamemachi" },
  { postcode: "880-0805", prefecture: "Miyazaki", city: "Miyazaki-shi", streetPrefix: "Tachibanadori Higashi" },
  { postcode: "890-0053", prefecture: "Kagoshima", city: "Kagoshima-shi", streetPrefix: "Chuocho" },
  { postcode: "900-0015", prefecture: "Okinawa", city: "Naha-shi", streetPrefix: "Kumoji" },
];

const POSTCODE_MAP = new Map<string, PostcodeAddress>(
  POSTCODE_RECORDS.map((entry) => [entry.postcode, entry]),
);

export function normalizePostcode(raw: string): string | null {
  const match = POSTCODE_PATTERN.exec(raw.trim());
  if (match === null) {
    return null;
  }
  return `${match[1] ?? ""}-${match[2] ?? ""}`;
}

export function lookupJapanesePostcode(raw: string): PostcodeLookupResult {
  const normalized = normalizePostcode(raw);
  if (normalized === null) {
    return { status: "invalid" };
  }
  const found = POSTCODE_MAP.get(normalized);
  if (found === undefined) {
    return { status: "not_found", postcode: normalized };
  }
  return { status: "found", ...found };
}
