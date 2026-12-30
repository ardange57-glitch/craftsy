import type {
  Category,
  CreatorDetail,
  PackageTier,
  PackageView,
  ReviewView,
  ServiceCardView,
  ServiceDetailView,
} from "../types";

type DemoPackageSeed = Omit<PackageView, "id">;

type DemoServiceSeed = {
  id: string;
  creatorId: string;
  categorySlug: string;
  title: string;
  description: string;
  tags: string[];
  thumbnailUrl: string;
  galleryUrls: string[];
  isFeatured?: boolean;
  isBestSeller?: boolean;
  isPopular?: boolean;
  packages: Record<PackageTier, DemoPackageSeed>;
};

type DemoCreatorSeed = {
  id: string;
  userId: string;
  displayName: string;
  avatarUrl: string;
  headline: string;
  bio: string;
  city: string;
  skills: string[];
  joinedAt: string;
  completedOrders: number;
  portfolio: { id: string; title: string; description: string; mediaUrl: string }[];
};

const categorySeeds: Omit<Category, "serviceCount" | "isDemo">[] = [
  {
    id: "cat-video-editing",
    slug: "video-editing",
    name: "Video Editing",
    description: "Long-form YouTube videos, podcasts and brand films, edited end to end.",
    icon: "Film",
    sortOrder: 1,
  },
  {
    id: "cat-reels-shorts",
    slug: "reels-shorts",
    name: "Reels & Shorts",
    description: "Vertical edits, motion graphics and ad creatives built to stop the scroll.",
    icon: "Clapperboard",
    sortOrder: 2,
  },
  {
    id: "cat-graphic-design",
    slug: "graphic-design",
    name: "Graphic Design",
    description: "Brand identities, posters and print-ready marketing collateral.",
    icon: "Palette",
    sortOrder: 3,
  },
  {
    id: "cat-youtube-thumbnails",
    slug: "youtube-thumbnails",
    name: "YouTube Thumbnails",
    description: "High-contrast thumbnails designed to win the click on YouTube.",
    icon: "MonitorPlay",
    sortOrder: 4,
  },
  {
    id: "cat-photo-editing",
    slug: "photo-editing",
    name: "Photo Editing",
    description: "Retouching, colour grading and clean-ups for product and people.",
    icon: "Image",
    sortOrder: 5,
  },
  {
    id: "cat-logo-design",
    slug: "logo-design",
    name: "Logo Design",
    description: "Distinctive, timeless logo marks with complete brand files.",
    icon: "PenTool",
    sortOrder: 6,
  },
  {
    id: "cat-social-media-design",
    slug: "social-media-design",
    name: "Social Media Design",
    description: "Post packs, carousels and story templates for a consistent feed.",
    icon: "Share2",
    sortOrder: 7,
  },
];

