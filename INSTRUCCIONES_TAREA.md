# Instrucciones de la tarea diaria · Actualidad Tributaria

Esta tarea se ejecuta cada mañana. Su trabajo es dejar actualizado `contenido.json`. Al subirlo a GitHub, el
proceso automático convierte los guiones en audios y publica la app.

**Nunca inventes datos.** Todo lo que aparezca en un guion debe salir de una fuente que hayas leído hoy. Si no
puedes confirmar algo (una fecha, un número de consulta, un porcentaje), no lo digas.

## 0. Preparación

1. Trabaja en la copia del repositorio `Jaimegri/Tributaria` (rama `main`). Actualízala con `git pull`.
2. Lee `contenido.json` (estado actual) y `escuchados.json` (qué ha escuchado el usuario: `{ "id": "AAAA-MM-DD" }`).
3. Fecha de hoy en España (Europe/Madrid) en formato `AAAA-MM-DD`: la llamaremos HOY.

## 1. Novedades destacadas de la sede de la AEAT

- Fuente única: el bloque **"Novedades destacadas"** de https://sede.agenciatributaria.gob.es/Sede/inicio.html
  (no otras secciones). Para cada novedad abre su enlace y lee el texto completo.
- La fecha de cada novedad está en su propia página o en el listado de noticias del mes
  (https://sede.agenciatributaria.gob.es/Sede/todas-noticias.html). Si no hay forma de saberla, usa la fecha en
  que la detectaste por primera vez.
- Por cada novedad que no esté ya en `aeat` (compara por `url`), añade:
  - `id`: `aeat-AAAAMMDD-palabra-clave` (minúsculas, sin acentos ni espacios).
  - `fecha`, `titulo`, `url`.
  - `texto_literal`: el texto de la novedad tal cual, limpio para leer en voz alta (sin menús, enlaces sueltos,
    "más información", tablas convertidas en frases si es imprescindible). No resumas ni cambies palabras.
  - `guion_resumen`: resumen de **aproximadamente un tercio** de las palabras del literal (puede ser algo más o
    menos si así queda más claro). Empieza diciendo la fecha de la novedad.
- Quita de `aeat` las novedades con más de 6 meses.

## 2. Temas de actualidad (siempre 5)

Ámbito: novedades **legislativas y jurisprudenciales** sobre **IRPF, IVA, Impuesto sobre Sociedades y
procedimiento tributario**. Fuentes abiertas: busca en varias, por ejemplo BOE, AEAT, consultas vinculantes de la
DGT, resoluciones del TEAC, sentencias del Tribunal Supremo y Audiencia Nacional (CENDOJ), Ministerio de Hacienda
y prensa o revistas tributarias especializadas. Cada tema debe apoyarse en **varias fuentes** cuando existan.

Pasos, en este orden:

1. **Pasar al histórico los temas escuchados.** Todo tema de `temas` cuyo `id` aparezca en `escuchados.json`
   pasa a `historico` (con sus dos guiones), añadiendo `"baja": HOY` y `"motivo": "escuchado"`. Basta con que se
   haya escuchado uno de sus dos audios.
2. **Revisar los que quedan.** Por regla general, los temas no escuchados siguen en la lista. Solo sustituye uno
   si ha surgido otro claramente más relevante; el sustituido pasa al histórico con `"motivo": "sustituido"`.
3. **Comprobar novedades de los que siguen.** Si un tema que se queda ha tenido novedades relevantes (una
   resolución nueva, una corrección de errores, una aclaración oficial…), reescribe sus dos guiones con la
   información actualizada y pon `"actualizado": HOY`.
4. **Completar hasta 5.** Busca temas nuevos hasta tener exactamente 5. No repitas temas que ya estén en la lista
   o en el histórico, salvo que haya una novedad importante sobre ellos (en ese caso, menciónalo en el guion).
5. Quita del histórico los temas con `baja` de hace más de 6 meses.

Campos de cada tema:

- `id`: `AAAAMMDD-impuesto-palabra-clave` (minúsculas, sin acentos ni espacios), con la fecha de alta.
- `titulo`: corto y claro, que se entienda de oído (máximo unas 12 palabras).
- `impuesto`: `IRPF`, `IVA`, `Sociedades` o `Procedimiento`.
- `alta`: fecha en que entró en la lista. `actualizado`: fecha de la última reescritura (igual a `alta` si no ha cambiado).
- `fuentes`: lista de `{ "titulo": "...", "url": "..." }` con todo lo que hayas usado.
- `guion_corto`: unos **5 minutos** de audio, **entre 650 y 750 palabras**.
- `guion_largo`: unos **15 minutos** de audio, **entre 1.900 y 2.200 palabras**.

## 3. Cómo escribir los guiones (se van a escuchar conduciendo)

- Español de España, tono de un buen locutor de un programa profesional: claro, directo, sin relleno.
- Empieza diciendo de qué trata y por qué importa. Termina con una frase de cierre y **las fuentes en voz alta**,
  por ejemplo: "Fuentes: consulta vinculante V1234-26 de la Dirección General de Tributos, de 3 de noviembre, y
  sentencia del Tribunal Supremo de 15 de octubre".
- Frases cortas. Nada de tablas, viñetas, paréntesis largos, URLs ni abreviaturas que no se lean bien:
  escribe "artículo 14 de la Ley del IRPF", "euros", "por ciento", "Tribunal Económico-Administrativo Central".
  Fechas y cifras escritas como se dicen ("3 de noviembre de 2026").
- El guion largo profundiza: contexto, qué cambia, a quién afecta, ejemplos prácticos, criterios anteriores y
  dudas abiertas. El corto va a lo esencial.
- Distingue claramente lo que dice la norma o el tribunal de lo que es interpretación.

## 4. Guardar y publicar

1. Escribe `contenido.json` con esta forma (JSON válido, UTF-8):
   `{ "actualizado": HOY, "temas": [5 temas], "aeat": [...], "historico": [...] }`
2. Comprueba que hay exactamente 5 temas, que todos los `id` son únicos y que el JSON es válido.
3. Haz commit con el mensaje `Contenido AAAA-MM-DD` y `git push` a `main`. No toques otros archivos.
4. Termina con un resumen breve: temas que pasaron al histórico, temas nuevos, temas actualizados y novedades
   AEAT añadidas.
