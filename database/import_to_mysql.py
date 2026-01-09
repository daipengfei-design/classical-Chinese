import json
import os
import pymysql
import glob

# 数据库配置
DB_CONFIG = {
    "host": "localhost",
    "user": "root",
    "password": "123456",
    "charset": "utf8mb4",
}

def execute_sql_file(cursor, file_path):
    print(f"执行 SQL 文件: {file_path}")
    with open(file_path, 'r', encoding='utf-8') as f:
        sql_content = f.read()
        # 简单的按分号分割 SQL 语句，注意处理注释和复杂情况
        statements = sql_content.split(';')
        for statement in statements:
            if statement.strip():
                cursor.execute(statement)

def import_authors(cursor, file_path, dynasty):
    if not os.path.exists(file_path):
        print(f"作者文件不存在: {file_path}")
        return
    print(f"导入作者数据: {file_path}")
    with open(file_path, 'r', encoding='utf-8') as f:
        authors = json.load(f)
        for author in authors:
            # 不同文件的字段名可能不同
            name = author.get('name') or author.get('author')
            desc = author.get('desc') or author.get('description') or author.get('intro', '')
            author_id = author.get('id', f"{dynasty}-{name}")
            
            sql = "INSERT INTO authors (id, name, intro, dynasty) VALUES (%s, %s, %s, %s) ON DUPLICATE KEY UPDATE name=VALUES(name), intro=VALUES(intro)"
            cursor.execute(sql, (author_id, name, desc, dynasty))

def import_poems(cursor, file_pattern, dynasty, poem_type, strains_dir=None):
    files = glob.glob(file_pattern)
    print(f"找到 {len(files)} 个作品文件，类型: {poem_type}, 朝代: {dynasty}")
    
    for file_path in files:
        # print(f"正在导入: {file_path}")
        with open(file_path, 'r', encoding='utf-8') as f:
            poems = json.load(f)
            
            # 如果有平仄数据，尝试加载
            strains_data = None
            if strains_dir:
                base_name = os.path.basename(file_path)
                strains_path = os.path.join(strains_dir, base_name)
                if os.path.exists(strains_path):
                    with open(strains_path, 'r', encoding='utf-8') as sf:
                        strains_data = json.load(sf)
            
            for i, poem in enumerate(poems):
                # 获取基本字段
                title = poem.get('title', '')
                author = poem.get('author', '')
                paragraphs = json.dumps(poem.get('paragraphs', poem.get('content', [])), ensure_ascii=False)
                rhythmic = poem.get('rhythmic', '')
                poem_id = poem.get('id', f"{dynasty}-{poem_type}-{title}-{author}-{i}")
                
                # 获取平仄
                strains = "[]"
                if strains_data and i < len(strains_data):
                    strains = json.dumps(strains_data[i].get('strains', []), ensure_ascii=False)
                
                sql = "INSERT INTO poems (id, title, author, paragraphs, strains, rhythmic, dynasty, type) VALUES (%s, %s, %s, %s, %s, %s, %s, %s) ON DUPLICATE KEY UPDATE title=VALUES(title), author=VALUES(author), paragraphs=VALUES(paragraphs), strains=VALUES(strains), rhythmic=VALUES(rhythmic)"
                cursor.execute(sql, (poem_id, title, author, paragraphs, strains, rhythmic, dynasty, poem_type))

def main():
    conn = pymysql.connect(**DB_CONFIG)
    try:
        with conn.cursor() as cursor:
            # 1. 执行初始化 SQL
            execute_sql_file(cursor, "database/init.sql")
            conn.select_db("chinese_poetry")
            
            base_dir = "chinese-poetry-master"
            
            # 2. 导入唐诗
            import_authors(cursor, os.path.join(base_dir, "全唐诗/authors.tang.json"), "唐")
            import_poems(cursor, os.path.join(base_dir, "全唐诗/poet.tang.*.json"), "唐", "poetry")
            
            # 3. 导入宋诗
            import_authors(cursor, os.path.join(base_dir, "全唐诗/authors.song.json"), "宋")
            # 宋诗有平仄数据
            strains_dir = os.path.join(base_dir, "strains/json")
            import_poems(cursor, os.path.join(base_dir, "全唐诗/poet.song.*.json"), "宋", "poetry", strains_dir)
            
            # 4. 导入宋词
            import_authors(cursor, os.path.join(base_dir, "宋词/author.song.json"), "宋")
            import_poems(cursor, os.path.join(base_dir, "宋词/ci.song.*.json"), "宋", "ci")
            
            # 5. 导入元曲
            import_poems(cursor, os.path.join(base_dir, "元曲/yuanqu.json"), "元", "yuanqu")
            
            # 6. 其他文集
            import_poems(cursor, os.path.join(base_dir, "曹操诗集/caocao.json"), "汉", "poetry")
            import_poems(cursor, os.path.join(base_dir, "楚辞/chuci.json"), "先秦", "chuci")
            import_poems(cursor, os.path.join(base_dir, "纳兰性德/纳兰性德诗集.json"), "清", "poetry")
            import_poems(cursor, os.path.join(base_dir, "诗经/shijing.json"), "先秦", "shijing")
            import_poems(cursor, os.path.join(base_dir, "论语/lunyu.json"), "先秦", "lunyu")
            import_poems(cursor, os.path.join(base_dir, "幽梦影/youmengying.json"), "清", "prose")
            
            # 五代诗词
            import_poems(cursor, os.path.join(base_dir, "五代诗词/huajianji/*.json"), "五代", "ci")
            import_poems(cursor, os.path.join(base_dir, "五代诗词/nantang/poetrys.json"), "五代", "poetry")

            conn.commit()
            print("数据导入完成！")
            
    except Exception as e:
        print(f"发生错误: {e}")
        conn.rollback()
    finally:
        conn.close()

if __name__ == "__main__":
    main()
