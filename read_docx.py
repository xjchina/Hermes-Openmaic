import zipfile, re, sys

# 读取第一个文档
with zipfile.ZipFile('e:/hermes+openmaic/互动课堂teacher-X.docx') as z:
    with z.open('word/document.xml') as f:
        content = f.read().decode('utf-8')
texts = re.findall(r'<w:t[^>]*>([^<]+)</w:t>', content)
with open('e:/hermes+openmaic/doc1_output.txt', 'w', encoding='utf-8') as f:
    for t in texts:
        if t.strip():
            f.write(t + '\n')

# 读取第二个文档
with zipfile.ZipFile('e:/hermes+openmaic/教师个人AI搭建宣传1.0版.docx') as z:
    with z.open('word/document.xml') as f:
        content = f.read().decode('utf-8')
texts = re.findall(r'<w:t[^>]*>([^<]+)</w:t>', content)
with open('e:/hermes+openmaic/doc2_output.txt', 'w', encoding='utf-8') as f:
    for t in texts:
        if t.strip():
            f.write(t + '\n')

print("Done")
