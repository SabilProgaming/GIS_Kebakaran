with open('script.js', 'r', encoding='utf-8') as f:
    content = f.read()

target = "<li>Nyalakan <b>Modul 4</b> dan turunkan unit Eskavator untuk menggali parit sekat bakar di luar radius klaster api ini guna memotong rambatan lahan.</li>"
replacement = "<li>Nyalakan <b>Modul 4</b> untuk mengerahkan unit Eskavator dan Buldoser dari Pool Alat Berat terdekat guna memotong rambatan lahan.</li>"

content = content.replace(target, replacement)
with open('script.js', 'w', encoding='utf-8') as f:
    f.write(content)
