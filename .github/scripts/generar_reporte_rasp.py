import os, json, subprocess
from datetime import datetime

fecha = datetime.now().strftime('%d/%m/%Y %H:%M:%S UTC')
commit = os.environ.get('GITHUB_SHA', 'N/A')[:7]
branch = os.environ.get('GITHUB_REF_NAME', 'N/A')
actor  = os.environ.get('GITHUB_ACTOR', 'N/A')

# ---------- Checks RASP ----------
checks = []

def check(nombre, descripcion, cmd_verify, esperado, recomendacion):
    try:
        result = subprocess.run(cmd_verify, shell=True, capture_output=True, text=True, timeout=15)
        output = (result.stdout + result.stderr).strip()
        passed = esperado in output
        checks.append({
            'nombre': nombre,
            'descripcion': descripcion,
            'status': 'PASS' if passed else 'WARN',
            'output': output[:200] if output else '(sin salida)',
            'recomendacion': recomendacion
        })
    except Exception as e:
        checks.append({
            'nombre': nombre,
            'descripcion': descripcion,
            'status': 'WARN',
            'output': str(e)[:200],
            'recomendacion': recomendacion
        })

# RASP-F01: axios instalado (manejo seguro de peticiones HTTP)
check(
    'RASP-F01',
    'axios instalado para peticiones HTTP seguras',
    'node -e "require(\'axios\'); console.log(\'OK\')" 2>/dev/null',
    'OK',
    'Instalar axios: npm install axios'
)

# RASP-F02: jsonwebtoken disponible
check(
    'RASP-F02',
    'jsonwebtoken disponible en dependencias',
    'node -e "require(\'jsonwebtoken\'); console.log(\'OK\')" 2>/dev/null',
    'OK',
    'Instalar jsonwebtoken: npm install jsonwebtoken'
)

# RASP-F03: Sin secretos hardcodeados en src/
check(
    'RASP-F03',
    'Sin secretos hardcodeados en src/',
    'grep -r "sk_live\\|sk_test\\|SECRET=\\|PASSWORD=" src/ --include="*.ts" --include="*.tsx" 2>/dev/null | grep -v "process.env" | wc -l',
    '0',
    'Mover todos los secretos a variables de entorno (.env)'
)

# RASP-F04: Variables de entorno usando VITE_ prefix
check(
    'RASP-F04',
    'Variables de entorno con prefijo VITE_ (no expuestas directamente)',
    'grep -r "import\\.meta\\.env\\." src/ --include="*.ts" --include="*.tsx" 2>/dev/null | grep -v "VITE_" | wc -l',
    '0',
    'Usar solo variables VITE_ para exponer env al cliente'
)

# RASP-F05: No uso de eval() en src/
check(
    'RASP-F05',
    'Sin uso de eval() en codigo fuente',
    'grep -r "\\beval(" src/ --include="*.ts" --include="*.tsx" 2>/dev/null | wc -l',
    '0',
    'Eliminar cualquier uso de eval() — riesgo de XSS'
)

# RASP-F06: dangerouslySetInnerHTML no usado sin sanitizar
check(
    'RASP-F06',
    'dangerouslySetInnerHTML no presente en componentes',
    'grep -r "dangerouslySetInnerHTML" src/ --include="*.tsx" --include="*.jsx" 2>/dev/null | wc -l',
    '0',
    'Si es necesario, usar DOMPurify para sanitizar el HTML antes de renderizar'
)

# RASP-F07: localStorage keys de autenticacion usan prefijo del proyecto
check(
    'RASP-F07',
    'localStorage usa prefijo pierreposteria_ para tokens',
    'grep -r "pierreposteria_token\\|pierreposteria_current_user" src/ --include="*.ts" --include="*.tsx" 2>/dev/null | wc -l',
    '',  # cualquier numero > 0 indica que se usa el prefijo correcto
    'Usar siempre el prefijo pierreposteria_ para keys de localStorage'
)

# Ajustar check RASP-F07 manualmente (queremos > 0, no == 0)
try:
    result = subprocess.run(
        'grep -r "pierreposteria_token\\|pierreposteria_current_user" src/ --include="*.ts" --include="*.tsx" 2>/dev/null | wc -l',
        shell=True, capture_output=True, text=True, timeout=15
    )
    count = int(result.stdout.strip() or '0')
    checks[-1]['status'] = 'PASS' if count > 0 else 'WARN'
    checks[-1]['output'] = f"Referencias encontradas: {count}"
except:
    pass

