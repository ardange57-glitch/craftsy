-- Craftsy optional demo marketplace data.
--
-- DEMO ACCOUNTS MUST EXIST FIRST. Create them through the app's sign-up form
-- (or Supabase Auth admin API) with the emails below, or edit the 7 variables
-- in the DO block to the emails you actually signed up with:
--
--   creators:  ananya@craftsy-demo.in, rohan@craftsy-demo.in, priya@craftsy-demo.in,
--              arjun@craftsy-demo.in, sneha@craftsy-demo.in, karan@craftsy-demo.in
--   customer:  meera@craftsy-demo.in
--
-- Then run this file. It is safe to run twice: it exits early once demo
-- services exist. The seeded images live in /public/images of the app.

do $$
declare
  v_email_ananya text := 'ananya@craftsy-demo.in';
  v_email_rohan text := 'rohan@craftsy-demo.in';
  v_email_priya text := 'priya@craftsy-demo.in';
  v_email_arjun text := 'arjun@craftsy-demo.in';
  v_email_sneha text := 'sneha@craftsy-demo.in';
  v_email_karan text := 'karan@craftsy-demo.in';
  v_email_customer text := 'meera@craftsy-demo.in';

  u_ananya uuid;
  u_rohan uuid;
  u_priya uuid;
  u_arjun uuid;
  u_sneha uuid;
  u_karan uuid;
  u_customer uuid;

  cr_ananya uuid;
  cr_rohan uuid;
  cr_priya uuid;
  cr_arjun uuid;
  cr_sneha uuid;
  cr_karan uuid;

  cat_video uuid;
  cat_reels uuid;
  cat_graphic uuid;
  cat_thumb uuid;
  cat_photo uuid;
  cat_logo uuid;
  cat_social uuid;

  svc uuid;
  order_id uuid;
