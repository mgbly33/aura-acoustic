-- Public showroom. The owner login is configured on the site.
LOCK TABLE public."AdminUser", public."ProductModel", public."ProductOption", public."SavedConfig", public."Reservation", public."PromoCode", public."ListeningAppointment", public."ProductReview", public."SiteSetting" IN EXCLUSIVE MODE;
DO $$ BEGIN IF EXISTS (SELECT FROM public."AdminUser") OR EXISTS (SELECT FROM public."ProductModel") OR EXISTS (SELECT FROM public."ProductOption") OR EXISTS (SELECT FROM public."SavedConfig") OR EXISTS (SELECT FROM public."Reservation") OR EXISTS (SELECT FROM public."PromoCode") OR EXISTS (SELECT FROM public."ListeningAppointment") OR EXISTS (SELECT FROM public."ProductReview") OR EXISTS (SELECT FROM public."SiteSetting") THEN RAISE EXCEPTION 'Expected a fresh AURA database'; END IF; END $$;

INSERT INTO public."AdminUser" (id, email, "passwordHash", name, "createdAt") VALUES
	('cmwz04bqp0000v09od1pqze9v', 'admin@aura-audio.com', 'login-managed-by-site', 'AURA Chief Curator', '2026-11-27 13:12:42.865');












INSERT INTO public."ProductModel" (id, slug, "nameZh", "nameEn", "basePrice", "descriptionZh", "descriptionEn", "specsJson", "createdAt") VALUES
	('cmwz04bqw0001v09od3tt9ou4', 'aura-one', 'AURA One 旗舰头戴耳机', 'AURA One Spatial Headphones', 3699, '以建筑声学精度雕琢的个人聆听剧场。40mm 纯铍振膜配合 48dB 自适应降噪与航空级阳极氧化铝腔体，让每一丝空气振动忠实还原。', 'A personal acoustic theater sculpted with architectural precision. 40mm pure beryllium drivers meet 48dB adaptive ANC in a CNC anodized aluminum enclosure.', '{"driver":{"zh":"40mm 定制纯铍振膜动圈单元","en":"40mm Custom Pure Beryllium Dynamic Driver"},"anc":{"zh":"48dB 混合自适应深度降噪 (8 麦克风阵列)","en":"48dB Hybrid Adaptive ANC (8-Mic Array)"},"battery":{"zh":"60 小时连续续航 / 快充 10 分钟听 6 小时","en":"60h Playback / 10-Min Fast Charge for 6h"},"frequency":{"zh":"4 Hz – 48,000 Hz (Hi-Res 无损认证)","en":"4 Hz – 48,000 Hz (Hi-Res Lossless)"},"connectivity":{"zh":"Bluetooth 5.4 · aptX Adaptive · USB-C 32bit/384kHz DAC","en":"Bluetooth 5.4 · aptX Adaptive · USB-C 32bit/384kHz DAC"},"materials":{"zh":"航空级 6061 阳极氧化铝 · 苯胺小羊皮 · 声学微孔钛网","en":"Aerospace 6061 Anodized Aluminum · Aniline Lambskin · Acoustic Mesh"},"weight":{"zh":"312g 精密配重零压感头梁","en":"312g Balanced Zero-Pressure Architecture"}}', '2026-11-27 13:12:42.873'),
	('cmwz04br10002v09odfepr0q8', 'aura-monolith', 'AURA Monolith 全向雕塑音箱', 'AURA Monolith Acoustic Sculpture', 6499, '献给当代极简空间的 360° 全向声学雕塑。整块 CNC 金属柱体融合丹麦精织声学面料与 RoomSense 空间校准，重塑居所的声场边界。', 'A 360° omnidirectional acoustic sculpture crafted for architectural spaces. Monoblock CNC aluminum meets Kvadrat weave and RoomSense calibration.', '{"driver":{"zh":"360° 全向三分频声学阵列 (165mm 长冲程低音 + 3x 铝镁中音 + 3x 丝膜高音)","en":"360° Omnidirectional 3-Way Array (165mm Woofer + 3x Mid + 3x Silk Tweeter)"},"anc":{"zh":"空间声场实时房间声学校准 (RoomSense AI)","en":"Real-Time RoomSense AI Acoustic Calibration"},"battery":{"zh":"240W Class-D 独立功放驱动 / 交流直驱","en":"240W Discrete Class-D Amplification / AC Powered"},"frequency":{"zh":"26 Hz – 42,000 Hz (±1.5dB 基准响应)","en":"26 Hz – 42,000 Hz (±1.5dB Reference Response)"},"connectivity":{"zh":"Wi-Fi 6 · AirPlay 2 · Roon Ready · 光纤 / 平衡 XLR","en":"Wi-Fi 6 · AirPlay 2 · Roon Ready · Optical / Balanced XLR"},"materials":{"zh":"整块 CNC 铣削铝合金机身 · Kvadrat 声学织物 · 实心阳极底座","en":"Monoblock CNC Aluminum Chassis · Kvadrat Acoustic Weave · Solid Base"},"weight":{"zh":"4.8kg 高阻尼无谐振建筑声学体","en":"4.8kg High-Damping Resonance-Free Architecture"}}', '2026-11-27 13:12:42.877');






