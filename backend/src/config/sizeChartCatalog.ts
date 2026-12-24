export type SizeChartBasisValue = "BODY" | "GARMENT" | "PRODUCT_DIMENSIONS";

export interface SizeSystemDefinition {
  key: string;
  label: string;
  description: string;
  exampleSizes: string[];
}

export interface SizeFieldDefinition {
  key: string;
  label: string;
  unit: string | null;
  basis: SizeChartBasisValue;
  fieldType: "NUMBER" | "TEXT";
  required: boolean;
  helpText: string | null;
  sortOrder: number;
  base?: number;
  step?: number;
  defaultText?: string;
}

export interface SizeTemplateDefinition {
  key: string;
  label: string;
  description: string;
  basis: SizeChartBasisValue;
  defaultUnit: string;
  fields: SizeFieldDefinition[];
}

export interface SubtypeSizeOption {
  value: string;
  label: string;
  templateKey: string;
}

export interface CategorySizeConfig {
  categorySlug: string;
  displayName: string;
  templateKey: string;
  subtypeOptions?: SubtypeSizeOption[];
  sizeSystems: string[];
  defaultSizeSystem: string;
  supportsNestedSizes: boolean;
  notes: string;
}

export const SIZE_SYSTEMS: SizeSystemDefinition[] = [
  {
    key: "ALPHA",
    label: "Alpha",
    description: "Letter sizes such as XS, S, M, L, XL and XXL.",
    exampleSizes: ["XS", "S", "M", "L", "XL", "XXL"],
  },
  {
    key: "NUMERIC",
    label: "Numeric clothing",
    description: "Numeric clothing sizes such as 36, 38, 40 or 6, 8, 10 depending on market.",
    exampleSizes: ["36", "38", "40", "42", "44"],
  },
  {
    key: "APPAREL_NUMERIC",
    label: "Apparel numeric",
    description: "Numeric apparel sizes such as 28, 30, 32, 34 and 36.",
    exampleSizes: ["28", "30", "32", "34", "36"],
  },
  {
    key: "WAIST_NUMERIC",
    label: "Waist (inches)",
    description: "Waist-first numeric sizing commonly used for trousers and jeans.",
    exampleSizes: ["28", "30", "32", "34", "36", "38"],
  },
  {
    key: "FOOTWEAR_UK_EU_US",
    label: "Footwear (UK / EU / US)",
    description: "Shoe sizes displayed with UK, EU and US equivalents.",
    exampleSizes: ["UK 6 / EU 39 / US 7", "UK 7 / EU 40 / US 8"],
  },
  {
    key: "BRA_BAND_CUP",
    label: "Bra (band + cup)",
    description: "Band and cup sizes such as 32B, 34B and 36C.",
    exampleSizes: ["32B", "34B", "36B", "38B"],
  },
  {
    key: "FREE_SIZE",
    label: "Free Size",
    description: "One-size garments with garment dimensions instead of body-fit sizes.",
    exampleSizes: ["Free Size"],
  },
  {
    key: "STANDARD",
    label: "Standard",
    description: "A single standard or universal size.",
    exampleSizes: ["Standard"],
  },
  {
    key: "DIMENSION",
    label: "Dimensions / One Size",
    description: "Product dimensions in cm or inches for non-apparel items.",
    exampleSizes: ["Standard"],
  },
  {
    key: "CUSTOM",
    label: "Custom sizes",
    description: "Any labels you define for a custom chart.",
    exampleSizes: ["S", "M", "L"],
  },
];

const FIELD_DEFAULTS: Record<
  string,
  { base: number; step: number; unit?: string; defaultText?: string }
> = {
  bust: { base: 80, step: 5, unit: "cm" },
  chest: { base: 92, step: 5, unit: "cm" },
  waist: { base: 60, step: 5, unit: "cm" },
  hip: { base: 88, step: 5, unit: "cm" },
  shoulder: { base: 37, step: 1.5, unit: "cm" },
  sleeveLength: { base: 58, step: 1, unit: "cm" },
  garmentLength: { base: 64, step: 1.5, unit: "cm" },
  topLength: { base: 64, step: 1.5, unit: "cm" },
  neck: { base: 36, step: 1, unit: "cm" },
  inseam: { base: 74, step: 1, unit: "cm" },
  outseam: { base: 100, step: 1.5, unit: "cm" },
  rise: { base: 28, step: 1.5, unit: "cm" },
  thigh: { base: 54, step: 3, unit: "cm" },
  legOpening: { base: 36, step: 2, unit: "cm" },
  skirtLength: { base: 70, step: 2, unit: "cm" },
  hemWidth: { base: 50, step: 2, unit: "cm" },
  jacketLength: { base: 70, step: 2, unit: "cm" },
  trouserWaist: { base: 72, step: 4, unit: "cm" },
  kurtaLength: { base: 105, step: 3, unit: "cm" },
  lehengaLength: { base: 105, step: 3, unit: "cm" },
  sherwaniLength: { base: 110, step: 3, unit: "cm" },
  bottomWaist: { base: 70, step: 4, unit: "cm" },
  bottomLength: { base: 100, step: 1.5, unit: "cm" },
  dupattaLength: { base: 220, step: 0, unit: "cm" },
  blouseBust: { base: 84, step: 5, unit: "cm" },
  blouseWaist: { base: 72, step: 5, unit: "cm" },
  blouseSleeveLength: { base: 26, step: 1, unit: "cm" },
  blouseLength: { base: 38, step: 1, unit: "cm" },
  sareeLength: { base: 550, step: 0, unit: "cm" },
  sareeWidth: { base: 110, step: 0, unit: "cm" },
  footLength: { base: 23.5, step: 0.7, unit: "cm" },
  footWidth: { base: 9, step: 0.4, unit: "cm" },
  insoleLength: { base: 24.2, step: 0.7, unit: "cm" },
  calf: { base: 35, step: 1, unit: "cm" },
  underbust: { base: 68, step: 5, unit: "cm" },
  beltLength: { base: 100, step: 5, unit: "cm" },
  beltWidth: { base: 3.5, step: 0.2, unit: "cm" },
  waistRange: {
    base: 0,
    step: 0,
    defaultText: "28–32 in",
  },
  band: { base: 0, step: 0, defaultText: "32" },
  cup: { base: 0, step: 0, defaultText: "B" },
  walletLength: { base: 11, step: 1, unit: "cm" },
  walletWidth: { base: 9, step: 1, unit: "cm" },
  walletHeight: { base: 2, step: 0.5, unit: "cm" },
  width: { base: 120, step: 10, unit: "cm" },
  height: { base: 45, step: 5, unit: "cm" },
  depth: { base: 35, step: 5, unit: "cm" },
  weightCapacity: { base: 0, step: 0, defaultText: "Check product specification" },
};

