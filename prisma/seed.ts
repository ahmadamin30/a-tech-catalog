import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Eminönü Tech Wholesale database...");

  // 1. Seed default StoreSettings
  const adminPasswordHash = await bcrypt.hash("admin123", 10);

  await prisma.storeSettings.upsert({
    where: { id: "default" },
    update: {
      storeName: "Eminönü Tech Wholesale",
      whatsappNumber: "905320001453",
      currencySymbol: "₺",
    },
    create: {
      id: "default",
      storeName: "Eminönü Tech Wholesale",
      whatsappNumber: "905320001453",
      currencySymbol: "₺",
      adminPasswordHash,
    },
  });

  // 2. Seed 8 Categories (TR primary, AR secondary, EN tertiary)
  const categoryDefinitions = [
    {
      slug: "cases",
      nameTr: "Kılıflar",
      nameAr: "كفرات",
      nameEn: "Cases",
      icon: "Shield",
      sortOrder: 1,
    },
    {
      slug: "screen-protectors",
      nameTr: "Ekran Koruyucular",
      nameAr: "لزقات حماية",
      nameEn: "Screen Protectors",
      icon: "Smartphone",
      sortOrder: 2,
    },
    {
      slug: "chargers-adapters",
      nameTr: "Şarj Aletleri",
      nameAr: "شواحن",
      nameEn: "Chargers & Adapters",
      icon: "Zap",
      sortOrder: 3,
    },
    {
      slug: "cables",
      nameTr: "Kablolar",
      nameAr: "كابلات",
      nameEn: "Cables",
      icon: "Cable",
      sortOrder: 4,
    },
    {
      slug: "earphones-audio",
      nameTr: "Kulaklıklar",
      nameAr: "سماعات",
      nameEn: "Earphones & Audio",
      icon: "Headphones",
      sortOrder: 5,
    },
    {
      slug: "stands-holders",
      nameTr: "Standlar",
      nameAr: "ستاندات",
      nameEn: "Stands & Holders",
      icon: "MonitorSmartphone",
      sortOrder: 6,
    },
    {
      slug: "spare-screens",
      nameTr: "Yedek Ekranlar",
      nameAr: "شاشات",
      nameEn: "Spare Screens",
      icon: "Layers",
      sortOrder: 7,
    },
    {
      slug: "batteries",
      nameTr: "Bataryalar",
      nameAr: "بطاريات",
      nameEn: "Batteries",
      icon: "BatteryCharging",
      sortOrder: 8,
    },
  ];

  const categoriesBySlug: Record<string, string> = {};

  for (const cat of categoryDefinitions) {
    const record = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {
        nameTr: cat.nameTr,
        nameAr: cat.nameAr,
        nameEn: cat.nameEn,
        icon: cat.icon,
        sortOrder: cat.sortOrder,
      },
      create: cat,
    });
    categoriesBySlug[cat.slug] = record.id;
  }

  // 3. Seed 12 Realistic Products across all 8 Categories
  const products = [
    {
      sku: "ETW-CS-15PM",
      categorySlug: "cases",
      nameTr: "MagSafe Şeffaf Darbe Emici Kılıf",
      nameAr: "كفر ماج سيف شفاف مقاوم للصدمات",
      nameEn: "MagSafe Clear Shockproof Case",
      descriptionTr:
        "Sararmaya dayanıklı polikarbonat arka yüzey, güçlü N52 MagSafe mıknatıs halkası ve yükseltilmiş kamera çerçevesi.",
      descriptionAr:
        "خلفية بولي كربونات مقاومة للاصفرار مع مغناطيس N52 قوي وإطار مرتفع لحماية الكاميرا.",
      descriptionEn:
        "Anti-yellowing polycarbonate backplate with strong N52 MagSafe magnet ring and raised camera bezel.",
      compatibleModels: "iPhone 15 Pro Max, iPhone 15 Pro, iPhone 15",
      imageUrl: "/images/products/cases.svg",
      retailPrice: 240,
      wholesalePrice: 135,
      minWholesaleQty: 10,
      inStock: true,
      featured: true,
    },
    {
      sku: "ETW-CS-S24U",
      categorySlug: "cases",
      nameTr: "Karbon Dokulu MagSafe Zırh Kılıf",
      nameAr: "كفر مدرع بنقشة الكربون مع ماج سيف",
      nameEn: "Carbon Texture MagSafe Armor Case",
      descriptionTr:
        "Kaymaz karbon fiber doku, köşe hava yastığı koruması ve manyetik araç tutucu uyumluluğu.",
      descriptionAr:
        "ملمس ألياف كربونية مانع للانزلاق مع حماية زوايا ضد السقوط وتوافق كامل مع الحوامل المغناطيسية.",
      descriptionEn:
        "Anti-slip carbon texture, corner air-cushion drop protection, and magnetic car mount compatibility.",
      compatibleModels: "Samsung Galaxy S24 Ultra, Samsung Galaxy S23 Ultra",
      imageUrl: "/images/products/cases.svg",
      retailPrice: 290,
      wholesalePrice: 165,
      minWholesaleQty: 10,
      inStock: true,
      featured: false,
    },
    {
      sku: "ETW-SP-9D",
      categorySlug: "screen-protectors",
      nameTr: "9D Tam Kaplayan Hayalet (Privacy) Cam",
      nameAr: "لزقة حماية 9D خصوصية (شبح) تغطية كاملة",
      nameEn: "9D Full-Cover Anti-Spy Privacy Glass",
      descriptionTr:
        "28° yan açıdan ekranı gizleyen sertleştirilmiş 9H temperli cam, parmak izi tutmayan oleofobik kaplama.",
      descriptionAr:
        "زجاج مقسى 9H يحجب الرؤية الجانبية بزاوية 28 درجة مع طبقة مقاومة لبصمات الأصابع.",
      descriptionEn:
        "9H tempered glass with 28-degree side-angle privacy filter and anti-fingerprint oleophobic coating.",
      compatibleModels: "iPhone 15 Pro, iPhone 15, iPhone 14 Pro, iPhone 13",
      imageUrl: "/images/products/screen-protectors.svg",
      retailPrice: 160,
      wholesalePrice: 65,
      minWholesaleQty: 20,
      inStock: true,
      featured: true,
    },
    {
      sku: "ETW-SP-UV",
      categorySlug: "screen-protectors",
      nameTr: "UV Kavisli Temperli Ekran Koruyucu Kit",
      nameAr: "طقم لزقة زجاجية منحنية بتقنية UV",
      nameEn: "UV Curved Tempered Glass Protector Kit",
      descriptionTr:
        "Kavisli ekranlar için tam yapışma sağlayan UV ışık ve sıvı yapıştırıcı dahil servis kalitesi koruyucu.",
      descriptionAr:
        "حماية احترافية للشاشات المنحنية مع ضوء UV ولاصق سائل لثبات كامل ودعم بصمة الشاشة.",
      descriptionEn:
        "Edge-to-edge liquid adhesive UV tempered glass kit supporting ultrasonic fingerprint sensors.",
      compatibleModels: "Samsung Galaxy S24 Ultra, Xiaomi 14 Pro, Honor Magic6 Pro",
      imageUrl: "/images/products/screen-protectors.svg",
      retailPrice: 220,
      wholesalePrice: 95,
      minWholesaleQty: 10,
      inStock: true,
      featured: false,
    },
    {
      sku: "ETW-CH-65W",
      categorySlug: "chargers-adapters",
      nameTr: "65W GaN PD Çift Çıkışlı Hızlı Şarj Adaptörü",
      nameAr: "شاحن GaN سريع 65 واط بمنفذين PD",
      nameEn: "65W GaN Dual-Port PD Fast Charger",
      descriptionTr:
        "Kompakt GaN teknolojisi, USB-C + USB-A eşzamanlı hızlı şarj, akım ve ısı koruma devresi.",
      descriptionAr:
        "تقنية GaN مدمجة لشحن سريع متزامن عبر USB-C و USB-A مع حماية ذكية من الحرارة والتيار الزائد.",
      descriptionEn:
        "Compact GaN architecture with simultaneous USB-C PD + USB-A fast charging and multi-layer surge protection.",
      compatibleModels: "iPhone 15 Serisi, Samsung S24 Serisi, MacBook Air, iPad Pro",
      imageUrl: "/images/products/chargers.svg",
      retailPrice: 790,
      wholesalePrice: 480,
      minWholesaleQty: 5,
      inStock: true,
      featured: true,
    },
    {
      sku: "ETW-CH-20W",
      categorySlug: "chargers-adapters",
      nameTr: "20W USB-C PD Hızlı Şarj Başlığı",
      nameAr: "رأس شاحن سريع USB-C PD بقوة 20 واط",
      nameEn: "20W USB-C PD Fast Wall Adapter",
      descriptionTr:
        "30 dakikada %50'ye kadar hızlı şarj desteği, Avrupa (TR) priz uyumlu yüksek kalite adaptör.",
      descriptionAr:
        "يدعم الشحن السريع حتى 50% خلال 30 دقيقة بتصميم مطابق للمقابس الأوروبية والتركية.",
      descriptionEn:
        "Up to 50% charge in 30 minutes with EU/TR plug specification and stable voltage regulation.",
      compatibleModels: "iPhone 15, iPhone 14, iPhone 13, iPhone 12, iPad",
      imageUrl: "/images/products/chargers.svg",
      retailPrice: 340,
      wholesalePrice: 185,
      minWholesaleQty: 10,
      inStock: true,
      featured: false,
    },
    {
      sku: "ETW-CB-100W",
      categorySlug: "cables",
      nameTr: "100W Örgülü Type-C to Type-C Dijital Ekranlı Kablo (1.5m)",
      nameAr: "كابل مجدول Type-C إلى Type-C بقوة 100 واط مع شاشة رقمية (1.5م)",
      nameEn: "100W Braided USB-C LED Display Cable (1.5m)",
      descriptionTr:
        "Anlık Watt gücünü gösteren LED ekran, E-Marker çip ve kopmaya dirençli naylon örgü gövde.",
      descriptionAr:
        "شاشة LED لعرض قوة الشحن بالواط لحظياً مع شريحة E-Marker وغلاف نايلون مجدول مقاوم للقطع.",
      descriptionEn:
        "Real-time wattage LED readout, E-Marker smart chip, and reinforced braided nylon jacket.",
      compatibleModels: "iPhone 15 Pro Max, Samsung S24 Ultra, Xiaomi 14, MacBook",
      imageUrl: "/images/products/cables.svg",
      retailPrice: 260,
      wholesalePrice: 130,
      minWholesaleQty: 10,
      inStock: true,
      featured: true,
    },
    {
      sku: "ETW-AU-ANC",
      categorySlug: "earphones-audio",
      nameTr: "Pro ANC Kablosuz Bluetooth Kulaklık (Şeffaf Mod)",
      nameAr: "سماعة بلوتوث لاسلكية Pro مع عزل ضوضاء ANC",
      nameEn: "Pro ANC Wireless Bluetooth Earbuds",
      descriptionTr:
        "Aktif gürültü engelleme, Type-C şarj kutusu, düşük gecikme ve 24 saate kadar toplam kullanım süresi.",
      descriptionAr:
        "عزل ضوضاء نشط مع علبة شحن Type-C وزمن استجابة منخفض وبطارية تدوم حتى 24 ساعة.",
      descriptionEn:
        "Active noise cancellation, USB-C charging case, low-latency mode, and up to 24h total battery life.",
      compatibleModels: "iOS, Android, Windows, macOS Tüm Bluetooth Cihazlar",
      imageUrl: "/images/products/audio.svg",
      retailPrice: 1150,
      wholesalePrice: 690,
      minWholesaleQty: 5,
      inStock: true,
      featured: true,
    },
    {
      sku: "ETW-ST-MAG",
      categorySlug: "stands-holders",
      nameTr: "360° Alüminyum Katlanabilir Masaüstü & MagSafe Stand",
      nameAr: "ستاند ألمنيوم قابل للطي بدوران 360° مع ماج سيف",
      nameEn: "360° Foldable Aluminum Desk & MagSafe Stand",
      descriptionTr:
        "CNC işlenmiş anodize alüminyum gövde, kaymaz silikon taban ve çift eksenli açı ayarı.",
      descriptionAr:
        "هيكل ألمنيوم مؤكسد بتقنية CNC مع قاعدة سيليكون مانعة للانزلاق ومفصل مزدوج الزوايا.",
      descriptionEn:
        "CNC-machined anodized aluminum chassis with anti-slip silicone base and dual-axis hinge adjustment.",
      compatibleModels: "iPhone 12-15 Serisi, Samsung Galaxy, iPad Mini, Tüm Telefonlar",
      imageUrl: "/images/products/stands.svg",
      retailPrice: 450,
      wholesalePrice: 250,
      minWholesaleQty: 5,
      inStock: true,
      featured: false,
    },
    {
      sku: "ETW-SC-14P",
      categorySlug: "spare-screens",
      nameTr: "iPhone 14 Pro Soft OLED Yedek Ekran (120Hz)",
      nameAr: "شاشة آيفون 14 برو Soft OLED أصلية بديلة (120 هرتز)",
      nameEn: "iPhone 14 Pro Soft OLED Replacement Display (120Hz)",
      descriptionTr:
        "True Tone programlanabilir, yüksek parlaklık ve ince çerçeveli teknik servis sınıfı Soft OLED panel.",
      descriptionAr:
        "لوحة Soft OLED مخصصة لمراكز الصيانة تدعم برمجة True Tone وسطوع عالٍ وحواف نحيفة.",
      descriptionEn:
        "Repair-grade Soft OLED assembly with True Tone programmability, high brightness, and slim bezels.",
      compatibleModels: "iPhone 14 Pro (A2890, A2650, A2889)",
      imageUrl: "/images/products/screens.svg",
      retailPrice: 4250,
      wholesalePrice: 3150,
      minWholesaleQty: 5,
      inStock: true,
      featured: true,
    },
    {
      sku: "ETW-SC-A54",
      categorySlug: "spare-screens",
      nameTr: "Samsung Galaxy A54 5G Çıtalı AMOLED Yedek Ekran",
      nameAr: "شاشة سامسونج Galaxy A54 5G أموليد مع الإطار",
      nameEn: "Samsung Galaxy A54 5G AMOLED Screen with Frame",
      descriptionTr:
        "Orijinal çıtalı montaj kolaylığı, yüksek renk doğruluğu ve ekrandan parmak izi okuma desteği.",
      descriptionAr:
        "شاشة أموليد كاملة مع الإطار لسهولة التركيب ودقة ألوان عالية ودعم كامل لبصمة الشاشة.",
      descriptionEn:
        "Pre-mounted framed AMOLED display assembly with accurate color reproduction and optical fingerprint support.",
      compatibleModels: "Samsung Galaxy A54 5G (SM-A546E, SM-A546B)",
      imageUrl: "/images/products/screens.svg",
      retailPrice: 2850,
      wholesalePrice: 2150,
      minWholesaleQty: 5,
      inStock: true,
      featured: false,
    },
    {
      sku: "ETW-BT-13",
      categorySlug: "batteries",
      nameTr: "iPhone 13 Sıfır Döngü Yüksek Kapasiteli Batarya (3240 mAh)",
      nameAr: "بطارية آيفون 13 أصلية صفر دورات شحن (3240 مللي أمبير)",
      nameEn: "iPhone 13 Zero-Cycle High-Capacity Battery (3240 mAh)",
      descriptionTr:
        "TI kontrol çipli, aşırı ısınma korumalı, montaj bantlı sıfır döngü servis bataryası.",
      descriptionAr:
        "بطارية صيانة صفر دورات شحن بشريحة TI وحماية من الحرارة الزائدة مرفقة بلاصق التركيب.",
      descriptionEn:
        "Zero-cycle service battery featuring TI controller IC, thermal protection, and adhesive pull tabs.",
      compatibleModels: "iPhone 13 (A2633, A2482, A2631)",
      imageUrl: "/images/products/batteries.svg",
      retailPrice: 890,
      wholesalePrice: 540,
      minWholesaleQty: 10,
      inStock: true,
      featured: false,
    },
  ];

  for (const item of products) {
    const { categorySlug, ...productData } = item;
    const categoryId = categoriesBySlug[categorySlug];

    await prisma.product.upsert({
      where: { sku: productData.sku },
      update: {
        ...productData,
        categoryId,
      },
      create: {
        ...productData,
        categoryId,
      },
    });
  }

  console.log(
    `Seed completed: 1 StoreSettings, ${categoryDefinitions.length} categories, ${products.length} products.`
  );
}

main()
  .catch((error) => {
    console.error("Failed to seed database:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