INSERT INTO public."ProductOption" (id, "productId", category, code, "labelZh", "labelEn", "hexColor", metalness, roughness, "priceDelta", "inStock", "sortOrder") VALUES
	('cmwz04br30004v09oabtdav68', 'cmwz04bqw0001v09od3tt9ou4', 'finish', 'titanium-mist', '钛雾银', 'Titanium Mist', '#D4D8DF', 0.86, 0.22, 0, true, 1),
	('cmwz04br60006v09onl1rwzr3', 'cmwz04bqw0001v09od3tt9ou4', 'finish', 'obsidian-black', '曜石黑', 'Obsidian Black', '#2B2E35', 0.8, 0.28, 0, true, 2),
	('cmwz04br80008v09o0oyn0auj', 'cmwz04bqw0001v09od3tt9ou4', 'finish', 'sage-moss', '鼠尾草绿', 'Sage Moss', '#8B9C8D', 0.74, 0.3, 200, true, 3),
	('cmwz04bra000av09oyg6s5cz8', 'cmwz04bqw0001v09od3tt9ou4', 'finish', 'warm-terracotta', '暖陶铜', 'Warm Terracotta', '#C87858', 0.84, 0.24, 300, true, 4),
	('cmwz04brd000cv09ogbsqc9lm', 'cmwz04bqw0001v09od3tt9ou4', 'finish', 'champagne-gold', '香槟浅金', 'Champagne Gold', '#D5C2A5', 0.88, 0.22, 400, true, 5),
	('cmwz04brg000ev09oc3pmq0ut', 'cmwz04bqw0001v09od3tt9ou4', 'cushion', 'lambskin-charcoal', '苯胺小羊皮 · 深炭', 'Aniline Lambskin · Charcoal', '#2C2E34', 0.05, 0.76, 0, true, 1),
	('cmwz04bri000gv09ohacdf7j5', 'cmwz04bqw0001v09od3tt9ou4', 'cushion', 'lambskin-sand', '苯胺小羊皮 · 暖沙', 'Aniline Lambskin · Warm Sand', '#D4C3AE', 0.05, 0.74, 200, true, 2),
	('cmwz04brj000iv09oyjiu32c6', 'cmwz04bqw0001v09od3tt9ou4', 'cushion', 'lambskin-cognac', '苯胺小羊皮 · 干邑棕', 'Aniline Lambskin · Cognac', '#8A5236', 0.06, 0.7, 280, true, 3),
	('cmwz04brl000kv09os1t4z3ne', 'cmwz04bqw0001v09od3tt9ou4', 'cushion', 'kvadrat-weave', 'Kvadrat 声学精织面料', 'Kvadrat Acoustic Weave', '#767B83', 0.02, 0.9, 350, true, 4),
	('cmwz04brm000mv09o400n0w8m', 'cmwz04bqw0001v09od3tt9ou4', 'accessory', 'balanced-cable', '4.4mm 平衡单晶铜发烧线', '4.4mm Balanced OCC Cable', '#3A3D45', 0.6, 0.4, 499, true, 1),
	('cmwz04bro000ov09o0epxqd98', 'cmwz04bqw0001v09od3tt9ou4', 'accessory', 'magnetic-stand', '磁吸阳极氧化铝合金底座', 'Magnetic Anodized Aluminum Stand', '#B8BDC6', 0.85, 0.25, 699, true, 2),
	('cmwz04brq000qv09oldneyall', 'cmwz04bqw0001v09od3tt9ou4', 'accessory', 'leather-case', '定制全粒面皮质便携盒', 'Bespoke Full-Grain Leather Case', '#4A3830', 0.1, 0.72, 599, true, 3),
	('cmwz04brr000sv09oh0lv2nd3', 'cmwz04bqw0001v09od3tt9ou4', 'accessory', 'dac-dongle', 'AURA 32bit 参考级便携解码耳放', 'AURA 32bit Reference USB-C DAC', '#2B2E35', 0.9, 0.2, 799, true, 4),
	('cmwz04brt000uv09oemb7a2zr', 'cmwz04br10002v09odfepr0q8', 'finish', 'titanium-mist', '钛雾银', 'Titanium Mist', '#D4D8DF', 0.86, 0.22, 0, true, 1),
	('cmwz04bru000wv09of2qz9rhh', 'cmwz04br10002v09odfepr0q8', 'finish', 'obsidian-black', '曜石黑', 'Obsidian Black', '#2B2E35', 0.8, 0.28, 0, true, 2),
	('cmwz04brw000yv09ozsbjfho6', 'cmwz04br10002v09odfepr0q8', 'finish', 'sage-moss', '鼠尾草绿', 'Sage Moss', '#8B9C8D', 0.74, 0.3, 200, true, 3),
	('cmwz04bry0010v09o7dfab17w', 'cmwz04br10002v09odfepr0q8', 'finish', 'warm-terracotta', '暖陶铜', 'Warm Terracotta', '#C87858', 0.84, 0.24, 300, true, 4),
	('cmwz04bs00012v09o1pp91989', 'cmwz04br10002v09odfepr0q8', 'finish', 'champagne-gold', '香槟浅金', 'Champagne Gold', '#D5C2A5', 0.88, 0.22, 400, true, 5),
	('cmwz04bs20014v09oxec3nypc', 'cmwz04br10002v09odfepr0q8', 'cushion', 'kvadrat-graphite', 'Kvadrat 精织声学网罩 · 石墨灰', 'Kvadrat Acoustic Grille · Graphite', '#363940', 0.04, 0.88, 0, true, 1),
	('cmwz04bs40016v09os8y4bfjy', 'cmwz04br10002v09odfepr0q8', 'cushion', 'kvadrat-oatmeal', 'Kvadrat 精织声学网罩 · 燕麦白', 'Kvadrat Acoustic Grille · Oatmeal', '#DDD6CB', 0.04, 0.86, 280, true, 2),
	('cmwz04bs60018v09o3d58o17i', 'cmwz04br10002v09odfepr0q8', 'cushion', 'walnut-lamella', '北美熏蒸胡桃木声学格栅', 'Smoked Walnut Acoustic Lamella', '#6E4F3A', 0.08, 0.68, 580, true, 3),
	('cmwz04bs8001av09o3jexhkxu', 'cmwz04br10002v09odfepr0q8', 'accessory', 'xlr-interconnect', '双屏蔽平衡 XLR 发烧信号线', 'Shielded Balanced XLR Interconnect', '#2D3037', 0.7, 0.35, 599, true, 1),
	('cmwz04bsa001cv09oo6tl0gbr', 'cmwz04br10002v09odfepr0q8', 'accessory', 'isolation-plinth', 'CNC 钛灰减震声学隔离底座', 'CNC Titanium Isolation Plinth', '#9EA3AC', 0.88, 0.22, 899, true, 2),
	('cmwz04bsb001ev09omf46co9g', 'cmwz04br10002v09odfepr0q8', 'accessory', 'remote-puck', '无级阻尼铝制无线旋钮控制器', 'Machined Aluminum Wireless Dial', '#D4D8DF', 0.9, 0.2, 799, true, 3);






