export enum ProductStatus {
  DRAFT = 'draft',
  ACTIVE = 'active',
  OUT_OF_STOCK = 'out_of_stock',
  ARCHIVED = 'archived',
}

/** Who a product is cut for. Distinct from a user's own gender. */
export enum ProductGender {
  MEN = 'men',
  WOMEN = 'women',
  UNISEX = 'unisex',
  BOYS = 'boys',
  GIRLS = 'girls',
}

/**
 * Nigerian-fashion-aware style taxonomy. Kept as an enum (not free text) so
 * catalog filters and search facets stay consistent across the platform.
 */
export enum FashionStyle {
  // Traditional — men
  AGBADA = 'agbada',
  KAFTAN = 'kaftan',
  SENATOR = 'senator',
  DASHIKI = 'dashiki',
  ISIAGU = 'isiagu',

  // Traditional — women
  IRO_AND_BUBA = 'iro_and_buba',
  BOUBOU = 'boubou',
  ASO_OKE = 'aso_oke',
  SKIRT_AND_BLOUSE = 'skirt_and_blouse',
  GELE = 'gele',

  // Fabric-led
  ANKARA = 'ankara',
  LACE = 'lace',
  ADIRE = 'adire',
  GUINEA_BROCADE = 'guinea_brocade',

  // Western / ready-to-wear
  SUIT = 'suit',
  SHIRT = 'shirt',
  TROUSERS = 'trousers',
  GOWN = 'gown',
  DRESS = 'dress',
  TSHIRT = 'tshirt',
  JEANS = 'jeans',
  ACTIVEWEAR = 'activewear',

  // Modest wear
  ABAYA = 'abaya',
  HIJAB = 'hijab',

  // Accessories and materials
  SHOES = 'shoes',
  BAG = 'bag',
  CAP = 'cap',
  JEWELRY = 'jewelry',
  ACCESSORY = 'accessory',
  FABRIC = 'fabric',
}

/** How the item is produced, which drives lead time and returns policy. */
export enum ProductFulfilmentType {
  READY_TO_WEAR = 'ready_to_wear',
  MADE_TO_ORDER = 'made_to_order',
  CUSTOM_DESIGN = 'custom_design',
}