# RASP-F08: Content Security Policy configurado en index.html o vite.config
check(
    'RASP-F08',
    'Content-Security-Policy o meta tag CSP presente',
    'grep -r "Content-Security-Policy\\|content-security-policy" index.html vite.config.ts vite.config.js 2>/dev/null | wc -l',
    '',
    'Agregar meta tag CSP en index.html o configurar headers en vercel.json'
)
try:
    result = subprocess.run(
        'grep -r "Content-Security-Policy\\|content-security-policy" index.html vite.config.ts vite.config.js 2>/dev/null | wc -l',
        shell=True, capture_output=True, text=True, timeout=15
    )
    count = int(result.stdout.strip() or '0')
    checks[-1]['status'] = 'PASS' if count > 0 else 'WARN'
    checks[-1]['output'] = f"Configuraciones CSP encontradas: {count}"
except:
    pass

# ---------- Estadisticas ----------
total = len(checks)
passed = sum(1 for c in checks if c['status'] == 'PASS')
warned = sum(1 for c in checks if c['status'] == 'WARN')
failed = sum(1 for c in checks if c['status'] == 'FAIL')

estado = 'SEGURO' if warned == 0 and failed == 0 else 'REQUIERE ATENCION' if failed > 0 else 'CON ADVERTENCIAS'
estado_class = 'status-ok' if warned == 0 and failed == 0 else 'status-atencion' if failed > 0 else 'status-warn'

# ---------- Generar filas ----------
checks_rows_html = ''
for c in checks:
    if c['status'] == 'PASS':
        badge = '<span class="status-pass">&#10003; PASS</span>'
    elif c['status'] == 'WARN':
        badge = '<span class="status-warn-badge">&#9888; WARN</span>'
    else:
        badge = '<span class="status-fail">&#10007; FAIL</span>'
    checks_rows_html += f'''<tr>
      <td><code style="font-size:11px">{c["nombre"]}</code></td>
      <td>{c["descripcion"]}</td>
      <td>{badge}</td>
      <td><code style="font-size:10px;color:var(--text2)">{c["output"]}</code></td>
      <td style="font-size:12px;color:var(--text2)">{c["recomendacion"]}</td>
    </tr>'''