INSERT INTO public."ProductReview" (id, "productId", "authorName", "authorTitle", city, rating, "soundstageScore", "ancScore", "craftScore", "titleZh", "titleEn", "bodyZh", "bodyEn", verified, "createdAt") VALUES
	('cmwz04bsy001tv09ojgb87cqz', 'cmwz04bqw0001v09od3tt9ou4', '沈砚声', '母带混音工程师 · 柏林 / 上海', 'Shanghai', 5, 98, 97, 99, '无线降噪耳机里罕见的纯铍振膜瞬态解析', 'Rare Pure-Beryllium Transient Speed in a Wireless ANC Flagship', '在长途洲际航班上开启 48dB 自适应降噪后，低频引擎轰鸣几乎瞬间退场，但弦乐泛音与大厅空气感丝毫没有发闷。CNC 阳极氧化铝转轴的阻尼手感完全对标瑞士精密仪器。', 'At 35,000ft the 48dB adaptive ANC erases turbine rumble without suffocating string harmonics. The CNC hinge damping feels closer to a Swiss horological piece than consumer electronics.', true, '2026-11-27 13:12:42.946'),
	('cmwz04bsy001uv09oxqkc8u3h', 'cmwz04bqw0001v09od3tt9ou4', 'Henrik Lindholm', 'Industrial Architect · Studio Nord', 'Copenhagen', 5, 96, 95, 100, '暖陶铜与暖沙小羊皮：值得摆在建筑模型旁的声学器物', 'Warm Terracotta & Sand Lambskin: Architectural Sculpture You Wear', '在 3D 工坊定制的暖陶铜配激光镌刻铭牌，实物色泽比渲染图更具矿石温润感。连续佩戴 5 小时审图依然零压头感。', 'Commissioned Warm Terracotta with custom laser engraving in 3D Studio—the bead-blasted anodized finish carries a quiet mineral warmth in natural daylight.', true, '2026-11-27 13:12:42.946'),
	('cmwz04bsy001vv09ojfmp8wif', 'cmwz04br10002v09odfepr0q8', '顾知遥', '独立画廊主理人', 'Beijing', 5, 99, 96, 99, '胡桃木格栅与 360° 声场让 80㎡ 展厅拥有皇帝位', 'Smoked Walnut Lamella & 360° Stage Fill an 80m² Gallery Effortlessly', 'RoomSense 校准完成只需 20 秒，无论站在空间哪个角落，大提琴低频下潜与人声结像都惊人地均匀自然。', 'RoomSense room calibration finished in 20 seconds—cello weight and vocal imaging stay remarkably holographic no matter where guests stand.', true, '2026-11-27 13:12:42.946');






