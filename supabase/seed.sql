-- Seed data — safe to re-run against a fresh database. Everything here is
-- editable afterwards from the admin dashboard; nothing here is hard-coded
-- into the app itself except where the spec explicitly requires it
-- (the homepage "Selected Work" strip, which is intentionally code-only).

insert into services (name, description, price, duration_minutes, is_active, sort_order) values
  ('Saç Kesimi', 'Yüz hattınıza ve saç yapınıza göre kişiselleştirilmiş kesim.', 800, 45, true, 1),
  ('Saç Rengi', 'Kalıcı boya, dip boyası ve combé/balyaj uygulamaları.', 1800, 120, true, 2),
  ('Keratin Bakım', 'Pürüzsüz, canlı ve dayanıklı sonuç için keratin bakım.', 3500, 150, true, 3),
  ('Fön & Şekillendirme', 'Günlük veya özel gün için profesyonel fön.', 500, 40, true, 4),
  ('Gelin & Özel Gün Saçı', 'Prova dahil, özel güne özel saç tasarımı.', 4500, 120, true, 5),
  ('Bakım Kürü', 'Yıpranmış saçlar için yoğun onarıcı bakım.', 900, 45, true, 6)
on conflict do nothing;

insert into site_settings (key, value) values
  ('business_name', 'San Kuaför Bahçeşehir'),
  ('brand_name', 'San Coiffure'),
  ('phone', '+90 532 419 29 33'),
  ('whatsapp', '+905324192933'),
  ('address_line_1', 'Koza Mahallesi, 1638. Sokak'),
  ('address_line_2', 'Crown Deluxe Çarşı Dükkanları'),
  ('district', 'Bahçeşehir, Esenyurt'),
  ('city', 'İstanbul'),
  ('postal_code', '34538'),
  ('google_maps_url', 'https://www.google.com/maps/search/?api=1&query=San+Kuaf%C3%B6r+Bah%C3%A7e%C5%9Fehir+Esenyurt+%C4%B0stanbul'),
  ('instagram_url', 'https://www.instagram.com/'),
  ('hours_note', 'Pazar günleri kapalıyız'),
  ('seo_title', 'San Kuaför Bahçeşehir | San Coiffure'),
  ('seo_description', 'Bahçeşehir''de saç kesimi, renklendirme ve keratin bakımında butik kuaför deneyimi.')
on conflict (key) do nothing;