HTML = """<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Reporte RASP - Pier Reposteria</title>
<link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;600&family=Syne:wght@400;600;700;800&display=swap" rel="stylesheet">
<style>
:root{--verde:#6b7c3e;--dorado:#d4a574;--bg:#0d0f0a;--bg2:#13160e;--bg3:#1a1e12;
  --border:rgba(107,124,62,0.25);--text:#e8e4df;--text2:#9a9488;
  --critica:#e74c3c;--alta:#e67e22;--baja:#27ae60;--info:#3498db;}
*{margin:0;padding:0;box-sizing:border-box;}
body{font-family:'Syne',sans-serif;background:var(--bg);color:var(--text);min-height:100vh;}
body::before{content:'';position:fixed;inset:0;pointer-events:none;z-index:0;
  background:radial-gradient(ellipse 80% 50% at 10% 20%,rgba(107,124,62,0.08) 0%,transparent 60%),
             radial-gradient(ellipse 60% 40% at 90% 80%,rgba(212,165,116,0.06) 0%,transparent 60%);}
.wrapper{position:relative;z-index:1;max-width:1200px;margin:0 auto;padding:0 24px 60px;}
header{padding:48px 0 36px;border-bottom:1px solid var(--border);margin-bottom:40px;
  display:flex;align-items:flex-start;justify-content:space-between;gap:24px;flex-wrap:wrap;}
.logo-badge{display:inline-flex;align-items:center;gap:10px;background:rgba(107,124,62,0.15);
  border:1px solid rgba(107,124,62,0.3);padding:6px 14px 6px 10px;border-radius:100px;
  font-size:12px;font-family:'JetBrains Mono',monospace;color:#a8bc6a;margin-bottom:16px;}
.logo-dot{width:8px;height:8px;border-radius:50%;background:#6b7c3e;animation:pulse 2s ease-in-out infinite;}
@keyframes pulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:0.5;transform:scale(0.8)}}
h1{font-size:clamp(28px,4vw,42px);font-weight:800;line-height:1.1;letter-spacing:-0.02em;color:#fff;}
h1 span{color:var(--dorado);}
.subtitle{color:var(--text2);font-size:14px;margin-top:10px;line-height:1.6;}
.meta-chips{display:flex;gap:10px;flex-wrap:wrap;margin-top:14px;}
.chip{font-family:'JetBrains Mono',monospace;font-size:11px;padding:4px 10px;border-radius:6px;
  border:1px solid var(--border);color:var(--text2);background:var(--bg3);}
.status-pill{font-family:'JetBrains Mono',monospace;font-size:13px;font-weight:600;
  padding:10px 20px;border-radius:100px;letter-spacing:0.05em;}
.status-atencion{background:rgba(231,76,60,0.15);border:1px solid rgba(231,76,60,0.4);color:#e74c3c;}
.status-ok{background:rgba(39,174,96,0.15);border:1px solid rgba(39,174,96,0.4);color:#27ae60;}
.status-warn{background:rgba(230,126,34,0.15);border:1px solid rgba(230,126,34,0.4);color:#e67e22;}
.cards-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:16px;margin-bottom:40px;}
.card{background:var(--bg2);border:1px solid var(--border);border-radius:14px;padding:20px;
  position:relative;overflow:hidden;transition:transform 0.2s;}
.card:hover{transform:translateY(-2px);}
.card::before{content:'';position:absolute;top:0;left:0;right:0;height:2px;}
.card.verde::before{background:var(--baja);}
.card.alta::before{background:var(--alta);}
.card.azul::before{background:var(--info);}
.card .icon{font-size:20px;margin-bottom:10px;}
.card .num{font-size:36px;font-weight:800;line-height:1;margin-bottom:4px;font-family:'JetBrains Mono',monospace;}
.card.verde .num{color:var(--baja);}
.card.alta .num{color:var(--alta);}
.card.azul .num{color:var(--info);}
.card .lbl{font-size:11px;color:var(--text2);font-weight:600;text-transform:uppercase;letter-spacing:0.05em;}
.section{background:var(--bg2);border:1px solid var(--border);border-radius:16px;padding:28px;margin-bottom:24px;}
.section-header{display:flex;align-items:center;justify-content:space-between;margin-bottom:20px;
  padding-bottom:16px;border-bottom:1px solid var(--border);}
.section-title{font-size:16px;font-weight:700;display:flex;align-items:center;gap:10px;color:#fff;}
.count-badge{font-family:'JetBrains Mono',monospace;font-size:11px;padding:3px 10px;border-radius:100px;
  background:var(--bg3);border:1px solid var(--border);color:var(--text2);}
.info-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px;}
.info-item{background:var(--bg3);border:1px solid var(--border);border-radius:10px;padding:14px 16px;}
.info-key{font-size:10px;text-transform:uppercase;letter-spacing:0.08em;color:var(--text2);
  margin-bottom:5px;font-family:'JetBrains Mono',monospace;}
.info-val{font-size:14px;font-weight:600;color:var(--text);}
.table-wrap{overflow-x:auto;border-radius:10px;border:1px solid var(--border);}
table{width:100%;border-collapse:collapse;font-size:13px;}
thead th{background:var(--bg3);padding:12px 16px;text-align:left;font-size:11px;font-weight:700;
  text-transform:uppercase;letter-spacing:0.06em;color:var(--text2);font-family:'JetBrains Mono',monospace;}
tbody td{padding:14px 16px;border-bottom:1px solid rgba(107,124,62,0.1);vertical-align:top;line-height:1.5;}
tbody tr:last-child td{border-bottom:none;}
tbody tr:hover td{background:rgba(107,124,62,0.04);}
code{font-family:'JetBrains Mono',monospace;font-size:12px;background:var(--bg3);
  border:1px solid var(--border);padding:2px 7px;border-radius:5px;color:#a8bc6a;}
.status-pass{display:inline-flex;align-items:center;font-family:'JetBrains Mono',monospace;font-size:11px;
  font-weight:700;padding:4px 12px;border-radius:6px;
  background:rgba(39,174,96,0.15);border:1px solid rgba(39,174,96,0.4);color:#27ae60;}
.status-warn-badge{display:inline-flex;align-items:center;font-family:'JetBrains Mono',monospace;font-size:11px;
  font-weight:700;padding:4px 12px;border-radius:6px;
  background:rgba(230,126,34,0.15);border:1px solid rgba(230,126,34,0.4);color:#e67e22;}
.status-fail{display:inline-flex;align-items:center;font-family:'JetBrains Mono',monospace;font-size:11px;
  font-weight:700;padding:4px 12px;border-radius:6px;
  background:rgba(231,76,60,0.15);border:1px solid rgba(231,76,60,0.4);color:#e74c3c;}
footer{text-align:center;padding:32px 0 20px;border-top:1px solid var(--border);
  color:var(--text2);font-size:12px;font-family:'JetBrains Mono',monospace;}
footer span{color:#d4a574;}
</style>
</head>
<body>
<div class="wrapper">
<header>
  <div class="header-left">
    <div class="logo-badge"><div class="logo-dot"></div>RASP REPORT &bull; GITHUB ACTIONS CI/CD</div>
    <h1>Reporte <span>RASP</span><br>Pier Reposteria</h1>
    <p class="subtitle">Proteccion en tiempo de ejecucion &bull; Verificacion de controles de seguridad del frontend<br>Docente: Ing. Ana Maria Felipe Redondo</p>
    <div class="meta-chips">
      <span class="chip">Pedro Rubio Angeles &bull; 20230074</span>
      <span class="chip">Alexander Hernandez Meza &bull; 20230106</span>
      <span class="chip">Seguridad Informatica &bull; 8 Cuatrimestre</span>
    </div>
  </div>
  <div class="status-badge">
    <span class="status-pill ESTADO_CLASS">ESTADO_ICON ESTADO</span>
    <span style="font-family:'JetBrains Mono',monospace;font-size:11px;color:var(--text2)">FECHA</span>
  </div>
</header>

<div class="cards-grid">
  <div class="card CARD_PASS"><div class="icon">&#10003;</div><div class="num">PASS_COUNT</div><div class="lbl">Checks PASS</div></div>
  <div class="card CARD_WARN"><div class="icon">&#9888;</div><div class="num">WARN_COUNT</div><div class="lbl">Advertencias</div></div>
  <div class="card CARD_FAIL"><div class="icon">&#10007;</div><div class="num">FAIL_COUNT</div><div class="lbl">Fallidos</div></div>
  <div class="card azul"><div class="icon">&#128196;</div><div class="num">TOTAL_COUNT</div><div class="lbl">Total checks</div></div>
</div>

<div class="section">
  <div class="section-header"><div class="section-title">&#8505; Informacion del Escaneo</div></div>
  <div class="info-grid">
    <div class="info-item"><div class="info-key">Tipo de prueba</div><div class="info-val">RASP &mdash; Runtime Application Self-Protection</div></div>
    <div class="info-item"><div class="info-key">Fecha de escaneo</div><div class="info-val">FECHA</div></div>
    <div class="info-item"><div class="info-key">Alcance</div><div class="info-val">Frontend React + TypeScript (src/)</div></div>
    <div class="info-item"><div class="info-key">Controles verificados</div><div class="info-val">axios, jsonwebtoken, secretos, CSP, eval, localStorage, XSS</div></div>
    <div class="info-item"><div class="info-key">Commit</div><div class="info-val"><code>COMMIT</code></div></div>
    <div class="info-item"><div class="info-key">Rama / Autor</div><div class="info-val"><code>BRANCH</code> &bull; ACTOR</div></div>
  </div>
</div>

<div class="section">
  <div class="section-header">
    <div class="section-title">&#128737; Resultados de Verificacion RASP</div>
    <span class="count-badge">TOTAL_COUNT checks ejecutados</span>
  </div>
  <div class="table-wrap">
    <table>
      <thead><tr><th>Check ID</th><th>Control verificado</th><th>Estado</th><th>Salida</th><th>Recomendacion</th></tr></thead>
      <tbody>CHECKS_ROWS</tbody>
    </table>
  </div>
</div>

<footer>Generado automaticamente por <span>GitHub Actions CI/CD</span> &bull; Pier Reposteria Security Pipeline &bull; UTHH 2026</footer>
</div>
</body>
</html>"""