type FieldOptions = Partial<
  Pick<
    SizeFieldDefinition,
    "unit" | "fieldType" | "required" | "helpText" | "base" | "step" | "defaultText"
  >
>;

const field = (
  key: string,
  label: string,
  basis: SizeChartBasisValue,
  options: FieldOptions = {},
): SizeFieldDefinition => {
  const defaults = FIELD_DEFAULTS[key] ?? { base: 50, step: 2, unit: "cm" };
  const isText = options.fieldType === "TEXT";
  return {
    key,
    label,
    unit: isText ? null : (options.unit ?? defaults.unit ?? "cm"),
    basis,
    fieldType: options.fieldType ?? (isText ? "TEXT" : "NUMBER"),
    required: options.required ?? true,
    helpText: options.helpText ?? null,
    sortOrder: 0,
    base: options.base ?? defaults.base,
    step: options.step ?? defaults.step,
    defaultText: options.defaultText ?? defaults.defaultText,
  };
};

const template = (
  key: string,
  label: string,
  description: string,
  basis: SizeChartBasisValue,
  fields: SizeFieldDefinition[],
): SizeTemplateDefinition => ({
  key,
  label,
  description,
  basis,
  defaultUnit: basis === "PRODUCT_DIMENSIONS" ? "cm" : "cm",
  fields: fields.map((entry, index) => ({ ...entry, sortOrder: index })),
});

const bodyField = (
  key: string,
  label: string,
  options: FieldOptions = {},
) => field(key, label, "BODY", options);

const garmentField = (
  key: string,
  label: string,
  options: FieldOptions = {},
) => field(key, label, "GARMENT", options);

const dimensionField = (
  key: string,
  label: string,
  options: FieldOptions = {},
) => field(key, label, "PRODUCT_DIMENSIONS", options);

const topwearFields = (forMen = false) => [
  bodyField(forMen ? "chest" : "bust", forMen ? "Chest" : "Chest / Bust", forMen ? { base: 92, step: 5 } : {}),
  bodyField("waist", "Waist", forMen ? { base: 76, step: 5 } : { base: 64, step: 5 }),
  bodyField("shoulder", "Shoulder", forMen ? { base: 43, step: 1.5 } : {}),
  garmentField("sleeveLength", "Sleeve Length"),
  garmentField("garmentLength", "Garment Length"),
  bodyField("neck", "Neck", { required: false }),
];

const bottomwearFields = (forMen = false) => [
  bodyField("waist", "Waist", forMen ? { base: 72, step: 5 } : { base: 62, step: 5 }),
  bodyField("hip", "Hip", forMen ? { base: 90, step: 5 } : { base: 88, step: 5 }),
  garmentField("inseam", "Inseam", forMen ? { base: 78, step: 1 } : { base: 72, step: 1 }),
  garmentField("outseam", "Outseam", forMen ? { base: 102, step: 1.5 } : { base: 98, step: 1.5 }),
  garmentField("rise", "Rise"),
  bodyField("thigh", "Thigh", { required: false }),
  garmentField("legOpening", "Leg Opening", { required: false }),
];