begin
  if exists (select 1 from public.services where is_demo = true) then
    raise notice 'Craftsy demo data already present — skipping.';
    return;
  end if;

  select id into u_ananya from auth.users where lower(email) = lower(v_email_ananya);
  select id into u_rohan from auth.users where lower(email) = lower(v_email_rohan);
  select id into u_priya from auth.users where lower(email) = lower(v_email_priya);
  select id into u_arjun from auth.users where lower(email) = lower(v_email_arjun);
  select id into u_sneha from auth.users where lower(email) = lower(v_email_sneha);
  select id into u_karan from auth.users where lower(email) = lower(v_email_karan);
  select id into u_customer from auth.users where lower(email) = lower(v_email_customer);

  if u_ananya is null or u_rohan is null or u_priya is null or u_arjun is null
     or u_sneha is null or u_karan is null or u_customer is null then
    raise exception using message = 'Missing demo accounts. Create the 6 creator accounts and 1 customer account first, then edit the email variables at the top of this file to match.';
  end if;

  if (select count(*) from public.categories) < 7 then
    raise exception using message = 'Run supabase/seed.sql (categories) before seed-demo.sql.';
  end if;

  select id into cat_video from public.categories where slug = 'video-editing';
  select id into cat_reels from public.categories where slug = 'reels-shorts';
  select id into cat_graphic from public.categories where slug = 'graphic-design';
  select id into cat_thumb from public.categories where slug = 'youtube-thumbnails';
  select id into cat_photo from public.categories where slug = 'photo-editing';
  select id into cat_logo from public.categories where slug = 'logo-design';
  select id into cat_social from public.categories where slug = 'social-media-design';

  -- -------------------------------------------------------------------------
  -- Profiles + creator applications
  -- -------------------------------------------------------------------------
  update public.profiles set full_name = 'Ananya Sharma', role = 'creator', is_demo = true where id = u_ananya;
  update public.profiles set full_name = 'Rohan Mehta', role = 'creator', is_demo = true where id = u_rohan;
  update public.profiles set full_name = 'Priya Nair', role = 'creator', is_demo = true where id = u_priya;
  update public.profiles set full_name = 'Arjun Singh', role = 'creator', is_demo = true where id = u_arjun;
  update public.profiles set full_name = 'Sneha Patel', role = 'creator', is_demo = true where id = u_sneha;
  update public.profiles set full_name = 'Karan Verma', role = 'creator', is_demo = true where id = u_karan;
  update public.profiles set full_name = 'Meera Krishnan', is_demo = true where id = u_customer;

  insert into public.creator_profiles (user_id, headline, bio, skills, city, status, approved_at, is_demo)
  values
    (u_ananya, 'Video Editor · Reels & YouTube',
     'I have spent five years cutting short-form and long-form video for D2C brands and creators across India. I obsess over pacing, sound design and hooks that hold attention past the first three seconds.',
     array['Premiere Pro', 'After Effects', 'Reels Editing', 'Colour Grading'], 'Mumbai', 'approved', now(), true),
    (u_rohan, 'Graphic & Brand Designer',
     'I design brand systems that feel confident on a poster and still work as a 40-pixel app icon. Six years of helping cafes, D2C labels and SaaS startups find a visual voice they can use every day.',
     array['Brand Identity', 'Illustrator', 'Packaging', 'Poster Design'], 'Bengaluru', 'approved', now(), true),
    (u_priya, 'Thumbnail & Social Media Designer',
     'Thumbnails are the first frame of your video — I design them like posters that have to earn a click. I build repeatable thumbnail and social systems for finance, tech and education creators.',
     array['Photoshop', 'Thumbnail Design', 'Carousel Design', 'Canva Pro'], 'Kochi', 'approved', now(), true),
    (u_arjun, 'Photo Retoucher & Colourist',
     'I retouch product and lifestyle imagery for e-commerce catalogues and editorial campaigns. My edits stay natural — clean backgrounds, accurate colour and texture you can still see.',
     array['Lightroom', 'Product Retouching', 'Colour Grading', 'Photo Manipulation'], 'New Delhi', 'approved', now(), true),
    (u_sneha, 'Motion Designer & Shorts Editor',
     'I animate ideas that look simple and feel expensive. Kinetic typography, animated brand elements and sound-synced cuts built for vertical feeds.',
     array['After Effects', 'Motion Graphics', 'Shorts', 'CapCut'], 'Ahmedabad', 'approved', now(), true),
    (u_karan, 'Logo & Visual Identity Designer',
     'A logo should still look right in a decade. I design minimal marks with strong geometry, then package them with the files your printer, developer and social team will ask for.',
     array['Logo Design', 'Figma', 'Brand Guidelines', 'Typography'], 'Pune', 'approved', now(), true)
  on conflict (user_id) do update
  set
    headline = excluded.headline,
    bio = excluded.bio,
    skills = excluded.skills,
    city = excluded.city,
    status = 'approved',
    approved_at = coalesce(public.creator_profiles.approved_at, now()),
    is_demo = true;

  select id into cr_ananya from public.creator_profiles where user_id = u_ananya;
  select id into cr_rohan from public.creator_profiles where user_id = u_rohan;
  select id into cr_priya from public.creator_profiles where user_id = u_priya;
  select id into cr_arjun from public.creator_profiles where user_id = u_arjun;
  select id into cr_sneha from public.creator_profiles where user_id = u_sneha;
  select id into cr_karan from public.creator_profiles where user_id = u_karan;

  -- -------------------------------------------------------------------------
  -- Services + packages
  -- -------------------------------------------------------------------------

  -- 1. Ananya — Reel editing
  insert into public.services (creator_id, category_id, title, description, thumbnail_url, gallery_urls, tags, status, is_best_seller, is_popular, is_demo)
  values (cr_ananya, cat_reels, 'Professional Instagram Reel Editing',
    E'Got hours of raw footage and no time to cut it? I will turn your clips into a scroll-stopping vertical reel with clean pacing, on-trend transitions and captions that actually get read.\n\nShare your footage through a Drive link along with one reference reel you like. I will send a first cut with timestamped notes, then refine it using your feedback. Every delivery includes exports for Instagram Reels, YouTube Shorts and a cover frame.',
    '/images/services/reel-editing.png',
    array['/images/services/reel-editing.png', '/images/services/motion-shorts.png', '/images/services/thumbnail-design.png'],
    array['Instagram', 'Reels', 'Captions', 'Sound design'], 'published', true, true, true)
  returning id into svc;
  insert into public.service_packages (service_id, tier, name, description, price_inr, delivery_days, revisions, features) values
    (svc, 'basic', 'Basic Reel Edit', 'One tight vertical edit for a single post.', 299, 2, 1, array['Up to 30-second vertical edit', 'Auto captions with basic styling', 'Trending transitions and colour grade', '1 revision included']),
    (svc, 'standard', 'Brand Reel', 'A polished, branded cut with custom sound design.', 699, 3, 2, array['Up to 60-second vertical edit', 'Custom captions and sound design', 'Motion titles in your brand fonts', 'Colour grade plus cover frame', '2 revisions included']),
    (svc, 'premium', 'Campaign Reel Pack', 'Three edits and hook variants for a full launch week.', 1499, 4, 3, array['3 vertical edits (up to 45s each)', 'Hook variants for A/B testing', 'Custom motion graphics', 'Licensed music suggestions', '3 revisions included']);

  -- 2. Ananya — YouTube long-form
  insert into public.services (creator_id, category_id, title, description, thumbnail_url, gallery_urls, tags, status, is_featured, is_demo)
  values (cr_ananya, cat_video, 'YouTube Long-Form Video Editing',
    E'Long-form videos live or die on pacing. I cut talking-head footage and vlogs into a story that keeps viewers watching, with clean jump cuts, relevant b-roll and audio that sounds like a studio mix.\n\nSend your raw footage, a rough outline and one channel you admire. You get a structured first cut with chapters and thumbnail-ready stills, followed by revisions until it feels right.',
    '/images/services/youtube-editing.png',
    array['/images/services/youtube-editing.png', '/images/services/reel-editing.png'],
    array['YouTube', 'Long-form', 'B-roll', 'Podcast'], 'published', true, true)
  returning id into svc;
  insert into public.service_packages (service_id, tier, name, description, price_inr, delivery_days, revisions, features) values
    (svc, 'basic', 'Creator Cut', 'A clean edit for a standard upload.', 1499, 5, 2, array['Up to 10-minute edit', 'Jump cuts, b-roll and music', 'Basic colour correction and audio clean-up', '2 revisions included']),
    (svc, 'standard', 'Pro Cut', 'Full polish with motion graphics and sound design.', 2999, 7, 3, array['Up to 20-minute edit', 'Motion graphics and animated captions', 'Advanced sound design and colour grade', 'Thumbnail concept included', '3 revisions included']),
    (svc, 'premium', 'Growth Studio', 'A flagship edit with a full creative pass.', 4999, 9, 4, array['Up to 40-minute edit', 'Custom animations and b-roll sourcing', 'Full audio mix and mastering', '5 thumbnail concepts', 'Priority delivery and 4 revisions']);

  -- 3. Priya — YouTube thumbnails
  insert into public.services (creator_id, category_id, title, description, thumbnail_url, gallery_urls, tags, status, is_featured, is_best_seller, is_demo)
  values (cr_priya, cat_thumb, 'Scroll-Stopping YouTube Thumbnail',
    E'Your thumbnail competes with a hundred others in the sidebar. I design bold, high-contrast thumbnails with a single clear focal point, readable text and a face that shows emotion — then check how it looks on a phone before delivery.\n\nSend your video title, a screenshot or photo of yourself and any brand colours. You get a 1280x720 PNG plus a JPG optimised for upload.',
    '/images/services/thumbnail-design.png',
    array['/images/services/thumbnail-design.png', '/images/services/social-media-design.png'],
    array['YouTube', 'Thumbnail', 'CTR', 'Photoshop'], 'published', true, true, true)
  returning id into svc;
  insert into public.service_packages (service_id, tier, name, description, price_inr, delivery_days, revisions, features) values
    (svc, 'basic', 'Single Thumbnail', 'One custom thumbnail for a single upload.', 399, 1, 2, array['1 custom 1280x720 thumbnail', 'Photo composition and cut-outs', 'Bold typography and colour pop', '2 revisions included']),
    (svc, 'standard', 'Thumbnail + Variant', 'Two options so you can pick the winner.', 699, 2, 3, array['2 thumbnail variants for A/B testing', 'Cut-out, colour grading and glow', 'Mobile legibility check', '3 revisions included']),
    (svc, 'premium', 'Channel Pack', 'A small batch with a visual direction guide.', 1799, 3, 4, array['5 thumbnails for upcoming uploads', 'Channel visual direction guide', 'Banner-safe colour palette', '4 revisions included']);

  -- 4. Karan — Logo design
  insert into public.services (creator_id, category_id, title, description, thumbnail_url, gallery_urls, tags, status, is_featured, is_best_seller, is_demo)
  values (cr_karan, cat_logo, 'Modern Minimal Logo Design',
    E'A logo is the one asset your brand will use everywhere. I design minimal, memorable marks built on solid geometry — then test them at tiny app-icon sizes and in a single colour before we finalise anything.\n\nShare your brand name, what you do and a few brands you admire. You get concepts presented on real mockups, and the final mark delivered as SVG, PDF and PNG.',
    '/images/services/logo-design.png',
    array['/images/services/logo-design.png', '/images/services/graphic-design.png'],
    array['Logo', 'Branding', 'Vector', 'Minimal'], 'published', true, true, true)
  returning id into svc;
  insert into public.service_packages (service_id, tier, name, description, price_inr, delivery_days, revisions, features) values
    (svc, 'basic', 'Starter Mark', 'A clean logo and the essentials you need to launch.', 2499, 4, 2, array['2 logo concepts', 'Vector SVG and PNG files', 'Light and dark colour variations', '2 revisions included']),
    (svc, 'standard', 'Brand Mark', 'More directions plus a mini guide for consistency.', 4999, 6, 3, array['4 logo concepts', 'Primary and secondary lockups', 'Full-colour and monochrome files', 'Mini style guide PDF', '3 revisions included']),
    (svc, 'premium', 'Identity System', 'A complete logo system with applications.', 8999, 9, 4, array['6 concepts with exploration board', 'Full logo system and favicon', 'Brand guidelines (15 pages)', 'Stationery and social mockups', '4 revisions included']);

  -- 5. Rohan — Poster / brand collateral
  insert into public.services (creator_id, category_id, title, description, thumbnail_url, gallery_urls, tags, status, is_demo)
  values (cr_rohan, cat_graphic, 'Brand Identity & Poster Design',
    E'Whether it is a cafe launch, a college fest or a product sale, your posters should feel like they belong together. I design print-ready posters and campaign collateral with a clear grid, confident typography and a palette that carries across formats.\n\nShare your brief, copy (or I can work with placeholder text) and any existing brand assets. You get print-ready PDFs with bleed, social crops and editable source files.',
    '/images/services/graphic-design.png',
    array['/images/services/graphic-design.png', '/images/services/logo-design.png', '/images/services/social-media-design.png'],
    array['Poster', 'Campaign', 'Brand identity', 'Print'], 'published', true)
  returning id into svc;
  insert into public.service_packages (service_id, tier, name, description, price_inr, delivery_days, revisions, features) values
    (svc, 'basic', 'Poster Studio', 'A pair of exhibition-grade poster concepts.', 1999, 4, 2, array['2 print-ready poster concepts', 'CMYK PDF with bleed and social crops', '2 revisions included']),
    (svc, 'standard', 'Campaign Kit', 'A coordinated set of posters for one campaign.', 3999, 6, 3, array['5 poster and flyer designs', 'Campaign colour palette', 'Editable source files', '3 revisions included']),
    (svc, 'premium', 'Brand Launch Kit', 'Every collateral you need for launch day.', 6999, 8, 4, array['10 collaterals (posters, banners, cards)', 'Mini brand guide', 'Social media templates', '4 revisions included']);

  -- 6. Arjun — Photo retouching
  insert into public.services (creator_id, category_id, title, description, thumbnail_url, gallery_urls, tags, status, is_best_seller, is_demo)
  values (cr_arjun, cat_photo, 'Product & Lifestyle Photo Retouching',
    E'Product photos sell before a customer reads a word. I retouch images to look clean and true to the product — balanced exposure, accurate colour, tidy backgrounds and texture that stays real.\n\nSend your images (RAW or high-res JPEG) with a sample of the look you want. Delivery comes as high-resolution JPEGs plus web-optimised versions ready for your store.',
    '/images/services/photo-editing.png',
    array['/images/services/photo-editing.png', '/images/services/graphic-design.png'],
    array['Retouching', 'E-commerce', 'Colour grade', 'Lightroom'], 'published', true, true)
  returning id into svc;
  insert into public.service_packages (service_id, tier, name, description, price_inr, delivery_days, revisions, features) values
    (svc, 'basic', 'Clean Retouch', 'Everyday correction for a handful of images.', 599, 2, 2, array['Up to 5 photos', 'Exposure, colour and blemish correction', 'Natural background clean-up', '2 revisions included']),
    (svc, 'standard', 'Pro Retouch', 'A larger batch with advanced finishing.', 1199, 3, 3, array['Up to 15 photos', 'Advanced skin and product retouching', 'Colour grading and shadow work', '3 revisions included']),
    (svc, 'premium', 'Catalogue Pack', 'Catalogue-consistent output for a whole drop.', 2499, 4, 4, array['Up to 40 photos', 'Consistent catalogue-ready grading', 'Background replacement if needed', '4 revisions included']);

  -- 7. Sneha — Motion graphics shorts
  insert into public.services (creator_id, category_id, title, description, thumbnail_url, gallery_urls, tags, status, is_popular, is_demo)
  values (cr_sneha, cat_reels, 'Motion Graphics Shorts Pack',
    E'Got a launch, a feature or an offer to announce? I turn your message into kinetic motion shorts — animated titles, bold shapes and sound effects synced to a beat.\n\nSend your script or key message, brand colours and fonts, and I will send back vertical videos ready for Reels, Shorts and Stories. No footage required.',
    '/images/services/motion-shorts.png',
    array['/images/services/motion-shorts.png', '/images/services/reel-editing.png'],
    array['Motion graphics', 'Shorts', 'Animation', 'Launch'], 'published', true, true)
  returning id into svc;
  insert into public.service_packages (service_id, tier, name, description, price_inr, delivery_days, revisions, features) values
    (svc, 'basic', 'Single Motion Short', 'One animated announcement.', 899, 3, 2, array['1 kinetic motion short (up to 20s)', 'Custom animated titles', 'Sound effects and music sync', '2 revisions included']),
    (svc, 'standard', '3-Short Pack', 'A small series with consistent brand motion.', 2299, 4, 3, array['3 motion shorts up to 25 seconds', 'Animated brand elements', 'Captions and sound effects', '3 revisions included']),
    (svc, 'premium', 'Launch Bundle', 'A full week of motion content for launch.', 4499, 6, 4, array['6 motion shorts plus 2 static covers', 'Custom animation toolkit', 'Voice-over text sync', '4 revisions included']);

  -- 8. Priya — Social media packs
  insert into public.services (creator_id, category_id, title, description, thumbnail_url, gallery_urls, tags, status, is_featured, is_popular, is_demo)
  values (cr_priya, cat_social, 'Social Media Carousel & Post Pack',
    E'Posting every week is easier when your templates are ready. I design a cohesive pack of posts, carousels and stories in your brand fonts and colours, delivered as editable files so your team can reuse them forever.\n\nShare your brand colours, logo and a few topics you cover. You get finished designs plus editable templates and a one-page usage note.',
    '/images/services/social-media-design.png',
    array['/images/services/social-media-design.png', '/images/services/thumbnail-design.png'],
    array['Instagram', 'Carousel', 'Templates', 'Content'], 'published', true, true, true)
  returning id into svc;
  insert into public.service_packages (service_id, tier, name, description, price_inr, delivery_days, revisions, features) values
    (svc, 'basic', 'Feed Starter', 'A tidy set of editable post templates.', 1299, 3, 2, array['5 post templates', 'Editable Canva or Figma file', 'Brand colours and fonts applied', '2 revisions included']),
    (svc, 'standard', 'Content Pack', 'Posts, carousels and stories for a month of content.', 2499, 4, 3, array['10 posts and 2 carousels', '3 story templates', 'Caption-friendly layouts', '3 revisions included']),
    (svc, 'premium', '30-Day Content Kit', 'A full month of ready-to-edit designs.', 4999, 6, 4, array['20 posts and 4 carousels', 'Festival and offer templates', 'Content calendar suggestion sheet', '4 revisions included']);

  -- -------------------------------------------------------------------------
  -- Portfolios
  -- -------------------------------------------------------------------------
  insert into public.portfolios (creator_id, title, description, media_url, media_type, sort_order, is_demo) values
    (cr_ananya, 'Monsoon street-style reel', '30-second fashion reel with kinetic captions and sound design.', '/images/services/reel-editing.png', 'image', 0, true),
    (cr_ananya, 'Travel vlog — 22 minute cut', 'Long-form YouTube edit with b-roll library and chapters.', '/images/services/youtube-editing.png', 'image', 1, true),
    (cr_rohan, 'Cafe launch poster set', 'Six-poster campaign for a specialty coffee chain.', '/images/services/graphic-design.png', 'image', 0, true),
    (cr_rohan, 'D2C festive campaign', 'Social and print collateral for a gifting brand.', '/images/services/social-media-design.png', 'image', 1, true),
    (cr_priya, 'Finance channel thumbnail system', 'A repeatable style guide for weekly uploads.', '/images/services/thumbnail-design.png', 'image', 0, true),
    (cr_priya, '30-day content kit', 'Post and story templates for a wellness brand.', '/images/services/social-media-design.png', 'image', 1, true),
    (cr_arjun, 'Jewellery catalogue — 40 SKUs', 'Consistent grading for an online store launch.', '/images/services/photo-editing.png', 'image', 0, true),
    (cr_arjun, 'Skincare hero shots', 'Reflective product retouch with soft shadow rebuild.', '/images/services/photo-editing.png', 'image', 1, true),
    (cr_sneha, 'Fintech app launch shorts', 'Six animated explainers with kinetic type.', '/images/services/motion-shorts.png', 'image', 0, true),
    (cr_sneha, 'Music label teaser', 'Beat-synced motion cards for a single release.', '/images/services/reel-editing.png', 'image', 1, true),
    (cr_karan, 'Brewery monogram', 'Geometric mark with a custom letterform.', '/images/services/logo-design.png', 'image', 0, true),
    (cr_karan, 'Stationery mockups', 'Brand application across cards and packaging.', '/images/services/graphic-design.png', 'image', 1, true);

  -- -------------------------------------------------------------------------
  -- Sample orders (3 completed with reviews, 1 in progress, 1 awaiting payment)
  -- -------------------------------------------------------------------------

  -- Completed order -> reels service, standard package
  insert into public.orders (customer_id, creator_id, service_id, package_id, package_tier, package_name,
    requirements, amount_inr, platform_fee_inr, creator_share_inr, delivery_days, revisions_limit,
    status, payment_status, paid_at, accepted_at, delivered_at, completed_at, is_demo, created_at)
  select u_customer, s.creator_id, s.id, sp.id, sp.tier, sp.name,
    'Festive collection reel for our jewellery store. Need a 45-second cut with captions, warm colour grade and a discount end card.',
    sp.price_inr, round(sp.price_inr * 0.15)::integer, sp.price_inr - round(sp.price_inr * 0.15)::integer,
    sp.delivery_days, sp.revisions, 'completed', 'paid',
    now() - interval '11 days', now() - interval '10 days', now() - interval '8 days', now() - interval '7 days',
    true, now() - interval '12 days'
  from public.services s
  join public.service_packages sp on sp.service_id = s.id and sp.tier = 'standard'
  where s.title = 'Professional Instagram Reel Editing'
  returning id into order_id;

  insert into public.reviews (order_id, service_id, creator_id, customer_id, rating, comment, is_demo, created_at)
  select o.id, o.service_id, o.creator_id, o.customer_id, 5,
    'Ananya turned our raw footage into a reel that crossed 200k views in a week. The captions and sound design are spot on.',
    true, now() - interval '6 days'
  from public.orders o where o.id = order_id;

  -- Completed order -> thumbnail service, standard package
  insert into public.orders (customer_id, creator_id, service_id, package_id, package_tier, package_name,
    requirements, amount_inr, platform_fee_inr, creator_share_inr, delivery_days, revisions_limit,
    status, payment_status, paid_at, accepted_at, delivered_at, completed_at, is_demo, created_at)
  select u_customer, s.creator_id, s.id, sp.id, sp.tier, sp.name,
    'Two thumbnail variants for a personal finance video about saving tax. Photo attached, brand colours are navy and gold.',
    sp.price_inr, round(sp.price_inr * 0.15)::integer, sp.price_inr - round(sp.price_inr * 0.15)::integer,
    sp.delivery_days, sp.revisions, 'completed', 'paid',
    now() - interval '20 days', now() - interval '19 days', now() - interval '17 days', now() - interval '16 days',
    true, now() - interval '21 days'
  from public.services s
  join public.service_packages sp on sp.service_id = s.id and sp.tier = 'standard'
  where s.title = 'Scroll-Stopping YouTube Thumbnail'
  returning id into order_id;

  insert into public.reviews (order_id, service_id, creator_id, customer_id, rating, comment, is_demo, created_at)
  select o.id, o.service_id, o.creator_id, o.customer_id, 5,
    'Our click-through rate went from 4% to 8% after switching to Priya''s thumbnails. Worth every rupee.',
    true, now() - interval '15 days'
  from public.orders o where o.id = order_id;

  -- Completed order -> logo service, basic package
  insert into public.orders (customer_id, creator_id, service_id, package_id, package_tier, package_name,
    requirements, amount_inr, platform_fee_inr, creator_share_inr, delivery_days, revisions_limit,
    status, payment_status, paid_at, accepted_at, delivered_at, completed_at, is_demo, created_at)
  select u_customer, s.creator_id, s.id, sp.id, sp.tier, sp.name,
    'Minimal logo for a home bakery called Butter & Bloom. Prefer a wordmark with a small floral mark, warm palette.',
    sp.price_inr, round(sp.price_inr * 0.15)::integer, sp.price_inr - round(sp.price_inr * 0.15)::integer,
    sp.delivery_days, sp.revisions, 'completed', 'paid',
    now() - interval '32 days', now() - interval '31 days', now() - interval '29 days', now() - interval '28 days',
    true, now() - interval '33 days'
  from public.services s
  join public.service_packages sp on sp.service_id = s.id and sp.tier = 'basic'
  where s.title = 'Modern Minimal Logo Design'
  returning id into order_id;

  insert into public.reviews (order_id, service_id, creator_id, customer_id, rating, comment, is_demo, created_at)
  select o.id, o.service_id, o.creator_id, o.customer_id, 5,
    'Karan understood our brand from a single paragraph brief. The final mark is simple and timeless.',
    true, now() - interval '27 days'
  from public.orders o where o.id = order_id;

  -- In-progress paid order (Sneha, 3-short pack)
  insert into public.orders (customer_id, creator_id, service_id, package_id, package_tier, package_name,
    requirements, amount_inr, platform_fee_inr, creator_share_inr, delivery_days, revisions_limit,
    status, payment_status, paid_at, accepted_at, is_demo, created_at)
  select u_customer, s.creator_id, s.id, sp.id, sp.tier, sp.name,
    'Three motion shorts announcing our app launch on the 15th. Brand colours: indigo and mint. Scripts attached in the thread.',
    sp.price_inr, round(sp.price_inr * 0.15)::integer, sp.price_inr - round(sp.price_inr * 0.15)::integer,
    sp.delivery_days, sp.revisions, 'in_progress', 'paid',
    now() - interval '2 days', now() - interval '1 day', true, now() - interval '3 days'
  from public.services s
  join public.service_packages sp on sp.service_id = s.id and sp.tier = 'standard'
  where s.title = 'Motion Graphics Shorts Pack'
  returning id into order_id;

  insert into public.messages (conversation_id, sender_id, body)
  select c.id, u_customer, 'Hi Sneha! Sharing the launch scripts in the next message. We would love a bold, playful tone.'
  from public.conversations c where c.order_id = order_id;

  insert into public.messages (conversation_id, sender_id, body)
  select c.id, u_sneha, 'Got it — starting on the first short today. I will share a style frame before animating.'
  from public.conversations c where c.order_id = order_id;

  -- Pending unpaid order (Arjun, pro retouch)
  insert into public.orders (customer_id, creator_id, service_id, package_id, package_tier, package_name,
    requirements, amount_inr, platform_fee_inr, creator_share_inr, delivery_days, revisions_limit,
    status, payment_status, is_demo, created_at)
  select u_customer, s.creator_id, s.id, sp.id, sp.tier, sp.name,
    'Twelve product photos of ceramic planters for our spring catalogue. Need clean backgrounds and consistent warm grading.',
    sp.price_inr, round(sp.price_inr * 0.15)::integer, sp.price_inr - round(sp.price_inr * 0.15)::integer,
    sp.delivery_days, sp.revisions, 'pending', 'unpaid', true, now() - interval '3 hours'
  from public.services s
  join public.service_packages sp on sp.service_id = s.id and sp.tier = 'standard'
  where s.title = 'Product & Lifestyle Photo Retouching';

  raise notice 'Craftsy demo data seeded.';
end
$$;
