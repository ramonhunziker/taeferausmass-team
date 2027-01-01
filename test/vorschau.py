"""Baut die Vorschau ohne Konten als eine einzige Datei. Aufruf: python3 test/vorschau.py ziel.html"""
import re,sys,pathlib
R=pathlib.Path(__file__).resolve().parent.parent;rd=lambda f:(R/f).read_text('utf-8')
h=rd('index.html');h=re.sub(r'<meta http-equiv="Content-Security-Policy"[^>]*>\n|<link rel="(manifest|icon|apple-touch-icon)"[^>]*>\n?','',h)
h=h.replace('<title>Täferausmass</title>','<title>Täferausmass Team (Vorschau)</title>\n<meta name="claude:search" content="Vorschau der Team-Version vom Täferausmass: Wände, Decken und Böden mit Fenstern und Türen ausmessen, am Handy als Massliste oder am Tablet in der Zeichnung. Umschalten zwischen Chef und Kollege, Projekt kontrollieren und freigeben, danach Bestellung und Zuschnitt. Ausmassblatt für Schreiner und Zimmerleute.">')
css=re.sub(r'@font-face\{[^}]*\}\n','',rd('app.css'))+rd('team.css')
h=h.replace('<link rel="stylesheet" href="app.css"><link rel="stylesheet" href="team.css">','<link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;600;700&family=Barlow:wght@400;500;600&display=swap" rel="stylesheet">\n<style>'+css+'</style>')
V={'vendor/jspdf.umd.min.js':'https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js','vendor/jspdf.plugin.autotable.min.js':'https://cdn.jsdelivr.net/npm/jspdf-autotable@3.8.2/dist/jspdf.plugin.autotable.min.js','vendor/exceljs.min.js':'https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js'}
def inl(m):
    s="window.TAEFER={url:'',key:'',ohneSW:true};" if m[1]=='config.js' else rd(m[1])
    for a,b in V.items(): s=s.replace("'"+a+"'","'"+b+"'")
    assert '</script' not in s.lower(),m[1]
    return '<script>\n'+s+'</script>'
h=re.sub(r'<script src="([^"]+)"></script>',inl,h);pathlib.Path(sys.argv[1]).write_text(h,'utf-8')