export const SIZE_TEMPLATES: Record<string, SizeTemplateDefinition> = {
  TOPWEAR: template(
    "TOPWEAR",
    "Topwear",
    "Body measurements plus garment sleeve and length for tees and tops.",
    "BODY",
    topwearFields(false),
  ),
  MEN_TOPWEAR: template(
    "MEN_TOPWEAR",
    "Men's Topwear",
    "Chest, waist and shoulder body measurements with garment sleeve and length.",
    "BODY",
    topwearFields(true),
  ),
  MEN_BOTTOMWEAR: template(
    "MEN_BOTTOMWEAR",
    "Men's Bottomwear",
    "Waist, hip and leg measurements for jeans and trousers.",
    "BODY",
    bottomwearFields(true),
  ),
  BOTTOMWEAR: template(
    "BOTTOMWEAR",
    "Bottomwear",
    "Waist, hip and leg measurements for shorts and casual bottoms.",
    "BODY",
    bottomwearFields(false),
  ),
  ETHNIC_WEAR: template(
    "ETHNIC_WEAR",
    "Ethnic Wear",
    "General ethnic body measurements. Choose the garment subtype for more precise columns.",
    "BODY",
    [
      bodyField("bust", "Chest / Bust", { base: 90, step: 5 }),
      bodyField("waist", "Waist", { base: 76, step: 5 }),
      bodyField("hip", "Hip", { base: 94, step: 5 }),
      bodyField("shoulder", "Shoulder", { base: 43, step: 1.5 }),
      garmentField("sleeveLength", "Sleeve Length"),
      garmentField("garmentLength", "Garment Length", { base: 105, step: 3 }),
    ],
  ),
  ETHNIC_KURTA: template(
    "ETHNIC_KURTA",
    "Kurta / Kurta Pyjama",
    "Chest/bust, waist, kurta length and bottom measurements for kurta sets.",
    "BODY",
    [
      bodyField("chest", "Chest / Bust", { base: 92, step: 5 }),
      bodyField("waist", "Waist", { base: 78, step: 5 }),
      bodyField("hip", "Hip", { base: 94, step: 5 }),
      bodyField("shoulder", "Shoulder", { base: 43, step: 1.5 }),
      garmentField("sleeveLength", "Sleeve Length"),
      garmentField("kurtaLength", "Kurta Length"),
      garmentField("bottomWaist", "Bottom Waist", { base: 76, step: 4 }),
      garmentField("bottomLength", "Bottom Length", { required: false }),
    ],
  ),
  ETHNIC_LEHANGA: template(
    "ETHNIC_LEHANGA",
    "Lehenga",
    "Bust, waist, hip and blouse measurements with lehenga length and optional dupatta.",
    "BODY",
    [
      bodyField("bust", "Bust"),
      bodyField("waist", "Waist", { base: 64, step: 5 }),
      bodyField("hip", "Hip"),
      bodyField("underbust", "Underbust", { required: false }),
      garmentField("blouseLength", "Blouse Length"),
      garmentField("blouseSleeveLength", "Blouse Sleeve Length", { required: false }),
      garmentField("lehengaLength", "Lehenga Length"),
      garmentField("dupattaLength", "Dupatta Length", { required: false }),
    ],
  ),
  ETHNIC_SHERWANI: template(
    "ETHNIC_SHERWANI",
    "Sherwani",
    "Chest, waist, shoulder and sherwani length with optional bottom measurements.",
    "BODY",
    [
      bodyField("chest", "Chest", { base: 94, step: 5 }),
      bodyField("waist", "Waist", { base: 80, step: 5 }),
      bodyField("hip", "Hip", { base: 96, step: 5 }),
      bodyField("shoulder", "Shoulder", { base: 44, step: 1.5 }),
      garmentField("sleeveLength", "Sleeve Length"),
      garmentField("sherwaniLength", "Sherwani Length"),
      bodyField("neck", "Neck", { required: false }),
      garmentField("bottomWaist", "Bottom Waist", { required: false }),
    ],
  ),
  ETHNIC_SET: template(
    "ETHNIC_SET",
    "Ethnic Set",
    "Top and bottom measurements for coordinated ethnic sets.",
    "BODY",
    [
      bodyField("bust", "Chest / Bust", { base: 88, step: 5 }),
      bodyField("waist", "Waist", { base: 70, step: 5 }),
      bodyField("hip", "Hip", { base: 92, step: 5 }),
      bodyField("shoulder", "Shoulder", { base: 40, step: 1.5 }),
      garmentField("sleeveLength", "Sleeve Length"),
      garmentField("topLength", "Top Length"),
      garmentField("bottomWaist", "Bottom Waist", { required: false }),
      garmentField("bottomLength", "Bottom Length", { required: false }),
    ],
  ),
  MEN_OUTERWEAR: template(
    "MEN_OUTERWEAR",
    "Men's Outerwear",
    "Chest, waist and jacket measurements for layers.",
    "BODY",
    [
      bodyField("chest", "Chest", { base: 96, step: 5 }),
      bodyField("waist", "Waist", { base: 82, step: 5 }),
      bodyField("shoulder", "Shoulder", { base: 44, step: 1.5 }),
      garmentField("sleeveLength", "Sleeve Length", { base: 62, step: 1 }),
      garmentField("jacketLength", "Jacket Length"),
      bodyField("neck", "Neck", { required: false }),
    ],
  ),
  MEN_FORMALWEAR: template(
    "MEN_FORMALWEAR",
    "Men's Suits & Blazers",
    "Jacket body measurements plus trouser waist and inseam.",
    "BODY",
    [
      bodyField("chest", "Chest", { base: 94, step: 5 }),
      bodyField("waist", "Waist", { base: 80, step: 5 }),
      bodyField("hip", "Hip", { base: 96, step: 5 }),
      bodyField("shoulder", "Shoulder", { base: 44, step: 1.5 }),
      garmentField("sleeveLength", "Sleeve Length", { base: 62, step: 1 }),
      garmentField("jacketLength", "Jacket Length", { base: 74, step: 2 }),
      bodyField("trouserWaist", "Trouser Waist", { required: false }),
      garmentField("inseam", "Inseam", { required: false }),
    ],
  ),
  MEN_INNERWEAR: template(
    "MEN_INNERWEAR",
    "Men's Innerwear",
    "Waist, hip and garment length for innerwear.",
    "BODY",
    [
      bodyField("waist", "Waist", { base: 74, step: 5 }),
      bodyField("hip", "Hip", { base: 92, step: 5 }),
      garmentField("garmentLength", "Garment Length", { required: false }),
      bodyField("thigh", "Thigh", { required: false }),
    ],
  ),
  MEN_SLEEPWEAR: template(
    "MEN_SLEEPWEAR",
    "Men's Sleepwear",
    "Relaxed chest, waist and length measurements for sleep sets.",
    "BODY",
    [
      bodyField("chest", "Chest", { base: 94, step: 5 }),
      bodyField("waist", "Waist", { base: 78, step: 5, required: false }),
      bodyField("hip", "Hip", { base: 96, step: 5, required: false }),
      garmentField("topLength", "Top Length"),
      garmentField("bottomLength", "Bottom Length", { required: false }),
      garmentField("inseam", "Inseam", { required: false }),
    ],
  ),
  MEN_ACTIVEWEAR: template(
    "MEN_ACTIVEWEAR",
    "Men's Activewear",
    "Chest, waist and hip with performance garment lengths.",
    "BODY",
    [
      bodyField("chest", "Chest", { base: 92, step: 5 }),
      bodyField("waist", "Waist", { base: 76, step: 5 }),
      bodyField("hip", "Hip", { base: 94, step: 5, required: false }),
      garmentField("topLength", "Top Length", { required: false }),
      garmentField("inseam", "Inseam", { required: false }),
    ],
  ),
  MEN_FOOTWEAR: template(
    "MEN_FOOTWEAR",
    "Men's Footwear",
    "Foot length and width with an optional insole measurement.",
    "BODY",
    [
      bodyField("footLength", "Foot Length", { base: 25, step: 0.7 }),
      bodyField("footWidth", "Foot Width", { base: 9.6, step: 0.35, required: false }),
      garmentField("insoleLength", "Insole Length", { base: 26, step: 0.7, required: false }),
    ],
  ),
  ACCESSORIES: template(
    "ACCESSORIES",
    "Belts & Wallets",
    "Choose Belt or Wallet for dedicated measurements.",
    "GARMENT",
    [
      garmentField("beltLength", "Belt Length"),
      garmentField("beltWidth", "Belt Width"),
      field("waistRange", "Waist Range", "BODY", { fieldType: "TEXT" }),
    ],
  ),
  BELTS: template(
    "BELTS",
    "Belts",
    "Belt length and width with the body waist range it fits.",
    "GARMENT",
    [
      garmentField("beltLength", "Belt Length"),
      garmentField("beltWidth", "Belt Width"),
      field("waistRange", "Fits Waist", "BODY", { fieldType: "TEXT" }),
    ],
  ),
  WALLETS: template(
    "WALLETS",
    "Wallets",
    "Closed wallet dimensions.",
    "PRODUCT_DIMENSIONS",
    [
      dimensionField("walletLength", "Length"),
      dimensionField("walletWidth", "Width"),
      dimensionField("walletHeight", "Thickness / Height"),
    ],
  ),
  WOMEN_TOPWEAR: template(
    "WOMEN_TOPWEAR",
    "Women's Topwear",
    "Bust, waist and shoulder body measurements with garment length.",
    "BODY",
    topwearFields(false),
  ),
  WOMEN_DRESS: template(
    "WOMEN_DRESS",
    "Dresses",
    "Bust, waist and hip body measurements with dress length and sleeve.",
    "BODY",
    [
      bodyField("bust", "Bust"),
      bodyField("waist", "Waist", { base: 64, step: 5 }),
      bodyField("hip", "Hip"),
      bodyField("shoulder", "Shoulder", { required: false }),
      garmentField("sleeveLength", "Sleeve Length", { required: false }),
      garmentField("garmentLength", "Dress Length", { base: 100, step: 2 }),
    ],
  ),
  WOMEN_ETHNIC: template(
    "WOMEN_ETHNIC",
    "Kurtas & Kurtis",
    "Bust, waist, hip and kurta length with optional bottom measurements.",
    "BODY",
    [
      bodyField("bust", "Bust"),
      bodyField("waist", "Waist", { base: 64, step: 5 }),
      bodyField("hip", "Hip"),
      bodyField("shoulder", "Shoulder", { base: 38, step: 1.5 }),
      garmentField("sleeveLength", "Sleeve Length"),
      garmentField("kurtaLength", "Kurta Length", { base: 100, step: 3 }),
      garmentField("bottomWaist", "Bottom Waist", { required: false }),
      garmentField("bottomLength", "Bottom Length", { required: false }),
    ],
  ),
  SAREE: template(
    "SAREE",
    "Sarees",
    "Saree dimensions and blouse body measurements.",
    "GARMENT",
    [
      garmentField("sareeLength", "Saree Length"),
      garmentField("sareeWidth", "Saree Width"),
      bodyField("blouseBust", "Blouse Bust"),
      bodyField("blouseWaist", "Blouse Waist"),
      garmentField("blouseSleeveLength", "Blouse Sleeve Length", { required: false }),
      garmentField("blouseLength", "Blouse Length", { required: false }),
    ],
  ),
  WOMEN_BOTTOMWEAR: template(
    "WOMEN_BOTTOMWEAR",
    "Women's Bottomwear",
    "Waist, hip and leg measurements for jeans and trousers.",
    "BODY",
    bottomwearFields(false),
  ),
  WOMEN_SHORTS: template(
    "WOMEN_SHORTS",
    "Women's Shorts",
    "Waist, hip, rise and inseam measurements for shorts.",
    "BODY",
    [
      bodyField("waist", "Waist", { base: 62, step: 5 }),
      bodyField("hip", "Hip"),
      garmentField("rise", "Rise"),
      garmentField("inseam", "Inseam", { base: 12, step: 1.5 }),
      garmentField("outseam", "Outseam", { base: 38, step: 1.5, required: false }),
      bodyField("thigh", "Thigh", { required: false }),
    ],
  ),
  WOMEN_SKIRT: template(
    "WOMEN_SKIRT",
    "Skirts",
    "Waist, hip, skirt length and hem width.",
    "BODY",
    [
      bodyField("waist", "Waist", { base: 62, step: 5 }),
      bodyField("hip", "Hip"),
      garmentField("skirtLength", "Skirt Length"),
      garmentField("hemWidth", "Hem Width", { required: false }),
    ],
  ),
  WOMEN_OUTERWEAR: template(
    "WOMEN_OUTERWEAR",
    "Women's Outerwear",
    "Bust, waist and jacket measurements for coats and jackets.",
    "BODY",
    [
      bodyField("bust", "Bust"),
      bodyField("waist", "Waist", { base: 64, step: 5 }),
      bodyField("shoulder", "Shoulder"),
      garmentField("sleeveLength", "Sleeve Length"),
      garmentField("jacketLength", "Jacket Length"),
    ],
  ),
  WOMEN_FORMALWEAR: template(
    "WOMEN_FORMALWEAR",
    "Women's Suits & Blazers",
    "Blazer body measurements plus trouser waist and inseam.",
    "BODY",
    [
      bodyField("bust", "Bust"),
      bodyField("waist", "Waist", { base: 64, step: 5 }),
      bodyField("hip", "Hip"),
      bodyField("shoulder", "Shoulder"),
      garmentField("sleeveLength", "Sleeve Length"),
      garmentField("jacketLength", "Jacket Length"),
      garmentField("trouserWaist", "Trouser Waist", { required: false }),
      garmentField("inseam", "Inseam", { required: false }),
    ],
  ),
  WOMEN_INNERWEAR: template(
    "WOMEN_INNERWEAR",
    "Women's Innerwear",
    "Choose Bra or Panty for dedicated measurements.",
    "BODY",
    [
      bodyField("underbust", "Underbust"),
      bodyField("bust", "Bust"),
      bodyField("waist", "Waist", { base: 64, step: 5, required: false }),
      bodyField("hip", "Hip", { required: false }),
    ],
  ),
  BRA: template(
    "BRA",
    "Bra",
    "Underbust, bust, band and cup measurements.",
    "BODY",
    [
      bodyField("underbust", "Underbust"),
      bodyField("bust", "Bust"),
      field("band", "Band", "BODY", { fieldType: "TEXT" }),
      field("cup", "Cup", "BODY", { fieldType: "TEXT" }),
    ],
  ),
  PANTY: template(
    "PANTY",
    "Panty / Briefs",
    "Waist and hip body measurements.",
    "BODY",
    [
      bodyField("waist", "Waist", { base: 62, step: 5 }),
      bodyField("hip", "Hip"),
    ],
  ),
  WOMEN_SLEEPWEAR: template(
    "WOMEN_SLEEPWEAR",
    "Women's Sleepwear",
    "Relaxed bust, waist and length measurements for sleep sets.",
    "BODY",
    [
      bodyField("bust", "Bust", { base: 84, step: 5 }),
      bodyField("waist", "Waist", { base: 66, step: 5, required: false }),
      bodyField("hip", "Hip", { base: 92, step: 5, required: false }),
      garmentField("topLength", "Top Length"),
      garmentField("bottomLength", "Bottom Length", { required: false }),
      garmentField("inseam", "Inseam", { required: false }),
    ],
  ),
  WOMEN_ACTIVEWEAR: template(
    "WOMEN_ACTIVEWEAR",
    "Women's Activewear",
    "Bust, waist and hip with performance garment lengths.",
    "BODY",
    [
      bodyField("bust", "Bust", { base: 82, step: 5 }),
      bodyField("waist", "Waist", { base: 64, step: 5 }),
      bodyField("hip", "Hip", { base: 90, step: 5, required: false }),
      garmentField("topLength", "Top Length", { required: false }),
      garmentField("inseam", "Inseam", { required: false }),
    ],
  ),
  WOMEN_FOOTWEAR: template(
    "WOMEN_FOOTWEAR",
    "Women's Footwear",
    "Foot length and width with an optional calf measurement.",
    "BODY",
    [
      bodyField("footLength", "Foot Length", { base: 22.5, step: 0.6 }),
      bodyField("footWidth", "Foot Width", { base: 8.6, step: 0.3, required: false }),
      bodyField("calf", "Calf Circumference", { required: false }),
    ],
  ),
  SPORTS_FOOTWEAR: template(
    "SPORTS_FOOTWEAR",
    "Sports Footwear",
    "Foot length, foot width and insole length for athletic shoes.",
    "BODY",
    [
      bodyField("footLength", "Foot Length", { base: 24, step: 0.65 }),
      bodyField("footWidth", "Foot Width", { base: 9.2, step: 0.35, required: false }),
      garmentField("insoleLength", "Insole Length", { base: 25.2, step: 0.65, required: false }),
    ],
  ),
  FURNITURE_DIMENSIONS: template(
    "FURNITURE_DIMENSIONS",
    "TV Units & Furniture",
    "Product width, height and depth. This is a dimensions guide, not a clothing size chart.",
    "PRODUCT_DIMENSIONS",
    [
      dimensionField("width", "Width"),
      dimensionField("height", "Height"),
      dimensionField("depth", "Depth"),
      field("weightCapacity", "Weight Capacity", "PRODUCT_DIMENSIONS", {
        fieldType: "TEXT",
        required: false,
      }),
    ],
  ),
};