const creatorSeeds: DemoCreatorSeed[] = [
  {
    id: "cr-ananya",
    userId: "demo-user-ananya",
    displayName: "Ananya Sharma",
    avatarUrl: "/images/avatars/ananya-sharma.png",
    headline: "Video Editor · Reels & YouTube",
    bio: "I have spent five years cutting short-form and long-form video for D2C brands and creators across India. I obsess over pacing, sound design and hooks that hold attention past the first three seconds.\n\nMy workflow is simple: you share raw footage and a reference, I send a first cut with timecodes, and we refine together. Every delivery comes with platform-ready exports for Instagram, YouTube and LinkedIn.",
    city: "Mumbai",
    skills: ["Premiere Pro", "After Effects", "Reels Editing", "Colour Grading"],
    joinedAt: "2023-04-12T00:00:00.000Z",
    completedOrders: 142,
    portfolio: [
      {
        id: "pf-ananya-1",
        title: "Monsoon street-style reel",
        description: "30-second fashion reel with kinetic captions and sound design.",
        mediaUrl: "/images/services/reel-editing.png",
      },
      {
        id: "pf-ananya-2",
        title: "Travel vlog — 22 minute cut",
        description: "Long-form YouTube edit with b-roll library and chapters.",
        mediaUrl: "/images/services/youtube-editing.png",
      },
      {
        id: "pf-ananya-3",
        title: "Gym brand launch short",
        description: "High-energy launch reel with beat-synced transitions.",
        mediaUrl: "/images/services/motion-shorts.png",
      },
    ],
  },
  {
    id: "cr-rohan",
    userId: "demo-user-rohan",
    displayName: "Rohan Mehta",
    avatarUrl: "/images/avatars/rohan-mehta.png",
    headline: "Graphic & Brand Designer",
    bio: "I design brand systems that feel confident on a poster and still work as a 40-pixel app icon. Over the last six years I have helped cafés, D2C labels and SaaS startups find a visual voice they can actually use every day.\n\nEvery project starts with a short discovery call (or a detailed brief, if you prefer async) and ends with editable source files, print-ready exports and a clear handover.",
    city: "Bengaluru",
    skills: ["Brand Identity", "Illustrator", "Packaging", "Poster Design"],
    joinedAt: "2023-08-02T00:00:00.000Z",
    completedOrders: 96,
    portfolio: [
      {
        id: "pf-rohan-1",
        title: "Café launch poster set",
        description: "Six-poster campaign for a specialty coffee chain.",
        mediaUrl: "/images/services/graphic-design.png",
      },
      {
        id: "pf-rohan-2",
        title: "D2C festive campaign",
        description: "Social and print collateral for a gifting brand.",
        mediaUrl: "/images/services/social-media-design.png",
      },
      {
        id: "pf-rohan-3",
        title: "Skincare wordmark",
        description: "Minimal logotype with a monogram for packaging labels.",
        mediaUrl: "/images/services/logo-design.png",
      },
    ],
  },
  {
    id: "cr-priya",
    userId: "demo-user-priya",
    displayName: "Priya Nair",
    avatarUrl: "/images/avatars/priya-nair.png",
    headline: "Thumbnail & Social Media Designer",
    bio: "Thumbnails are the first frame of your video — I design them like posters that have to earn a click. I work with finance, tech and education creators to build thumbnail systems, not one-off graphics.\n\nYou get mobile-first compositions, clear hierarchy and files sized for YouTube, Instagram and X. I always check how a thumbnail reads at 320 pixels wide before I send it.",
    city: "Kochi",
    skills: ["Photoshop", "Thumbnail Design", "Carousel Design", "Canva Pro"],
    joinedAt: "2023-11-19T00:00:00.000Z",
    completedOrders: 118,
    portfolio: [
      {
        id: "pf-priya-1",
        title: "Finance channel thumbnail system",
        description: "A repeatable style guide for weekly uploads.",
        mediaUrl: "/images/services/thumbnail-design.png",
      },
      {
        id: "pf-priya-2",
        title: "30-day content kit",
        description: "Post and story templates for a wellness brand.",
        mediaUrl: "/images/services/social-media-design.png",
      },
      {
        id: "pf-priya-3",
        title: "Tech review A/B test",
        description: "Two thumbnail variants that lifted CTR by 38%.",
        mediaUrl: "/images/services/thumbnail-design.png",
      },
    ],
  },
  {
    id: "cr-arjun",
    userId: "demo-user-arjun",
    displayName: "Arjun Singh",
    avatarUrl: "/images/avatars/arjun-singh.png",
    headline: "Photo Retoucher & Colourist",
    bio: "I retouch product and lifestyle imagery for e-commerce catalogues and editorial campaigns. My edits stay natural — clean backgrounds, accurate colour and texture you can still see.\n\nSend me a folder of RAW or JPEG images and a reference sheet. I return graded, catalogue-consistent files named and sized exactly how your store needs them.",
    city: "New Delhi",
    skills: ["Lightroom", "Product Retouching", "Colour Grading", "Photo Manipulation"],
    joinedAt: "2024-01-12T00:00:00.000Z",
    completedOrders: 74,
    portfolio: [
      {
        id: "pf-arjun-1",
        title: "Jewellery catalogue — 40 SKUs",
        description: "Consistent grading for an online store launch.",
        mediaUrl: "/images/services/photo-editing.png",
      },
      {
        id: "pf-arjun-2",
        title: "Skincare hero shots",
        description: "Reflective product retouch with soft shadow rebuild.",
        mediaUrl: "/images/services/photo-editing.png",
      },
      {
        id: "pf-arjun-3",
        title: "Café lifestyle series",
        description: "Warm, airy grade for a menu and socials.",
        mediaUrl: "/images/services/graphic-design.png",
      },
    ],
  },
  {
    id: "cr-sneha",
    userId: "demo-user-sneha",
    displayName: "Sneha Patel",
    avatarUrl: "/images/avatars/sneha-patel.png",
    headline: "Motion Designer & Shorts Editor",
    bio: "I animate ideas that look simple and feel expensive. Think kinetic typography, animated brand elements and sound-synced cuts built for vertical feeds.\n\nI work in After Effects and CapCut, and I can match your brand fonts and colours exactly. If you have a static launch plan, I will turn it into a week of motion content.",
    city: "Ahmedabad",
    skills: ["After Effects", "Motion Graphics", "Shorts", "CapCut"],
    joinedAt: "2024-03-05T00:00:00.000Z",
    completedOrders: 61,
    portfolio: [
      {
        id: "pf-sneha-1",
        title: "Fintech app launch shorts",
        description: "Six animated explainers with kinetic type.",
        mediaUrl: "/images/services/motion-shorts.png",
      },
      {
        id: "pf-sneha-2",
        title: "Music label teaser",
        description: "Beat-synced motion cards for a single release.",
        mediaUrl: "/images/services/reel-editing.png",
      },
    ],
  },
  {
    id: "cr-karan",
    userId: "demo-user-karan",
    displayName: "Karan Verma",
    avatarUrl: "/images/avatars/karan-verma.png",
    headline: "Logo & Visual Identity Designer",
    bio: "A logo should still look right in a decade. I design minimal marks with strong geometry, then package them with the files your printer, developer and social team will ask for.\n\nYou get concepts presented on real-world mockups, full vector files and a short usage guide so the brand stays consistent after handover.",
    city: "Pune",
    skills: ["Logo Design", "Figma", "Brand Guidelines", "Typography"],
    joinedAt: "2024-05-21T00:00:00.000Z",
    completedOrders: 58,
    portfolio: [
      {
        id: "pf-karan-1",
        title: "Brewery monogram",
        description: "Geometric mark with a custom letterform.",
        mediaUrl: "/images/services/logo-design.png",
      },
      {
        id: "pf-karan-2",
        title: "Yoga studio identity",
        description: "Calm line-art mark and colour palette.",
        mediaUrl: "/images/services/logo-design.png",
      },
      {
        id: "pf-karan-3",
        title: "Stationery mockups",
        description: "Brand application across cards and packaging.",
        mediaUrl: "/images/services/graphic-design.png",
      },
    ],
  },
];

