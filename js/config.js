/* =====================================================================
   A S Geosolutions — site configuration
   ---------------------------------------------------------------------
   Project URL is pre-filled from your Supabase project reference.
   The ONLY thing left to paste is your "anon public" key below
   (Dashboard > Project Settings > API > "anon public"). That key is
   safe to ship in a static site — data is protected by Row Level
   Security. Do NOT put your database password / service-role key here.
   Then run supabase/schema.sql in the Supabase SQL editor and create
   your admin user under Authentication > Users.
   ===================================================================== */
window.ASG_CONFIG = {
  supabaseUrl: "https://xhnvybmvlbvfggljvixx.supabase.co",
  supabaseAnonKey: "sb_publishable_NNGfKcYKfUH9A687kYmBJQ_Z08c_9us",
  storageBucket: "products",

  // Company details shown across the site
  company: {
    name: "A S Geosolutions",
    tagline: "Importer & dealer · Kolkata",
    phone1Label: "89108 88750",
    phone1: "+918910888750",
    phone2Label: "98369 32202",
    phone2: "+919836932202",
    email: "asgeosolutions@gmail.com",
    address: "Balaji Market, 1st Floor, 8, Old China Bazar Street, Kolkata 700001",
    gstin: "19ABPFA8539E1Z0",
    partners: [
      { name: "Jayanta De", role: "Partner", phone: "+918910888750", label: "89108 88750" },
      { name: "Shreyashi Biswas", role: "Partner", phone: "+919836932202", label: "98369 32202" }
    ],
    brands: ["Geostrong", "Sokkia", "Bosch", "Stanley", "CSTech", "Langry", "Garmin", "Prexiso"]
  },

  nav: [
    { label: "Home", href: "index.html", key: "home" },
    { label: "About Us", href: "about.html", key: "about" },
    { label: "Products", href: "products.html", key: "products" },
    { label: "Services & Support", href: "services.html", key: "services" },
    { label: "Contact Us", href: "contact.html", key: "contact" },
    { label: "Request a Quote", href: "quote.html", key: "quote", cta: true }
  ],

  // Fallback categories shown on Home/Products if Supabase is not yet wired up.
  // (Matches supabase/schema.sql seed data.)
  fallbackCategories: [
    { name: "Levels & Theodolites", slug: "levels-theodolites", icon_path: "M12 2v4M12 18v4M2 12h4M18 12h4M12 8a4 4 0 100 8 4 4 0 000-8z" },
    { name: "GPS Handheld", slug: "gps-handheld", icon_path: "M12 21s-7-6-7-11a7 7 0 0114 0c0 5-7 11-7 11zM12 7a3 3 0 100 6 3 3 0 000-6z" },
    { name: "Prisms & Miniprisms", slug: "prisms-miniprisms", icon_path: "M12 3l8 4.5v9L12 21l-8-4.5v-9z" },
    { name: "Reflectors", slug: "reflectors", icon_path: "M12 2a10 10 0 100 20 10 10 0 000-20z" },
    { name: "Poles & Bipods", slug: "poles-bipods", icon_path: "M12 2v20M8 6h8M8 12h8" },
    { name: "Tripods", slug: "tripods", icon_path: "M12 3v6M12 9L5 21M12 9v12M12 9l7 12" },
    { name: "Levelling Staffs", slug: "levelling-staffs", icon_path: "M8 2h8v20H8zM8 6h4M8 10h3M8 14h4M8 18h3" },
    { name: "Batteries & Chargers", slug: "batteries-chargers", icon_path: "M3 7h14v10H3zM17 10h3v4h-3" },
    { name: "Laser Distance Meters", slug: "laser-distance-meters", icon_path: "M2 9h13v6H2zM18 12h4M17 8l3-3M17 16l3 3" },
    { name: "Test Hammer", slug: "test-hammer", icon_path: "M4 20l9-9M11 5l4-3 5 5-3 4-6-6z" },
    { name: "Accessories", slug: "accessories", icon_path: "M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4" }
  ],

  // Fallback products shown before Supabase is connected (sample of the seeded
  // catalogue). Once schema.sql is run, real data replaces these automatically.
  fallbackProducts: [
    { id: 1, name: "Sokkia B40A", category: "Levels & Theodolites", sub_category: "Automatic Level", brand: "Sokkia", description: "Compact automatic (dumpy) level with 24x magnification, ideal for general construction levelling.", image_url: "", images: [] },
    { id: 2, name: "Bosch GOL32D", category: "Levels & Theodolites", sub_category: "Automatic Level", brand: "Bosch", description: "High-precision automatic level with 32x magnification for accurate levelling on site.", image_url: "", images: [] },
    { id: 3, name: "Leica NA324", category: "Levels & Theodolites", sub_category: "Automatic Level", brand: "Leica", description: "Rugged automatic level with 24x magnification and reliable compensator for everyday survey work.", image_url: "", images: [] },
    { id: 4, name: "Garmin eTrex 32x", category: "GPS Handheld", sub_category: "Garmin", brand: "Garmin", description: "Premium handheld GPS with barometric altimeter, electronic compass and expanded memory.", image_url: "", images: [] },
    { id: 5, name: "SP30 — For Sokkia", category: "Prisms & Miniprisms", sub_category: "Circular Prism", brand: "Sokkia", description: "Standard circular survey prism (30 mm) fitted for Sokkia instruments.", image_url: "", images: [] },
    { id: 6, name: "2.15 m Telescopic Pole", category: "Poles & Bipods", sub_category: "Pole for Prisms", brand: "ASG", description: "Telescopic prism pole extending to 2.15 m with graduated markings.", image_url: "", images: [] },
    { id: 7, name: "Stanley 100 m Laser Distance Meter", category: "Laser Distance Meters", sub_category: "Stanley", brand: "Stanley", description: "Stanley laser distance meter with 100 m range for long-distance checks.", image_url: "", images: [] },
    { id: 8, name: "Digital Test Hammer — Langry", category: "Test Hammer", sub_category: "Concrete Test", brand: "Langry", description: "Digital concrete test hammer by Langry with electronic readout and data storage.", image_url: "", images: [] }
  ]
};

window.ASG_READY = function () {
  var c = window.ASG_CONFIG;
  return c.supabaseUrl && c.supabaseUrl.indexOf("YOUR-PROJECT") === -1 &&
    c.supabaseAnonKey && c.supabaseAnonKey.indexOf("YOUR-SUPABASE") === -1;
};