const config = (
  categorySlug: string,
  displayName: string,
  templateKey: string,
  sizeSystems: string[],
  options: Partial<
    Pick<
      CategorySizeConfig,
      "subtypeOptions" | "defaultSizeSystem" | "supportsNestedSizes" | "notes"
    >
  > = {},
): CategorySizeConfig => ({
  categorySlug,
  displayName,
  templateKey,
  sizeSystems,
  defaultSizeSystem: options.defaultSizeSystem ?? sizeSystems[0],
  subtypeOptions: options.subtypeOptions,
  supportsNestedSizes: options.supportsNestedSizes ?? true,
  notes:
    options.notes ??
    "Use body measurements for fit and label garment measurements clearly. Confirm the brand's official chart before publishing.",
});

export const CATEGORY_SIZE_CONFIGS: Record<string, CategorySizeConfig> = {
  "t-shirts": config("t-shirts", "T-Shirts", "TOPWEAR", ["ALPHA", "NUMERIC"]),
  "mens-shirts": config("mens-shirts", "Mens-shirts", "MEN_TOPWEAR", ["ALPHA", "NUMERIC"]),
  "mens-jeans-and-trousers": config(
    "mens-jeans-and-trousers",
    "Mens-jeans & trousers",
    "MEN_BOTTOMWEAR",
    ["WAIST_NUMERIC", "NUMERIC"],
    { defaultSizeSystem: "WAIST_NUMERIC" },
  ),
  shorts: config("shorts", "Shorts", "BOTTOMWEAR", ["ALPHA", "NUMERIC"], {
    subtypeOptions: [
      { value: "MEN", label: "Men's shorts", templateKey: "MEN_BOTTOMWEAR" },
      { value: "WOMEN", label: "Women's shorts", templateKey: "WOMEN_SHORTS" },
    ],
    notes: "Shorts measurements depend on gender. Choose the matching fit before selecting a chart.",
  }),
  "ethnic-wear": config("ethnic-wear", "Ethnic Wear", "ETHNIC_WEAR", ["ALPHA", "NUMERIC"], {
    subtypeOptions: [
      { value: "KURTA", label: "Kurta / Kurta Pyjama", templateKey: "ETHNIC_KURTA" },
      { value: "LEHANGA", label: "Lehenga", templateKey: "ETHNIC_LEHANGA" },
      { value: "SHERWANI", label: "Sherwani", templateKey: "ETHNIC_SHERWANI" },
      { value: "ETHNIC_SET", label: "Ethnic Set", templateKey: "ETHNIC_SET" },
    ],
    notes: "Ethnic wear uses different measurements for kurtas, lehengas, sherwanis and sets. Select a subtype.",
  }),
  "mens-jackets-and-coats": config(
    "mens-jackets-and-coats",
    "Mens-jackets & coats",
    "MEN_OUTERWEAR",
    ["ALPHA", "NUMERIC"],
  ),
  "mens-sweaters-and-hoodies": config(
    "mens-sweaters-and-hoodies",
    "Mens-sweaters & hoodies",
    "MEN_OUTERWEAR",
    ["ALPHA"],
  ),
  "mens-suits-and-blazers": config(
    "mens-suits-and-blazers",
    "Mens-suits & blazers",
    "MEN_FORMALWEAR",
    ["ALPHA", "NUMERIC"],
  ),
  "mens-innerwear": config("mens-innerwear", "Mens-innerwear", "MEN_INNERWEAR", ["ALPHA", "NUMERIC"]),
  "mens-sleepwear": config("mens-sleepwear", "Mens-sleepwear", "MEN_SLEEPWEAR", ["ALPHA"]),
  "mens-activewear": config("mens-activewear", "Mens-activewear", "MEN_ACTIVEWEAR", ["ALPHA", "NUMERIC"]),
  "mens-shoes": config("mens-shoes", "Mens-shoes", "MEN_FOOTWEAR", ["FOOTWEAR_UK_EU_US"]),
  "mens-sandals-and-slippers": config(
    "mens-sandals-and-slippers",
    "Mens-sandals & slippers",
    "MEN_FOOTWEAR",
    ["FOOTWEAR_UK_EU_US"],
  ),
  "belts-and-wallets": config(
    "belts-and-wallets",
    "Belts & Wallets",
    "ACCESSORIES",
    ["ALPHA", "FREE_SIZE", "DIMENSION"],
    {
      subtypeOptions: [
        { value: "BELT", label: "Belts", templateKey: "BELTS" },
        { value: "WALLET", label: "Wallets", templateKey: "WALLETS" },
      ],
      notes: "Belts use waist and belt length; wallets use product dimensions.",
    },
  ),
  "tops-and-t-shirts": config("tops-and-t-shirts", "Tops & T-Shirts", "WOMEN_TOPWEAR", ["ALPHA"]),
  "womens-shirts": config("womens-shirts", "Womens-shirts", "WOMEN_TOPWEAR", ["ALPHA", "NUMERIC"]),
  dresses: config("dresses", "Dresses", "WOMEN_DRESS", ["ALPHA", "NUMERIC"]),
  "kurtas-and-kurtis": config("kurtas-and-kurtis", "Kurtas & Kurtis", "WOMEN_ETHNIC", ["ALPHA", "NUMERIC"]),
  sarees: config("sarees", "Sarees", "SAREE", ["FREE_SIZE", "STANDARD"], {
    notes: "Sarees are usually free size. Measure the saree length and width and use blouse body measurements for the blouse piece.",
  }),
  "ethnic-sets": config("ethnic-sets", "Ethnic Sets", "ETHNIC_SET", ["ALPHA", "NUMERIC"]),
  "womens-jeans-and-trousers": config(
    "womens-jeans-and-trousers",
    "Womens-jeans & trousers",
    "WOMEN_BOTTOMWEAR",
    ["WAIST_NUMERIC", "NUMERIC"],
    { defaultSizeSystem: "WAIST_NUMERIC" },
  ),
  "skirts-and-shorts": config(
    "skirts-and-shorts",
    "Skirts & Shorts",
    "WOMEN_BOTTOMWEAR",
    ["ALPHA", "NUMERIC"],
    {
      subtypeOptions: [
        { value: "SKIRT", label: "Skirts", templateKey: "WOMEN_SKIRT" },
        { value: "SHORTS", label: "Shorts", templateKey: "WOMEN_SHORTS" },
      ],
      notes: "Skirts and shorts have different columns. Choose the garment type before selecting a chart.",
    },
  ),
  "womens-jackets-and-coats": config(
    "womens-jackets-and-coats",
    "Womens-jackets & coats",
    "WOMEN_OUTERWEAR",
    ["ALPHA", "NUMERIC"],
  ),
  "womens-sweaters-and-hoodies": config(
    "womens-sweaters-and-hoodies",
    "Womens-sweaters & hoodies",
    "WOMEN_OUTERWEAR",
    ["ALPHA"],
  ),
  "womens-suits-and-blazers": config(
    "womens-suits-and-blazers",
    "Womens-suits & blazers",
    "WOMEN_FORMALWEAR",
    ["ALPHA", "NUMERIC"],
  ),
  "womens-innerwear": config(
    "womens-innerwear",
    "Womens-innerwear",
    "WOMEN_INNERWEAR",
    ["ALPHA", "BRA_BAND_CUP"],
    {
      subtypeOptions: [
        { value: "BRA", label: "Bra", templateKey: "BRA" },
        { value: "PANTY", label: "Panty / Briefs", templateKey: "PANTY" },
      ],
      notes: "Bra sizing uses band and cup; panties use alpha or numeric waist/hip sizing.",
    },
  ),
  "womens-sleepwear": config("womens-sleepwear", "Womens-sleepwear", "WOMEN_SLEEPWEAR", ["ALPHA"]),
  "womens-activewear": config(
    "womens-activewear",
    "Womens-activewear",
    "WOMEN_ACTIVEWEAR",
    ["ALPHA", "NUMERIC"],
  ),
  "womens-shoes": config(
    "womens-shoes",
    "Womens-shoes",
    "WOMEN_FOOTWEAR",
    ["FOOTWEAR_UK_EU_US"],
  ),
  "womens-sandals-and-slippers": config(
    "womens-sandals-and-slippers",
    "Womens-sandals & slippers",
    "WOMEN_FOOTWEAR",
    ["FOOTWEAR_UK_EU_US"],
  ),
  "tv-units": config("tv-units", "TV Units", "FURNITURE_DIMENSIONS", ["DIMENSION"], {
    supportsNestedSizes: false,
    notes: "TV units use product dimensions. This guide is not a clothing size chart and does not enable nested size variation.",
  }),
  "sports-footwear": config(
    "sports-footwear",
    "Sports Footwear",
    "SPORTS_FOOTWEAR",
    ["FOOTWEAR_UK_EU_US"],
  ),
};

