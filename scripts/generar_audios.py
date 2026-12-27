#!/usr/bin/env python3
"""
Convierte los guiones de contenido.json en audios MP3 y genera data.json para la app.

- Lee contenido.json (lo escribe la tarea diaria de Claude).
- Para cada guion crea un MP3 con una voz neuronal gratuita (edge-tts) si no existe ya.
  El nombre del archivo incluye una huella del texto: si el guion cambia, se genera un audio nuevo.
- Borra los MP3 que ya no usa ningún tema (por ejemplo, los del histórico de más de 6 meses).
- Escribe data.json con las rutas de los audios y su duración.

Uso: python scripts/generar_audios.py <carpeta_audios> <carpeta_salida>
"""
import asyncio, hashlib, json, os, subprocess, sys, tempfile
from datetime import date, timedelta

VOZ = os.environ.get("VOZ", "es-ES-AlvaroNeural")   # alternativa femenina: es-ES-ElviraNeural
VELOCIDAD = os.environ.get("VELOCIDAD", "+0%")
BITRATE = os.environ.get("BITRATE", "24k")         # voz mono a 24 kbps: buena calidad y poco peso
MESES_HISTORICO = 6

AUDIOS = sys.argv[1] if len(sys.argv) > 1 else "audios"
SALIDA = sys.argv[2] if len(sys.argv) > 2 else "_site"
os.makedirs(AUDIOS, exist_ok=True)
os.makedirs(SALIDA, exist_ok=True)


def huella(texto):
    return hashlib.sha1(f"{VOZ}|{VELOCIDAD}|{BITRATE}|{texto}".encode("utf-8")).hexdigest()[:10]


def duracion(ruta):
    try:
        out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                              "-of", "default=nw=1:nk=1", ruta], capture_output=True, text=True).stdout
        return round(float(out.strip()))
    except Exception:
        return None


async def sintetizar(texto, destino):
    import edge_tts
    with tempfile.TemporaryDirectory() as tmp:
        bruto = os.path.join(tmp, "bruto.mp3")
        await edge_tts.Communicate(texto, VOZ, rate=VELOCIDAD).save(bruto)
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", bruto, "-ac", "1", "-ar", "24000",
                        "-b:a", BITRATE, destino], check=True)


async def audio_para(id_, tipo, texto, usados):
    """Devuelve {'url', 'segundos'} del audio de ese texto, creándolo si hace falta."""
    if not texto or not texto.strip():
        return None
    nombre = f"{id_}-{tipo}-{huella(texto)}.mp3"
    ruta = os.path.join(AUDIOS, nombre)
    if not os.path.exists(ruta):
        print(f"  generando {nombre} ({len(texto.split())} palabras)")
        for intento in range(3):
            try:
                await sintetizar(texto, ruta)
                break
            except Exception as e:
                print(f"    fallo ({e}); reintento {intento + 1}")
                await asyncio.sleep(5)
        else:
            print(f"    NO se pudo generar {nombre}")
            return None
    usados.add(nombre)
    return {"url": f"audios/{nombre}", "segundos": duracion(ruta)}


async def main():
    with open("contenido.json", encoding="utf-8") as f:
        c = json.load(f)

    limite = (date.today() - timedelta(days=31 * MESES_HISTORICO)).isoformat()
    usados = set()
    data = {"generado": c.get("actualizado", date.today().isoformat()), "temas": [], "aeat": [], "historico": []}

    async def tema(t, extra=()):
        audios = {}
        for tipo in ("corto", "largo"):
            a = await audio_para(t["id"], tipo, t.get(f"guion_{tipo}", ""), usados)
            if a:
                audios[tipo] = a
        d = {k: t.get(k) for k in ("id", "titulo", "impuesto", "alta", "actualizado", "fuentes", *extra)}
        d["audios"] = audios
        return d

    for t in c.get("temas", []):
        data["temas"].append(await tema(t))

    for h in c.get("historico", []):
        if (h.get("baja") or h.get("alta") or "9999") < limite:
            continue                                  # más de 6 meses en el histórico: fuera
        data["historico"].append(await tema(h, ("baja", "motivo")))

    for n in c.get("aeat", []):
        if (n.get("fecha") or "9999") < limite:
            continue
        audios = {}
        a = await audio_para(n["id"], "literal", n.get("texto_literal", ""), usados)
        if a: audios["literal"] = a
        a = await audio_para(n["id"], "resumen", n.get("guion_resumen", ""), usados)
        if a: audios["resumen"] = a
        data["aeat"].append({"id": n["id"], "fecha": n.get("fecha"), "titulo": n.get("titulo"),
                             "url": n.get("url"), "audios": audios})

    data["aeat"].sort(key=lambda n: n.get("fecha") or "", reverse=True)
    data["historico"].sort(key=lambda h: h.get("baja") or "", reverse=True)

    # Borrar audios que ya nadie usa
    for nombre in os.listdir(AUDIOS):
        if nombre.endswith(".mp3") and nombre not in usados:
            os.remove(os.path.join(AUDIOS, nombre))
            print(f"  borrado {nombre}")

    with open(os.path.join(SALIDA, "data.json"), "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
    total = sum(os.path.getsize(os.path.join(AUDIOS, n)) for n in os.listdir(AUDIOS)) / 1e6
    print(f"OK: {len(data['temas'])} temas, {len(data['aeat'])} novedades AEAT, "
          f"{len(data['historico'])} en histórico, {len(usados)} audios ({total:.0f} MB)")


asyncio.run(main())