const serviceSeeds: DemoServiceSeed[] = [
  {
    id: "svc-reel-editing",
    creatorId: "cr-ananya",
    categorySlug: "reels-shorts",
    title: "Professional Instagram Reel Editing",
    description:
      "Got hours of raw footage and no time to cut it? I will turn your clips into a scroll-stopping vertical reel with clean pacing, on-trend transitions and captions that actually get read.\n\nShare your footage through a Drive or Dropbox link along with one reference reel you like. I will send a first cut with timestamped notes, then refine it using your feedback. Every delivery includes exports for Instagram Reels, YouTube Shorts and a cover frame.\n\nBest for creators, cafés, fashion labels and personal brands posting 3–5 times a week.",
    tags: ["Instagram", "Reels", "Captions", "Sound design"],
    thumbnailUrl: "/images/services/reel-editing.png",
    galleryUrls: [
      "/images/services/reel-editing.png",
      "/images/services/motion-shorts.png",
      "/images/services/thumbnail-design.png",
    ],
    isBestSeller: true,
    isPopular: true,
    packages: {
      basic: {
        tier: "basic",
        name: "Basic Reel Edit",
        description: "One tight vertical edit for a single post.",
        priceInr: 299,
        deliveryDays: 2,
        revisions: 1,
        features: [
          "Up to 30-second vertical edit",
          "Auto captions with basic styling",
          "Trending transitions and colour grade",
          "1 revision included",
        ],
      },
      standard: {
        tier: "standard",
        name: "Brand Reel",
        description: "A polished, branded cut with custom sound design.",
        priceInr: 699,
        deliveryDays: 3,
        revisions: 2,
        features: [
          "Up to 60-second vertical edit",
          "Custom captions and sound design",
          "Motion titles in your brand fonts",
          "Colour grade plus cover frame",
          "2 revisions included",
        ],
      },
      premium: {
        tier: "premium",
        name: "Campaign Reel Pack",
        description: "Three edits and hook variants for a full launch week.",
        priceInr: 1499,
        deliveryDays: 4,
        revisions: 3,
        features: [
          "3 vertical edits (up to 45s each)",
          "Hook variants for A/B testing",
          "Custom motion graphics",
          "Licensed music suggestions",
          "3 revisions included",
        ],
      },
    },
  },
  {
    id: "svc-youtube-editing",
    creatorId: "cr-ananya",
    categorySlug: "video-editing",
    title: "YouTube Long-Form Video Editing",
    description:
      "Long-form videos live or die on pacing. I cut talking-head footage and vlogs into a story that keeps viewers watching, with clean jump cuts, relevant b-roll and audio that sounds like a studio mix.\n\nSend your raw footage, a rough outline and one channel you admire. You get a structured first cut with chapters, captions and thumbnail-ready stills, followed by revisions until it feels right.\n\nIdeal for educators, travel vloggers, podcasters and founders building a YouTube channel.",
    tags: ["YouTube", "Long-form", "B-roll", "Podcast"],
    thumbnailUrl: "/images/services/youtube-editing.png",
    galleryUrls: [
      "/images/services/youtube-editing.png",
      "/images/services/reel-editing.png",
    ],
    isFeatured: true,
    packages: {
      basic: {
        tier: "basic",
        name: "Creator Cut",
        description: "A clean edit for a standard upload.",
        priceInr: 1499,
        deliveryDays: 5,
        revisions: 2,
        features: [
          "Up to 10-minute edit",
          "Jump cuts, b-roll and music",
          "Basic colour correction and audio clean-up",
          "2 revisions included",
        ],
      },
      standard: {
        tier: "standard",
        name: "Pro Cut",
        description: "Full polish with motion graphics and sound design.",
        priceInr: 2999,
        deliveryDays: 7,
        revisions: 3,
        features: [
          "Up to 20-minute edit",
          "Motion graphics and animated captions",
          "Advanced sound design and colour grade",
          "Thumbnail concept included",
          "3 revisions included",
        ],
      },
      premium: {
        tier: "premium",
        name: "Growth Studio",
        description: "A flagship edit with a full creative pass.",
        priceInr: 4999,
        deliveryDays: 9,
        revisions: 4,
        features: [
          "Up to 40-minute edit",
          "Custom animations and b-roll sourcing",
          "Full audio mix and mastering",
          "5 thumbnail concepts",
          "Priority delivery and 4 revisions",
        ],
      },
    },
  },
  {
    id: "svc-thumbnail-design",
    creatorId: "cr-priya",
    categorySlug: "youtube-thumbnails",
    title: "Scroll-Stopping YouTube Thumbnail",
    description:
      "Your thumbnail competes with a hundred others in the sidebar. I design bold, high-contrast thumbnails with a single clear focal point, readable text and a face that shows emotion — then check how it looks on a phone before delivery.\n\nSend your video title, a screenshot or photo of yourself and any brand colours. You get a 1280×720 PNG plus a JPG optimised for upload.\n\nPerfect for creators who want a repeatable thumbnail system without a monthly agency retainer.",
    tags: ["YouTube", "Thumbnail", "CTR", "Photoshop"],
    thumbnailUrl: "/images/services/thumbnail-design.png",
    galleryUrls: [
      "/images/services/thumbnail-design.png",
      "/images/services/social-media-design.png",
    ],
    isFeatured: true,
    isBestSeller: true,
    packages: {
      basic: {
        tier: "basic",
        name: "Single Thumbnail",
        description: "One custom thumbnail for a single upload.",
        priceInr: 399,
        deliveryDays: 1,
        revisions: 2,
        features: [
          "1 custom 1280×720 thumbnail",
          "Photo composition and cut-outs",
          "Bold typography and colour pop",
          "2 revisions included",
        ],
      },
      standard: {
        tier: "standard",
        name: "Thumbnail + Variant",
        description: "Two options so you can pick the winner.",
        priceInr: 699,
        deliveryDays: 2,
        revisions: 3,
        features: [
          "2 thumbnail variants for A/B testing",
          "Cut-out, colour grading and glow",
          "Mobile legibility check",
          "3 revisions included",
        ],
      },
      premium: {
        tier: "premium",
        name: "Channel Pack",
        description: "A small batch with a visual direction guide.",
        priceInr: 1799,
        deliveryDays: 3,
        revisions: 4,
        features: [
          "5 thumbnails for upcoming uploads",
          "Channel visual direction guide",
          "Banner-safe colour palette",
          "4 revisions included",
        ],
      },
    },
  },
  {
    id: "svc-logo-design",
    creatorId: "cr-karan",
    categorySlug: "logo-design",
    title: "Modern Minimal Logo Design",
    description:
      "A logo is the one asset your brand will use everywhere. I design minimal, memorable marks built on solid geometry — then test them at tiny app-icon sizes and in a single colour before we finalise anything.\n\nShare your brand name, what you do and a few brands you admire. You get concepts presented on real mockups, and the final mark delivered as SVG, PDF and PNG.\n\nGreat for new businesses, creators launching merchandise and teams rebranding an outdated mark.",
    tags: ["Logo", "Branding", "Vector", "Minimal"],
    thumbnailUrl: "/images/services/logo-design.png",
    galleryUrls: [
      "/images/services/logo-design.png",
      "/images/services/graphic-design.png",
    ],
    isFeatured: true,
    isBestSeller: true,
    packages: {
      basic: {
        tier: "basic",
        name: "Starter Mark",
        description: "A clean logo and the essentials you need to launch.",
        priceInr: 2499,
        deliveryDays: 4,
        revisions: 2,
        features: [
          "2 logo concepts",
          "Vector SVG and PNG files",
          "Light and dark colour variations",
          "2 revisions included",
        ],
      },
      standard: {
        tier: "standard",
        name: "Brand Mark",
        description: "More directions plus a mini guide for consistency.",
        priceInr: 4999,
        deliveryDays: 6,
        revisions: 3,
        features: [
          "4 logo concepts",
          "Primary and secondary lockups",
          "Full-colour and monochrome files",
          "Mini style guide PDF",
          "3 revisions included",
        ],
      },
      premium: {
        tier: "premium",
        name: "Identity System",
        description: "A complete logo system with applications.",
        priceInr: 8999,
        deliveryDays: 9,
        revisions: 4,
        features: [
          "6 concepts with exploration board",
          "Full logo system and favicon",
          "Brand guidelines (15 pages)",
          "Stationery and social mockups",
          "4 revisions included",
        ],
      },
    },
  },
  {
    id: "svc-graphic-design",
    creatorId: "cr-rohan",
    categorySlug: "graphic-design",
    title: "Brand Identity & Poster Design",
    description:
      "Whether it is a café launch, a college fest or a product sale, your posters should feel like they belong together. I design print-ready posters and campaign collateral with a clear grid, confident typography and a palette that carries across formats.\n\nShare your brief, copy (or I can work with placeholder text) and any existing brand assets. You get print-ready PDFs with bleed, social crops and editable source files.\n\nIdeal for events, local businesses and marketing teams who need collateral quickly.",
    tags: ["Poster", "Campaign", "Brand identity", "Print"],
    thumbnailUrl: "/images/services/graphic-design.png",
    galleryUrls: [
      "/images/services/graphic-design.png",
      "/images/services/logo-design.png",
      "/images/services/social-media-design.png",
    ],
    packages: {
      basic: {
        tier: "basic",
        name: "Poster Studio",
        description: "A pair of exhibition-grade poster concepts.",
        priceInr: 1999,
        deliveryDays: 4,
        revisions: 2,
        features: [
          "2 print-ready poster concepts",
          "CMYK PDF with bleed and social crops",
          "2 revisions included",
        ],
      },
      standard: {
        tier: "standard",
        name: "Campaign Kit",
        description: "A coordinated set of posters for one campaign.",
        priceInr: 3999,
        deliveryDays: 6,
        revisions: 3,
        features: [
          "5 poster and flyer designs",
          "Campaign colour palette",
          "Editable source files",
          "3 revisions included",
        ],
      },
      premium: {
        tier: "premium",
        name: "Brand Launch Kit",
        description: "Every collateral you need for launch day.",
        priceInr: 6999,
        deliveryDays: 8,
        revisions: 4,
        features: [
          "10 collaterals (posters, banners, cards)",
          "Mini brand guide",
          "Social media templates",
          "4 revisions included",
        ],
      },
    },
  },
  {
    id: "svc-photo-editing",
    creatorId: "cr-arjun",
    categorySlug: "photo-editing",
    title: "Product & Lifestyle Photo Retouching",
    description:
      "Product photos sell before a customer reads a word. I retouch images to look clean and true to the product — balanced exposure, accurate colour, tidy backgrounds and texture that stays real.\n\nSend your images (RAW or high-res JPEG) with a sample of the look you want. Delivery comes as high-resolution JPEGs plus web-optimised versions ready for your store.\n\nPopular with D2C brands, marketplaces sellers and food photographers.",
    tags: ["Retouching", "E-commerce", "Colour grade", "Lightroom"],
    thumbnailUrl: "/images/services/photo-editing.png",
    galleryUrls: [
      "/images/services/photo-editing.png",
      "/images/services/graphic-design.png",
    ],
    isBestSeller: true,
    packages: {
      basic: {
        tier: "basic",
        name: "Clean Retouch",
        description: "Everyday correction for a handful of images.",
        priceInr: 599,
        deliveryDays: 2,
        revisions: 2,
        features: [
          "Up to 5 photos",
          "Exposure, colour and blemish correction",
          "Natural background clean-up",
          "2 revisions included",
        ],
      },
      standard: {
        tier: "standard",
        name: "Pro Retouch",
        description: "A larger batch with advanced finishing.",
        priceInr: 1199,
        deliveryDays: 3,
        revisions: 3,
        features: [
          "Up to 15 photos",
          "Advanced skin and product retouching",
          "Colour grading and shadow work",
          "3 revisions included",
        ],
      },
      premium: {
        tier: "premium",
        name: "Catalogue Pack",
        description: "Catalogue-consistent output for a whole drop.",
        priceInr: 2499,
        deliveryDays: 4,
        revisions: 4,
        features: [
          "Up to 40 photos",
          "Consistent catalogue-ready grading",
          "Background replacement if needed",
          "4 revisions included",
        ],
      },
    },
  },
  {
    id: "svc-motion-shorts",
    creatorId: "cr-sneha",
    categorySlug: "reels-shorts",
    title: "Motion Graphics Shorts Pack",
    description:
      "Got a launch, a feature or an offer to announce? I turn your message into kinetic motion shorts — animated titles, bold shapes and sound effects synced to a beat.\n\nSend your script or key message, brand colours and fonts, and I will send back vertical videos ready for Reels, Shorts and Stories. No footage required.\n\nA favourite with apps, SaaS teams and event organisers.",
    tags: ["Motion graphics", "Shorts", "Animation", "Launch"],
    thumbnailUrl: "/images/services/motion-shorts.png",
    galleryUrls: [
      "/images/services/motion-shorts.png",
      "/images/services/reel-editing.png",
    ],
    isPopular: true,
    packages: {
      basic: {
        tier: "basic",
        name: "Single Motion Short",
        description: "One animated announcement.",
        priceInr: 899,
        deliveryDays: 3,
        revisions: 2,
        features: [
          "1 kinetic motion short (up to 20s)",
          "Custom animated titles",
          "Sound effects and music sync",
          "2 revisions included",
        ],
      },
      standard: {
        tier: "standard",
        name: "3-Short Pack",
        description: "A small series with consistent brand motion.",
        priceInr: 2299,
        deliveryDays: 4,
        revisions: 3,
        features: [
          "3 motion shorts up to 25 seconds",
          "Animated brand elements",
          "Captions and sound effects",
          "3 revisions included",
        ],
      },
      premium: {
        tier: "premium",
        name: "Launch Bundle",
        description: "A full week of motion content for launch.",
        priceInr: 4499,
        deliveryDays: 6,
        revisions: 4,
        features: [
          "6 motion shorts plus 2 static covers",
          "Custom animation toolkit",
          "Voice-over text sync",
          "4 revisions included",
        ],
      },
    },
  },
  {
    id: "svc-social-media-design",
    creatorId: "cr-priya",
    categorySlug: "social-media-design",
    title: "Social Media Carousel & Post Pack",
    description:
      "Posting every week is easier when your templates are ready. I design a cohesive pack of posts, carousels and stories in your brand fonts and colours, delivered as editable files so your team can reuse them forever.\n\nShare your brand colours, logo and a few topics you cover. You get finished designs plus editable templates and a one-page usage note.\n\nBuilt for coaches, D2C brands and local businesses that want a feed that looks designed, not improvised.",
    tags: ["Instagram", "Carousel", "Templates", "Content"],
    thumbnailUrl: "/images/services/social-media-design.png",
    galleryUrls: [
      "/images/services/social-media-design.png",
      "/images/services/thumbnail-design.png",
    ],
    isPopular: true,
    isFeatured: true,
    packages: {
      basic: {
        tier: "basic",
        name: "Feed Starter",
        description: "A tidy set of editable post templates.",
        priceInr: 1299,
        deliveryDays: 3,
        revisions: 2,
        features: [
          "5 post templates",
          "Editable Canva or Figma file",
          "Brand colours and fonts applied",
          "2 revisions included",
        ],
      },
      standard: {
        tier: "standard",
        name: "Content Pack",
        description: "Posts, carousels and stories for a month of content.",
        priceInr: 2499,
        deliveryDays: 4,
        revisions: 3,
        features: [
          "10 posts and 2 carousels",
          "3 story templates",
          "Caption-friendly layouts",
          "3 revisions included",
        ],
      },
      premium: {
        tier: "premium",
        name: "30-Day Content Kit",
        description: "A full month of ready-to-edit designs.",
        priceInr: 4999,
        deliveryDays: 6,
        revisions: 4,
        features: [
          "20 posts and 4 carousels",
          "Festival and offer templates",
          "Content calendar suggestion sheet",
          "4 revisions included",
        ],
      },
    },
  },
];

