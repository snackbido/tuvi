-- Bán thêm bài luận theo cung. Bài theo cung không gắn với năm xem: view_year = 0.
ALTER TABLE orders DROP CONSTRAINT orders_parts_check;
ALTER TABLE orders ADD CONSTRAINT orders_parts_check CHECK (cardinality(parts) > 0 AND (
  (view_year <> 0 AND parts <@ ARRAY['dai_han', 'tieu_han', 'luu_nien'])
  OR (view_year = 0 AND parts <@ ARRAY['cung_menh', 'cung_phu_mau', 'cung_phuc_duc', 'cung_dien_trach', 'cung_quan_loc', 'cung_no_boc',
    'cung_thien_di', 'cung_tat_ach', 'cung_tai_bach', 'cung_tu_tuc', 'cung_phu_the', 'cung_huynh_de'])));

ALTER TABLE entitlements DROP CONSTRAINT entitlements_part_check;
ALTER TABLE entitlements ADD CONSTRAINT entitlements_part_check CHECK (part IN ('dai_han', 'tieu_han', 'luu_nien',
  'cung_menh', 'cung_phu_mau', 'cung_phuc_duc', 'cung_dien_trach', 'cung_quan_loc', 'cung_no_boc',
  'cung_thien_di', 'cung_tat_ach', 'cung_tai_bach', 'cung_tu_tuc', 'cung_phu_the', 'cung_huynh_de'));

ALTER TABLE readings DROP CONSTRAINT readings_part_check;
ALTER TABLE readings ADD CONSTRAINT readings_part_check CHECK (part IN ('dai_han', 'tieu_han', 'luu_nien',
  'cung_menh', 'cung_phu_mau', 'cung_phuc_duc', 'cung_dien_trach', 'cung_quan_loc', 'cung_no_boc',
  'cung_thien_di', 'cung_tat_ach', 'cung_tai_bach', 'cung_tu_tuc', 'cung_phu_the', 'cung_huynh_de'));