HTML = HTML.replace('ESTADO_CLASS', estado_class)
HTML = HTML.replace('ESTADO_ICON', '✓ OK' if estado == 'SEGURO' else '⚠')
HTML = HTML.replace('ESTADO', estado)
HTML = HTML.replace('FECHA', fecha)
HTML = HTML.replace('COMMIT', commit)
HTML = HTML.replace('BRANCH', branch)
HTML = HTML.replace('ACTOR', actor)
HTML = HTML.replace('PASS_COUNT', str(passed))
HTML = HTML.replace('WARN_COUNT', str(warned))
HTML = HTML.replace('FAIL_COUNT', str(failed))
HTML = HTML.replace('TOTAL_COUNT', str(total))
HTML = HTML.replace('CARD_PASS', 'verde')
HTML = HTML.replace('CARD_WARN', 'alta' if warned > 0 else 'verde')
HTML = HTML.replace('CARD_FAIL', 'critica' if failed > 0 else 'verde')
HTML = HTML.replace('CHECKS_ROWS', checks_rows_html)

with open('rasp-reporte-visual.html', 'w', encoding='utf-8') as f:
    f.write(HTML)

print(f"Reporte RASP generado correctamente")
print(f"  PASS: {passed} / WARN: {warned} / FAIL: {failed} de {total} checks")