type ReviewSeed = [id: string, serviceId: string, customer: string, rating: number, comment: string, date: string];

const reviewSeeds: ReviewSeed[] = [
  ["rv-01", "svc-reel-editing", "Meera Krishnan", 5, "Ananya turned my raw footage into a reel that crossed 200k views in a week. The captions and sound design are spot on.", "2026-12-08T09:15:00.000Z"],
  ["rv-02", "svc-reel-editing", "Aditya Rao", 5, "Fast, responsive and genuinely creative with transitions. Already booked a monthly retainer.", "2026-11-21T13:40:00.000Z"],
  ["rv-03", "svc-reel-editing", "Tanvi Shah", 4, "Great edit and quick turnaround. Needed one extra revision for the caption font, but the final cut was perfect.", "2026-11-05T07:20:00.000Z"],
  ["rv-04", "svc-youtube-editing", "Rahul Deshmukh", 5, "Cut a 22-minute vlog down to something that actually holds attention. The b-roll and pacing were excellent.", "2026-12-02T11:05:00.000Z"],
  ["rv-05", "svc-youtube-editing", "Kavya Reddy", 5, "Best editor I have worked with on Craftsy. The sound mix and colour grade were better than my old studio.", "2026-11-12T16:30:00.000Z"],
  ["rv-06", "svc-thumbnail-design", "Nikhil Kapoor", 5, "Our click-through rate went from 4% to 8% after switching to Priya's thumbnails. Worth every rupee.", "2026-12-11T10:10:00.000Z"],
  ["rv-07", "svc-thumbnail-design", "Meera Krishnan", 5, "She sends options for crops and checks how it looks on mobile. That is real attention to detail.", "2026-11-28T14:45:00.000Z"],
  ["rv-08", "svc-thumbnail-design", "Siddharth Menon", 4, "Bold design and delivered in under 24 hours. One small typo fixed immediately.", "2026-11-15T08:00:00.000Z"],
  ["rv-09", "svc-logo-design", "Anjali Gupta", 5, "Karan understood our brand from a single paragraph brief. The final mark is simple and timeless.", "2026-12-05T12:25:00.000Z"],
  ["rv-10", "svc-logo-design", "Ishita Bansal", 5, "Loved that the vector files were neatly organised. Our printer had zero complaints.", "2026-11-18T09:50:00.000Z"],
  ["rv-11", "svc-graphic-design", "Vikram Joshi", 5, "Our cafe launch posters looked like they came from a big agency. Rohan is patient with feedback.", "2026-12-01T15:35:00.000Z"],
  ["rv-12", "svc-graphic-design", "Tanvi Shah", 4, "Great poster designs and clean source files. Delivery slipped by a day, but he kept me informed.", "2026-11-09T10:15:00.000Z"],
  ["rv-13", "svc-photo-editing", "Ishita Bansal", 5, "The product photos for our jewellery store finally look premium. Metal highlights are perfect.", "2026-12-09T17:10:00.000Z"],
  ["rv-14", "svc-photo-editing", "Aditya Rao", 4, "Very natural retouching, nothing looks plastic. Turnaround was quick.", "2026-11-23T06:55:00.000Z"],
  ["rv-15", "svc-photo-editing", "Kavya Reddy", 5, "Sent 40 catalogue images and every single one came back consistent. Highly recommend Arjun.", "2026-12-14T08:40:00.000Z"],
  ["rv-16", "svc-motion-shorts", "Siddharth Menon", 5, "Sneha's kinetic type and sound sync are next level. Our app launch got three times more saves.", "2026-12-06T11:20:00.000Z"],
  ["rv-17", "svc-motion-shorts", "Nikhil Kapoor", 5, "Delivered six motion shorts in three days. The animated brand elements were a lovely surprise.", "2026-11-26T13:05:00.000Z"],
  ["rv-18", "svc-motion-shorts", "Anjali Gupta", 4, "Really playful animations. Needed one round to match our brand purple exactly.", "2026-11-14T09:30:00.000Z"],
  ["rv-19", "svc-social-media-design", "Rahul Deshmukh", 5, "The 30-day content kit saved my team a full week of work. Every template is easy to edit.", "2026-12-10T12:50:00.000Z"],
  ["rv-20", "svc-social-media-design", "Meera Krishnan", 4, "Clean, on-brand templates. The story layouts were a nice bonus.", "2026-11-30T07:45:00.000Z"],
  ["rv-21", "svc-social-media-design", "Vikram Joshi", 5, "Our feed finally looks consistent. Priya turned our logo colours into a beautiful system.", "2026-12-13T16:15:00.000Z"],
];