export const POPULAR_BRANDS = [
  "Nike",
  "Adidas",
  "Puma",
  "Reebok",
  "Under Armour",
  "New Balance",
  "ASICS",
  "Skechers",
  "Levi's",
  "Zara",
  "H&M",
  "Uniqlo",
  "Ralph Lauren",
  "Tommy Hilfiger",
  "Calvin Klein",
  "Gucci",
  "Louis Vuitton",
  "Chanel",
  "Dior",
  "Prada",
  "Burberry",
  "Van Heusen",
  "Allen Solly",
  "Peter England",
  "Raymond",
  "Bata",
  "Woodland",
  "FabIndia",
  "Manyavar",
  "Libas",
  "Biba",
  "Aurelia",
  "Jockey",
  "IKEA",
  "Urban Ladder",
  "Wakefit",
  "Nilkamal",
  "Godrej Interio",
  "Decathlon",
];

export const normalizeCategorySlug = (value: string | null | undefined) =>
  (value ?? "").trim().toLowerCase();

export const getCategorySizeConfig = (slug: string | null | undefined) =>
  CATEGORY_SIZE_CONFIGS[normalizeCategorySlug(slug)] ?? null;

export const getSizeSystem = (key: string | null | undefined) =>
  SIZE_SYSTEMS.find((system) => system.key === key) ?? null;

