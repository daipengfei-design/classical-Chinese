SET NAMES utf8mb4;
USE classical_chinese;
SET FOREIGN_KEY_CHECKS=0;
TRUNCATE TABLE authors;
TRUNCATE TABLE poems;
SET FOREIGN_KEY_CHECKS=1;
INSERT INTO authors (id, name, intro, dynasty) VALUES ('libai-id', '李白', '唐代伟大的浪漫主义诗人，被后人誉为“诗仙”。', '唐');
INSERT INTO authors (id, name, intro, dynasty) VALUES ('dufu-id', '杜甫', '唐代伟大的现实主义诗人，被后人誉为“诗圣”。', '唐');
INSERT INTO authors (id, name, intro, dynasty) VALUES ('baijuyi-id', '白居易', '唐代伟大的现实主义诗人，唐代三大诗人之一。', '唐');

-- 插入测试诗词数据
INSERT INTO poems (id, title, author, paragraphs, dynasty, type) VALUES 
('jiangjinjiu-id', '将进酒', '李白', '["君不见黄河之水天上来，奔流到海不复回。","君不见高堂明镜悲白发，朝如青丝暮成雪。"]', '唐', 'poetry'),
('jingyese-id', '静夜思', '李白', '["床前明月光","疑是地上霜","举头望明月","低头思故乡"]', '唐', 'poetry'),
('wanglushanpubu-id', '望庐山瀑布', '李白', '["日照香炉生紫烟，遥看瀑布挂前川。","飞流直下三千尺，疑是银河落九天。"]', '唐', 'poetry'),
('chunwang-id', '春望', '杜甫', '["国破山河在，城春草木深。","感时花溅泪，恨别鸟惊心。","烽火连三月，家书抵万金。","白头搔更短，浑欲不胜簪。"]', '唐', 'poetry'),
('jueju-id', '绝句', '杜甫', '["两个黄鹂鸣翠柳，一行白鹭上青天。","窗含西岭千秋雪，门泊东吴万里船。"]', '唐', 'poetry'),
('fugeterancientgrass-id', '赋得古原草送别', '白居易', '["离离原上草，一岁一枯荣。","野火烧不尽，春风吹又生。","远芳侵古道，晴翠接荒城。","又送王孙去，萋萋满别情。"]', '唐', 'poetry'),
('chiming-id', '池上', '白居易', '["小娃撑小艇，偷采白莲回。","不解藏踪迹，浮萍一道开。"]', '唐', 'poetry');