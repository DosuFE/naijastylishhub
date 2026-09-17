import { ProductGender } from '../../common/enums/product.enum';

/**
 * The category tree, and what each style means.
 *
 * This is the authoritative taxonomy. Nigerian dress is not decorative — an
 * Agbada signals status, Aso-Ebi signals belonging — so `culturalMeaning` is
 * treated as required content for a leaf category, not an optional blurb.
 */
export interface CategorySeed {
  name: string;
  slug: string;
  iconName?: string;
  description?: string;
  culturalMeaning?: string;
  originRegion?: string;
  occasions?: string[];
  children?: CategorySeed[];
}

export interface DepartmentSeed extends CategorySeed {
  gender: ProductGender;
}

export const CATEGORY_SEED: DepartmentSeed[] = [
  {
    name: 'Men',
    slug: 'men',
    gender: ProductGender.MEN,
    iconName: 'UserRound',
    description:
      "Men's Nigerian fashion, from ceremonial flowing robes to tailored corporate native.",
    children: [
      {
        name: 'Agbada',
        slug: 'agbada',
        iconName: 'Crown',
        description:
          'Three-piece flowing robe: the wide outer gown, an inner tunic and drawstring trousers.',
        culturalMeaning:
          'The most prestigious garment a Yoruba man wears. Its sheer volume of fabric was historically a display of wealth, and the density of the embroidery around the neck and chest still signals rank. Worn by grooms, chiefs and fathers of the day, an Agbada announces that its wearer is the most important man in the room.',
        originRegion: 'Yoruba, South-West',
        occasions: [
          'wedding',
          'chieftaincy title',
          'funeral rites',
          'festival',
        ],
      },
      {
        name: 'Senator',
        slug: 'senator',
        iconName: 'Briefcase',
        description:
          'Trimmed two-piece in plain guinea brocade or cashmere, with minimal embroidery.',
        culturalMeaning:
          'Named for the Nigerian legislators who made it their uniform in the 1990s. It reads as native wear stripped of ceremony — respectable enough for a mosque, church or courtroom, restrained enough for the office. The Senator is what a man wears when he wants to look serious rather than celebratory.',
        originRegion: 'Nationwide',
        occasions: [
          'office',
          'religious service',
          'political function',
          'dinner',
        ],
      },
      {
        name: 'Kaftan',
        slug: 'kaftan',
        iconName: 'Shirt',
        description:
          'Single long tunic, often paired with a matching cap and loose trousers.',
        culturalMeaning:
          'Arrived through trans-Saharan trade and Islamic scholarship, which is why it is worn most widely in the north. The Kaftan is the everyday face of native wear: comfortable in heat, modest by design, and dressed up or down entirely through fabric choice and embroidery.',
        originRegion: 'Hausa-Fulani, North',
        occasions: ['everyday', 'Friday prayers', 'Eid', 'casual events'],
      },
      {
        name: 'Native wear',
        slug: 'native-wear',
        iconName: 'Layers',
        description:
          'Everyday two-piece native sets — buba and sokoto, dashiki and etibo styles.',
        culturalMeaning:
          'The broad, working category of Nigerian menswear. Where Agbada is reserved for occasions, native wear is what men actually live in: a top and trousers cut from the same cloth, worn to the market, to visit family, to Sunday service.',
        originRegion: 'Nationwide',
        occasions: ['everyday', 'family visit', 'church', 'casual outing'],
      },
      {
        name: 'Ankara',
        slug: 'men-ankara',
        iconName: 'Palette',
        description:
          'Wax-print shirts, jackets and two-piece sets in bold patterns.',
        culturalMeaning:
          'Ankara in menswear is a deliberately modern choice. The print carries no inherited hierarchy, so it lets a man signal African identity without invoking rank or ceremony — which is exactly why designers use it for shirts, bombers and blazers aimed at younger buyers.',
        originRegion: 'Nationwide',
        occasions: ['party', 'creative workplace', 'wedding guest', 'casual'],
      },
      {
        name: 'Traditional attire',
        slug: 'men-traditional-attire',
        iconName: 'Gem',
        description:
          'Ethnic-specific ceremonial dress: Isiagu, Etibo, Babariga and Atiku.',
        culturalMeaning:
          'Dress that names where a man is from. Isiagu, patterned with lion heads and worn with a red cap, marks Igbo titled men. Etibo, the long collarless shirt, belongs to the Niger Delta. Babariga is the northern grand robe. Choosing one is a statement of lineage, not just taste.',
        originRegion: 'Igbo, Niger Delta and Northern traditions',
        occasions: ['wedding', 'title ceremony', 'burial', 'cultural festival'],
      },
      {
        name: 'Corporate & native combinations',
        slug: 'corporate-native',
        iconName: 'Building2',
        description:
          'Hybrid tailoring: native tops with suit trousers, Ankara-lined blazers, mandarin-collar sets.',
        culturalMeaning:
          'The compromise Nigerian professionals invented for offices that expect a suit but staff who would rather not wear one in the heat. It borrows Western structure — a blazer shoulder, a pressed trouser — and keeps a native collar or lining, so the wearer belongs in both a boardroom and a family ceremony on the same day.',
        originRegion: 'Urban Nigeria',
        occasions: ['office', 'conference', 'business dinner', 'graduation'],
      },
    ],
  },
  {
    name: 'Women',
    slug: 'women',
    gender: ProductGender.WOMEN,
    iconName: 'Sparkles',
    description:
      "Women's Nigerian fashion, from hand-tied gele and lace to contemporary African silhouettes.",
    children: [
      {
        name: 'Ankara',
        slug: 'women-ankara',
        iconName: 'Palette',
        description:
          'Wax-print gowns, co-ords, peplum tops and skirts in vivid patterns.',
        culturalMeaning:
          'The most fluent language in Nigerian womenswear. Individual prints carry names and proverbs — some say a woman is prosperous, others tease a rival — so choosing a pattern has always been a form of speech. Its versatility is why it moves from market stall to runway without changing meaning.',
        originRegion: 'Nationwide',
        occasions: ['party', 'church', 'everyday', 'birthday'],
      },
      {
        name: 'Lace',
        slug: 'lace',
        iconName: 'Sparkles',
        description:
          'Swiss voile, cord, guipure and beaded lace, sold by the yard or ready-made.',
        culturalMeaning:
          'Imported lace became the currency of Nigerian formal dress in the oil-boom years, and quality is still read closely: the weight of the cotton, the crispness of the cording, whether it is genuine Swiss. Wearing good lace to an owambe is understood as a statement about a family standing.',
        originRegion: 'Nationwide, Swiss and Austrian imports',
        occasions: ['owambe', 'wedding', 'thanksgiving service', 'anniversary'],
      },
      {
        name: 'Aso-Ebi',
        slug: 'aso-ebi',
        iconName: 'Users',
        description:
          'Coordinated family-and-friends fabric, sold in matching sets for a shared occasion.',
        culturalMeaning:
          'Literally "family cloth". The celebrant selects a fabric and everyone close to them wears it, so a hall full of matching colour becomes a visible map of who belongs to whom. It is less a garment than a membership: being asked to buy Aso-Ebi is an honour, and declining is noticed.',
        originRegion: 'Yoruba, now nationwide',
        occasions: ['wedding', 'burial', 'birthday', 'housewarming'],
      },
      {
        name: 'Traditional dresses',
        slug: 'traditional-dresses',
        iconName: 'Gem',
        description:
          'Iro and buba, wrapper sets, Igbo blouse-and-wrapper, and George fabric styles.',
        culturalMeaning:
          'The inherited silhouettes: a wrapper tied at the waist, a loose buba above it, a shawl over the shoulder. Each region ties them differently, and older women tie them more elaborately than young ones — the drape itself carries information about age, marital status and origin.',
        originRegion: 'Yoruba, Igbo and Niger Delta traditions',
        occasions: ['wedding', 'traditional engagement', 'festival', 'burial'],
      },
      {
        name: 'Gowns',
        slug: 'gowns',
        iconName: 'Shirt',
        description:
          'Floor-length and midi gowns in lace, silk, crepe and Ankara.',
        culturalMeaning:
          'Where Nigerian formalwear meets the Western evening dress. The gown gives designers a single uncut canvas, so this is the category where local tailoring skill is most visible — in the beadwork, the corsetry and the way a hem is weighted to fall correctly.',
        occasions: ['reception', 'gala', 'awards night', 'dinner'],
      },
      {
        name: 'Wedding gowns',
        slug: 'wedding-gowns',
        iconName: 'Heart',
        description:
          'Bridal gowns, reception dresses and second-look outfits, ready-made or bespoke.',
        culturalMeaning:
          'Nigerian brides usually dress twice: traditional attire for the engagement before the families, then a white gown for the church or reception. The white gown is not a replacement for the first outfit but a second act, which is why bridal designers here sell looks in pairs.',
        occasions: [
          'white wedding',
          'reception',
          'engagement',
          'pre-wedding shoot',
        ],
      },
      {
        name: 'Skirts & blouses',
        slug: 'skirts-blouses',
        iconName: 'Layers',
        description:
          'Two-piece separates in lace, Ankara and plain fabric, cut for church and office.',
        culturalMeaning:
          'The respectable Nigerian working uniform for women, and the mainstay of church dress. Separates let one good lace blouse be re-worn against several skirts, which is a practical answer to occasion-wear that is expected to look new each time.',
        occasions: ['church', 'office', 'meeting', 'family function'],
      },
      {
        name: 'Hijab & modest fashion',
        slug: 'modest-fashion',
        iconName: 'Moon',
        description:
          'Abayas, jilbabs, khimars, hijabs and full-coverage occasion wear.',
        culturalMeaning:
          'Modest dress observed by Muslim women across Nigeria, most visibly in the north. Coverage is a religious obligation, but it has never meant plainness — northern modest fashion is richly embroidered, layered and colour-matched, and Eid drives the same design competition that owambe drives in the south.',
        originRegion: 'Northern Nigeria, nationwide Muslim communities',
        occasions: ['Eid', 'Friday prayers', 'wedding', 'everyday'],
      },
      {
        name: 'Modern African fashion',
        slug: 'modern-african',
        iconName: 'Wand2',
        description:
          'Contemporary ready-to-wear that reinterprets Nigerian textiles and tailoring.',
        culturalMeaning:
          'The output of a generation of designers who trained abroad or online and refused to choose between heritage and contemporary cut. Adire on a slip dress, aso oke as a blazer lapel, raffia on a structured bag — the reference is deliberately legible, but the silhouette is global.',
        occasions: ['everyday', 'travel', 'creative event', 'date night'],
      },
    ],
  },
  {
    name: 'Unisex',
    slug: 'unisex',
    gender: ProductGender.UNISEX,
    iconName: 'Users',
    description:
      'Fabrics, footwear and accessories that complete an outfit, for everyone.',
    children: [
      {
        name: 'Fabrics',
        slug: 'fabrics',
        iconName: 'Scissors',
        description:
          'Sold by the yard: Ankara, lace, aso oke, adire, George, guinea brocade and damask.',
        culturalMeaning:
          'Most Nigerian clothing still begins as cloth, not as a finished garment. Buying fabric and taking it to a trusted tailor is the default, so the fabric trader occupies a position of real influence — and hand-woven aso oke or hand-dyed adire is valued as craft in its own right, before anyone cuts it.',
        originRegion:
          'Nationwide, with Iseyin and Abeokuta as weaving and dyeing centres',
        occasions: ['bespoke tailoring', 'Aso-Ebi orders', 'gifting'],
      },
      {
        name: 'Shoes',
        slug: 'shoes',
        iconName: 'Footprints',
        description:
          'Handmade leather slippers, palm sandals, heels, brogues and beaded footwear.',
        culturalMeaning:
          'Native wear is finished at the feet, traditionally with hand-cut leather slippers from Kano or Aba tanneries. Matching shoes to the exact fabric of an outfit is standard practice for both men and women, which is why so much Nigerian footwear is made to order.',
        originRegion: 'Kano and Aba leather traditions',
        occasions: ['wedding', 'office', 'everyday', 'ceremony'],
      },
      {
        name: 'Bags',
        slug: 'bags',
        iconName: 'Briefcase',
        description:
          'Clutches, totes, raffia and leather bags, including fabric-matched sets.',
        culturalMeaning:
          'For occasion dressing the bag is expected to answer the outfit rather than merely accompany it — beaded clutches cut from the same lace, or raffia and leather work from local ateliers. Bags are where the matching logic of Nigerian dressing is most often completed.',
        occasions: ['owambe', 'wedding', 'office', 'travel'],
      },
      {
        name: 'Caps',
        slug: 'caps',
        iconName: 'Crown',
        description:
          'Fila abeti aja, kufi, Igbo red caps, Hausa zanna caps and hand-embroidered styles.',
        culturalMeaning:
          'Headwear carries the clearest signals in Nigerian menswear. A Yoruba fila is deliberately tilted, and which way it leans is read socially. The Igbo red cap is reserved for titled men and may not simply be bought and worn. A cap is rarely just a finishing touch.',
        originRegion: 'Yoruba, Igbo and Hausa traditions',
        occasions: [
          'wedding',
          'title ceremony',
          'religious service',
          'everyday',
        ],
      },
      {
        name: 'Fashion accessories',
        slug: 'accessories',
        iconName: 'Gem',
        description:
          'Coral beads, gele and auto-gele, ipele shawls, jewellery, belts and brooches.',
        culturalMeaning:
          'The pieces that finish and often outrank the outfit. Coral beads mark brides and titled families across the South-East and South-South. A hand-tied gele can take longer to build than the dress took to sew, and its height and sharpness are judged closely at every event.',
        originRegion: 'Benin and Igbo coral traditions, Yoruba gele',
        occasions: ['wedding', 'traditional engagement', 'owambe', 'festival'],
      },
    ],
  },
];