function roundRating(value: number) {
  return Math.round(value * 10) / 10;
}

function buildCatalog() {
  const services = serviceSeeds.map<ServiceDetailView>((seed) => {
    const creatorSeed = creatorSeeds.find((c) => c.id === seed.creatorId);
    const category = categorySeeds.find((c) => c.slug === seed.categorySlug);
    if (!creatorSeed || !category) {
      throw new Error(`Broken demo seed for ${seed.id}`);
    }

    const packages: PackageView[] = (
      ["basic", "standard", "premium"] as PackageTier[]
    ).map((tier) => ({
      id: `${seed.id}-${tier}`,
      ...seed.packages[tier],
    }));

    const serviceReviews = reviewSeeds
      .filter(([, serviceId]) => serviceId === seed.id)
      .map<ReviewView>(([id, , customerName, rating, comment, createdAt]) => ({
        id,
        rating,
        comment,
        createdAt,
        customerName,
        customerAvatarUrl: null,
      }))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    const rating = serviceReviews.length
      ? roundRating(
          serviceReviews.reduce((sum, review) => sum + review.rating, 0) /
            serviceReviews.length,
        )
      : 0;

    return {
      id: seed.id,
      title: seed.title,
      categorySlug: category.slug,
      categoryName: category.name,
      categoryIcon: category.icon,
      thumbnailUrl: seed.thumbnailUrl,
      creatorId: creatorSeed.id,
      creatorUserId: creatorSeed.userId,
      creatorName: creatorSeed.displayName,
      creatorAvatarUrl: creatorSeed.avatarUrl,
      rating,
      reviewsCount: serviceReviews.length,
      startingPrice: Math.min(...packages.map((p) => p.priceInr)),
      deliveryDays: Math.min(...packages.map((p) => p.deliveryDays)),
      isBestSeller: Boolean(seed.isBestSeller),
      isPopular: Boolean(seed.isPopular),
      isFeatured: Boolean(seed.isFeatured),
      isDemo: true,
      status: "published",
      description: seed.description,
      tags: seed.tags,
      galleryUrls: seed.galleryUrls,
      packages,
      creator: null as unknown as CreatorDetail,
      reviews: serviceReviews,
    };
  });

  const creators = creatorSeeds.map<CreatorDetail>((seed) => {
    const creatorServices = services.filter((s) => s.creatorId === seed.id);
    const creatorReviews = creatorServices.flatMap((s) => s.reviews);
    const rating = creatorReviews.length
      ? roundRating(
          creatorReviews.reduce((sum, review) => sum + review.rating, 0) /
            creatorReviews.length,
        )
      : 0;

    return {
      id: seed.id,
      userId: seed.userId,
      displayName: seed.displayName,
      avatarUrl: seed.avatarUrl,
      headline: seed.headline,
      city: seed.city,
      skills: seed.skills,
      rating,
      reviewsCount: creatorReviews.length,
      completedOrders: seed.completedOrders,
      isDemo: true,
      isVerified: true,
      bio: seed.bio,
      joinedAt: seed.joinedAt,
      portfolio: seed.portfolio.map((item) => ({
        ...item,
        mediaType: "image" as const,
        createdAt: seed.joinedAt,
      })),
    };
  });

  for (const service of services) {
    service.creator = creators.find((c) => c.id === service.creatorId)!;
  }

  const categories: Category[] = categorySeeds.map((category) => ({
    ...category,
    serviceCount: services.filter((s) => s.categorySlug === category.slug).length,
    isDemo: true,
  }));

  return { services, creators, categories };
}

const catalog = buildCatalog();

export const demoCategories = catalog.categories;
export const demoCreators = catalog.creators;
export const demoServiceCards: ServiceCardView[] = catalog.services.map((service) => ({
  id: service.id,
  title: service.title,
  categorySlug: service.categorySlug,
  categoryName: service.categoryName,
  categoryIcon: service.categoryIcon,
  thumbnailUrl: service.thumbnailUrl,
  creatorId: service.creatorId,
  creatorUserId: service.creatorUserId,
  creatorName: service.creatorName,
  creatorAvatarUrl: service.creatorAvatarUrl,
  rating: service.rating,
  reviewsCount: service.reviewsCount,
  startingPrice: service.startingPrice,
  deliveryDays: service.deliveryDays,
  isBestSeller: service.isBestSeller,
  isPopular: service.isPopular,
  isFeatured: service.isFeatured,
  isDemo: service.isDemo,
}));
export const demoServiceDetails = catalog.services;
export const demoReviewCount = reviewSeeds.length;

/** The public catalog view with derived creator data attached on demand. */
export function getDemoServiceDetail(id: string) {
  return catalog.services.find((service) => service.id === id) ?? null;
}
