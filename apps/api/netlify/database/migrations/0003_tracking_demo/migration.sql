-- The public tracking button uses this synthetic reservation.
INSERT INTO public."Reservation"
  (id, "orderNo", "savedConfigId", "customerName", "customerEmail", "customerPhone",
   "shippingCity", status, "totalPrice", "createdAt", "updatedAt")
SELECT 'aura-public-tracking-demo', 'RES-20261127-001', id, 'Showroom Demo',
       'demo@aura-audio.com', '', '', 'PRODUCTION', "totalPrice", CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM public."SavedConfig"
WHERE "shareCode" = 'AUR-7K9P'
ON CONFLICT ("orderNo") DO NOTHING;