export const getTemplateForConfig = (
  configEntry: CategorySizeConfig,
  subtype?: string | null,
) => {
  const normalizedSubtype = subtype?.trim().toUpperCase() || "";
  const option = configEntry.subtypeOptions?.find(
    (candidate) => candidate.value === normalizedSubtype,
  );
  return SIZE_TEMPLATES[option?.templateKey ?? configEntry.templateKey] ?? null;
};

export const serializeTemplate = (definition: SizeTemplateDefinition) => ({
  key: definition.key,
  label: definition.label,
  description: definition.description,
  basis: definition.basis,
  defaultUnit: definition.defaultUnit,
  fields: definition.fields.map((entry) => ({
    key: entry.key,
    label: entry.label,
    unit: entry.unit,
    basis: entry.basis,
    fieldType: entry.fieldType,
    required: entry.required,
    helpText: entry.helpText,
    sortOrder: entry.sortOrder,
  })),
});

export const defaultLabelsForSystem = (
  sizeSystem: string,
  templateKey = "",
): string[] => {
  const men = templateKey.startsWith("MEN_");
  switch (sizeSystem) {
    case "ALPHA":
      return men
        ? ["S", "M", "L", "XL", "XXL", "3XL"]
        : ["XS", "S", "M", "L", "XL", "XXL"];
    case "NUMERIC":
      return men || templateKey === "TOPWEAR"
        ? ["36", "38", "40", "42", "44"]
        : ["6", "8", "10", "12", "14"];
    case "APPAREL_NUMERIC":
      return ["28", "30", "32", "34", "36"];
    case "WAIST_NUMERIC":
      return ["28", "30", "32", "34", "36", "38"];
    case "FOOTWEAR_UK_EU_US":
      return men
        ? [
            "UK 6 / EU 40 / US 7",
            "UK 7 / EU 41 / US 8",
            "UK 8 / EU 42 / US 9",
            "UK 9 / EU 43 / US 10",
            "UK 10 / EU 44 / US 11",
            "UK 11 / EU 45 / US 12",
          ]
        : [
            "UK 3 / EU 36 / US 5",
            "UK 4 / EU 37 / US 6",
            "UK 5 / EU 38 / US 7",
            "UK 6 / EU 39 / US 8",
            "UK 7 / EU 40 / US 9",
            "UK 8 / EU 41 / US 10",
          ];
    case "BRA_BAND_CUP":
      return ["32B", "34B", "36B", "38B", "40B"];
    case "FREE_SIZE":
      return ["Free Size"];
    case "STANDARD":
      return ["Standard"];
    case "DIMENSION":
      return ["Standard"];
    case "CUSTOM":
      return ["S", "M", "L"];
    default:
      return ["S", "M", "L"];
  }
};

