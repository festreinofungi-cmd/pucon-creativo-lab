#!/usr/bin/env python3
"""Comprobaciones mínimas para el laboratorio web, sin dependencias externas."""
from pathlib import Path
from html.parser import HTMLParser
import json
import re
from collections import Counter
from urllib.parse import urlsplit, unquote
from xml.etree import ElementTree as ET

ROOT=Path(__file__).resolve().parents[1]
required=["index.html", "noticia.html", "assets/logo-pucon-creativo.png", "assets/banner-pucon-creativo.jpg", "assets/logo-reino-fungi.png", "content/sitio.json", "content/agenda.json", "content/noticias.json", ".pages.yml", "assets/site.js"]
for filename in required:
    p=ROOT/filename
    assert p.is_file(), f"Falta {filename}"
    if p.suffix in {'.png','.jpg'}: assert p.stat().st_size>1000, f"Imagen vacía: {filename}"
if (ROOT/'CNAME').exists():
    domain = (ROOT/'CNAME').read_text(encoding='utf-8').strip()
    assert domain == 'puconcreativo.cl', f'Dominio personalizado inesperado: {domain}'
for filename in ['sitio.json','agenda.json','noticias.json']:
    with (ROOT/'content'/filename).open(encoding='utf8') as f: json.load(f)
assert isinstance(json.loads((ROOT/'content'/'agenda.json').read_text()),list)
assert isinstance(json.loads((ROOT/'content'/'noticias.json').read_text()),list)
html=(ROOT/'index.html').read_text(encoding='utf8')
for section in ['inicio','somos','ecosistema','mapeo','agenda','gobernanza','actualidad','participa']:
    assert f'id="{section}"' in html, f"Falta sección {section}"
assert '352' in html, 'Verificar la base de mapeo publicada'
gallery_data = re.search(r'<script id="gallery-data" type="application/json">(.*?)</script>', html, re.S)
assert gallery_data, 'Faltan los datos de la galería'
photos = json.loads(gallery_data.group(1))
assert photos, 'La galería debe tener al menos una foto'
for photo in photos:
    assert re.fullmatch(r'assets/galeria/[a-z0-9-]+\.webp', photo['src']), 'Formato de ruta de galería incorrecto'
    assert (ROOT / photo['src']).is_file(), f"Falta la imagen {photo['src']}"
    assert photo['title'].strip() and photo['width'] > 0 and photo['height'] > 0, 'Datos de foto incompletos'
class Parser(HTMLParser):
    def error(self,message): raise ValueError(message)
Parser().feed(html)
# Comprobaciones de la versión institucional
for name in ('robots.txt','sitemap.xml','favicon.ico','assets/pucon-creativo-og.jpg','assets/pucon-creativo-favicon-192.png','privacidad.html','contacto-enviado.html','404.html','assets/analytics.js','content/analytics.json'):
    assert (ROOT/name).is_file(), f'Falta {name}'
class Audit(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids=[]
        self.links=[]
        self.images=[]
        self.labels=[]
        self.meta={}
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if 'id' in a: self.ids.append(a['id'])
        if tag=='a' and a.get('href'): self.links.append(a['href'])
        if tag=='img':
            assert 'alt' in a, 'Imagen sin alternativa textual'
            self.images.append(a.get('src',''))
        if tag=='label' and a.get('for'): self.labels.append(a['for'])
        if tag=='meta': self.meta[a.get('property') or a.get('name')]=a.get('content')
for filename in ('index.html','privacidad.html','contacto-enviado.html','404.html','noticia.html'):
    p=Audit()
    p.feed((ROOT/filename).read_text(encoding='utf-8'))
    assert not [i for i,n in Counter(p.ids).items() if n>1], f'IDs duplicados en {filename}'
    assert set(p.labels)<=set(p.ids), f'Campos sin asociación de etiquetas en {filename}'
    for link in p.links+p.images:
        u=urlsplit(link)
        if u.scheme or u.netloc: continue
        if u.path:
            target=ROOT/unquote(u.path.lstrip('/'))
            assert target.exists(), f'Ruta interna no encontrada: {link} ({filename})'
        elif u.fragment:
            assert u.fragment in p.ids, f'Ancla no encontrada: {link} ({filename})'
    if filename=='index.html':
        for field in ('og:title','og:description','og:image','og:url'):
            assert p.meta.get(field), f'Falta {field}'
        assert p.meta['og:image'].endswith('/assets/pucon-creativo-og.jpg')
        assert 'Ministerio de las Culturas, las Artes y el Patrimonio' in html
        assert 'privacidad.html' in html
        assert '<template id="contact-template">' in html
        contact = json.loads((ROOT/'content'/'sitio.json').read_text(encoding='utf-8'))
        assert contact['contacto'] == 'redpuconcreativo@gmail.com'
        assert contact['instagram'] == 'https://www.instagram.com/pucon.creativo/'
        assert isinstance(contact['formulario_activo'], bool)
        if contact['formulario_activo']:
            assert re.fullmatch(r'https://script\.google\.com/macros/s/[A-Za-z0-9_-]+/exec', contact.get('formulario_url', '')), 'Falta una URL publicada de Apps Script'
        assert 'name="email" type="email"' in html, 'El correo debe alimentar Reply-To'
        for panel in ('prioridades', 'brechas', 'tipologias', 'canales'):
            assert f'aria-controls="panel-{panel}"' in html
            assert f'aria-labelledby="tab-{panel}"' in html
cfg=json.loads((ROOT/'content/analytics.json').read_text(encoding='utf-8'))
if cfg.get('enabled'):
    assert re.fullmatch(r'G-[A-Z0-9]+',cfg.get('measurement_id','')), 'ID GA4 no válido'
sitemap=ET.parse(ROOT/'sitemap.xml')
assert sitemap.find('.//{http://www.sitemaps.org/schemas/sitemap/0.9}loc').text=='https://puconcreativo.cl/'
assert 'https://puconcreativo.cl/sitemap.xml' in (ROOT/'robots.txt').read_text(encoding='utf-8')
print('✓ Validaciones de estructura, enlaces, recursos, metadatos y configuración superadas.')