INSERT INTO public."PromoCode" (id, code, "labelZh", "labelEn", "discountAmount", "minOrderAmount", active, "createdAt") VALUES
	('cmwz04bsd001fv09opub6a7bh', 'AURA2026', '2026 旗舰首发礼遇 · 立减 ¥300', '2026 Flagship Launch Privilege · ¥300 Off', 300, 3000, true, '2026-11-27 13:12:42.925'),
	('cmwz04bsg001gv09obqfhhpqv', 'VIPSTUDIO', '私享黑卡定制礼券 · 立减 ¥500', 'Private Studio VIP Credit · ¥500 Off', 500, 4500, true, '2026-11-27 13:12:42.928');






INSERT INTO public."SavedConfig" (id, "shareCode", "productId", "selectedJson", "engravingText", "engravingFont", "creatorName", "isPublic", upvotes, "totalPrice", "createdAt") VALUES
	('cmwz04bsi001iv09o67vgw7y8', 'AUR-7K9P', 'cmwz04bqw0001v09od3tt9ou4', '{"finish":"titanium-mist","cushion":"lambskin-charcoal","accessories":["magnetic-stand"]}', 'STUDIO 01', 'mono', 'M. Lindqvist · Copenhagen', true, 142, 4398, '2026-11-21 13:12:42.927'),
	('cmwz04bsl001kv09oy7o749xx', 'AUR-3M2X', 'cmwz04bqw0001v09od3tt9ou4', '{"finish":"warm-terracotta","cushion":"lambskin-sand","accessories":["balanced-cable","leather-case"]}', 'LIN.CHEN', 'serif', '林辰 · 上海静安', true, 118, 5297, '2026-11-22 13:12:42.927'),
	('cmwz04bsn001mv09o1ekz04th', 'AUR-9V4Q', 'cmwz04br10002v09odfepr0q8', '{"finish":"obsidian-black","cushion":"walnut-lamella","accessories":["remote-puck"]}', 'ATELIER SH', 'sans', '周序言 · 建筑声学室', true, 96, 7878, '2026-11-23 13:12:42.927'),
	('cmwz04bsp001ov09o1k91yvnx', 'AUR-5R8T', 'cmwz04bqw0001v09od3tt9ou4', '{"finish":"sage-moss","cushion":"kvadrat-weave","accessories":["leather-case"]}', 'NORDIC AIR', 'mono', 'Sora Takahashi · Tokyo', true, 84, 4848, '2026-11-25 13:12:42.927'),
	('cmwz04bsq001qv09o0mjm8km5', 'AUR-2C6N', 'cmwz04br10002v09odfepr0q8', '{"finish":"champagne-gold","cushion":"kvadrat-oatmeal","accessories":["isolation-plinth","remote-puck"]}', 'K.SATO', 'serif', 'Kenji Sato · Aoyama', true, 109, 8877, '2026-11-26 13:12:42.927'),
	('cmwz04bss001sv09opdbufxj5', 'AUR-8W4L', 'cmwz04bqw0001v09od3tt9ou4', '{"finish":"champagne-gold","cushion":"lambskin-cognac","accessories":["magnetic-stand","dac-dongle"]}', 'OPUS NO.9', 'serif', 'Claire Moreau · Paris', true, 131, 5877, '2026-11-26 13:12:42.927');












