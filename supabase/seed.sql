-- Craftsy seed: the service categories shown across the marketplace.
-- Safe to re-run. Sample creators, services, orders and reviews live in
-- supabase/seed-demo.sql (optional, requires demo accounts).

insert into public.categories (id, slug, name, description, icon, sort_order, is_demo)
values
  ('40000000-0000-4000-8000-000000000001', 'video-editing', 'Video Editing',
   'Long-form YouTube videos, podcasts and brand films, edited end to end.', 'Film', 1, true),
  ('40000000-0000-4000-8000-000000000002', 'reels-shorts', 'Reels & Shorts',
   'Vertical edits, motion graphics and ad creatives built to stop the scroll.', 'Clapperboard', 2, true),
  ('40000000-0000-4000-8000-000000000003', 'graphic-design', 'Graphic Design',
   'Brand identities, posters and print-ready marketing collateral.', 'Palette', 3, true),
  ('40000000-0000-4000-8000-000000000004', 'youtube-thumbnails', 'YouTube Thumbnails',
   'High-contrast thumbnails designed to win the click on YouTube.', 'MonitorPlay', 4, true),
  ('40000000-0000-4000-8000-000000000005', 'photo-editing', 'Photo Editing',
   'Retouching, colour grading and clean-ups for product and people.', 'Image', 5, true),
  ('40000000-0000-4000-8000-000000000006', 'logo-design', 'Logo Design',
   'Distinctive, timeless logo marks with complete brand files.', 'PenTool', 6, true),
  ('40000000-0000-4000-8000-000000000007', 'social-media-design', 'Social Media Design',
   'Post packs, carousels and story templates for a consistent feed.', 'Share2', 7, true)
on conflict (slug) do update
set
  name = excluded.name,
  description = excluded.description,
  icon = excluded.icon,
  sort_order = excluded.sort_order;