const roundMeasurement = (value: number) =>
  Number.isFinite(value) ? Math.round(value * 10) / 10 : 0;

export const buildDefaultRows = (
  definition: SizeTemplateDefinition,
  labels: string[],
  sizeSystem: string,
): Array<{ label: string; values: Record<string, string>; isFreeSize: boolean }> =>
  labels.map((label, index) => {
    const values: Record<string, string> = {};
    for (const entry of definition.fields) {
      if (entry.fieldType === "TEXT") {
        if (entry.key === "band") {
          const match = label.match(/^(\d+)/);
          values[entry.key] = match?.[1] ?? entry.defaultText ?? "";
        } else if (entry.key === "cup") {
          const match = label.match(/([A-Z]+)$/i);
          values[entry.key] = match?.[1]?.toUpperCase() ?? entry.defaultText ?? "";
        } else {
          values[entry.key] = entry.defaultText ?? "";
        }
        continue;
      }
      if (sizeSystem === "FREE_SIZE" || sizeSystem === "STANDARD") {
        values[entry.key] = String(roundMeasurement(entry.base ?? 0));
        continue;
      }
      const base = entry.base ?? 0;
      const step = entry.step ?? 0;
      values[entry.key] = String(roundMeasurement(base + step * index));
    }
    return {
      label,
      values,
      isFreeSize:
        sizeSystem === "FREE_SIZE" ||
        /free\s*size|one\s*size/i.test(label),
    };
  });