INSERT INTO public."SiteSetting" (key, "valueJson", "updatedAt") VALUES
	('announcement', '{"zh":"2026 冬季限定「香槟浅金 / 暖陶铜」批次开放预订 · 输入优惠码 AURA2026 立减 ¥300","en":"2026 Winter Batch \"Champagne Gold / Warm Terracotta\" Now Open · Code AURA2026 for ¥300 Off","active":true}', '2026-11-27 13:12:42.949'),
	('hero', '{"eyebrowZh":"ARCHITECTURAL ACOUSTICS · 2026 旗舰声学典藏","eyebrowEn":"ARCHITECTURAL ACOUSTICS · 2026 FLAGSHIP EDITION","titleZh":"以建筑精度，雕琢寂静与声场","titleEn":"Sculpting Silence with Architectural Precision","subtitleZh":"40mm 纯铍振膜、48dB 自适应混合降噪与 5 轴 CNC 航空级阳极氧化铝腔体。在 AURA Studio 实时透视内部结构，定制您的专属声学器物。","subtitleEn":"40mm pure beryllium drivers, 48dB adaptive hybrid ANC, and 5-axis CNC aerospace aluminum. Inspect exploded internals and commission yours in AURA Studio.","launchCountdown":"2026-12-31T23:59:59+08:00"}', '2026-11-27 13:12:42.952'),
	('delivery', '{"standardLeadZh":"5–7 个工作日定制排产发货","standardLeadEn":"5–7 business days bespoke assembly","engravedLeadZh":"7–10 个工作日含激光镌刻与声学复测","engravedLeadEn":"7–10 business days with laser engraving & calibration"}', '2026-11-27 13:12:42.953');
