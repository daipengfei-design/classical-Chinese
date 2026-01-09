SET NAMES utf8mb4;
USE classical_chinese;
SET FOREIGN_KEY_CHECKS=0;
TRUNCATE TABLE authors;
TRUNCATE TABLE poems;
SET FOREIGN_KEY_CHECKS=1;
INSERT INTO authors (id, name, intro, dynasty) VALUES ('libai-id', '李白', '唐代伟大的浪漫主义诗人，被后人誉为“诗仙”。', '唐');
INSERT INTO poems (id, title, author, paragraphs, strains, dynasty, type) VALUES 
('jingyese-id', '静夜思', '李白', '["床前明月光", "疑是地上霜", "举头望明月", "低头思故乡"]', '["平平平仄平", "平仄仄仄平", "仄平仄平仄", "平平平仄平"]', '唐', 'poetry'),
('jiangjinjiu-id', '将进酒', '李白', '["君不见黄河之水天上来，奔流到海不复回。", "君不见高堂明镜悲白发，朝如青丝暮成雪。"]', '[]', '唐', 'poetry');